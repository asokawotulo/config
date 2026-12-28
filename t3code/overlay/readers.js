// Turns each provider's session log into the same list of events, oldest first:
//   { group, name, size }  something entered the context; size is its length in characters,
//                          or null when the log hides how long it is
//   { request, output }    the model was called with `request` input tokens

// Images and loaded tool definitions have no text here. These are typical sizes.
const MEDIA_LENGTH = 6_000;
const TOOL_DEFINITION_LENGTH = 2_000;
const CHARACTERS_PER_TOKEN = 4;

const SYSTEM = "System prompt";
const T3 = "T3 Code instructions";
const isMcp = (name) => name.startsWith("mcp__");
const words = (name) =>
  name
    .replace(/_(delta|record)$/, "")
    .replaceAll("_", " ")
    .replace(/^mcp\b/, "MCP")
    .replace(/^./, (first) => first.toUpperCase());

function* parse(log) {
  let start = 0;
  while (start < log.length) {
    let end = log.indexOf("\n", start);
    if (end < 0) end = log.length;
    try {
      yield JSON.parse(log.slice(start, end));
    } catch {
      // Blank, cut off by a partial download, or still being written.
    }
    start = end + 1;
  }
}

const partsOf = (content) =>
  typeof content === "string" ? [{ type: "text", text: content }] : (content ?? []);
const lengthOf = (content) =>
  partsOf(content).reduce((sum, part) => sum + (part.text?.length ?? MEDIA_LENGTH), 0);

const toolDefinition = (name, definition) => ({
  group: isMcp(name) ? "mcp" : "system",
  name: isMcp(name) ? name : `${name} tool`,
  size: JSON.stringify(definition).length,
});

/** Agents list every skill's name and description up front. Loading one adds its full text. */
const loadedSkill = (name, size) => ({ group: "skills", name: `${name} (loaded)`, size });

/** Splits a skill list into its skills. `pattern` captures the name where an entry starts. */
function listedSkills(text, pattern, { names, from = 0, to = text.length } = {}) {
  const entries = [...text.slice(from, to).matchAll(pattern)]
    .filter(([, name]) => !names || names.includes(name))
    .map((match) => ({ name: match[1], start: from + match.index }));
  if (entries.length === 0) return [{ group: "skills", name: "Skill list", size: text.length }];
  const items = entries.map(({ name, start }, index) => ({
    group: "skills",
    name,
    size: (entries[index + 1]?.start ?? to) - start,
  }));
  const rest = text.length - (to - entries[0].start);
  return rest > 0 ? [{ group: "skills", name: "How to use skills", size: rest }, ...items] : items;
}
const BULLET = /^- (\S+?)(?:: |:?$)/gm;

/** Reading a skill's SKILL.md is how most agents load that skill. */
function fileItem(path, size) {
  const skill = path.match(/([^/]+)\/SKILL\.md$/)?.[1];
  return skill ? loadedSkill(skill, size) : { group: "files", name: path, size };
}

/** Messages other agents send through T3 Code arrive as user messages. */
function userItem(text, size) {
  const agent = text?.slice(0, 200).includes("[T3 Code: the agent in ");
  return { group: "conversation", name: agent ? "Other agents" : "You", size };
}

function tokenize(command) {
  const tokens = [];
  const pattern = /\s*(?:'([^']*)'|"([^"$`\\]*)"|([^\s'"\\$`;&|<>(){}*?[\]#!]+)|(\S))/gy;
  let match;
  while (pattern.lastIndex < command.length && (match = pattern.exec(command))) {
    if (match[4] !== undefined) return null;
    tokens.push(match[1] ?? match[2] ?? match[3]);
  }
  return tokens;
}

const LINES = /^\d*[$]?(,[+]?\d*[$]?)?p$/;

/** The files named by one plain read, such as `head -n 20 a.ts`. Null for any other command. */
function readArguments(tokens) {
  const [program, ...rest] = tokens;
  if (!["cat", "head", "tail", "nl", "sed"].includes(program)) return null;
  const files = [];
  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (!token.startsWith("-") || token === "-") files.push(token);
    // These take a separate value: head -n 20, tail -c 100, nl -b a.
    else if (/^-[ncb]$/.test(token) && program !== "sed" && program !== "cat") index += 1;
    else if (program === "tail" && /^-[fF]/.test(token)) return null;
  }
  if (program !== "sed") return files;
  // Only `sed -n 'M,Np' file` is a read. Other scripts transform or edit.
  return rest[0] === "-n" && LINES.test(files[0] ?? "") ? files.slice(1) : null;
}

/** The one file a simple shell command reads, or null when the command does anything else. */
export function fileRead(command) {
  let text = command.trim().replace(/\s+2>\s*\/dev\/null/g, "");
  const wrapped = text.match(/^(?:\/bin\/)?(?:ba|z)?sh -l?c '([^']*)'$/)?.[1];
  if (wrapped) text = wrapped.trim();
  let folder = "";
  const moved = text.match(/^cd\s+([^\s;&|<>$`'"]+|'[^']*'|"[^"$`]*")\s*&&\s*/);
  if (moved) {
    folder = moved[1].replace(/^['"]|['"]$/g, "");
    text = text.slice(moved[0].length);
  }
  // Trimming the output, as in `nl -ba file | sed -n '1,50p'`, still reads one file.
  const [source, ...filters] = text.split(/\s*\|\s*/).map(tokenize);
  if (!source?.length || filters.some((tokens) => !tokens?.length)) return null;
  if (filters.some((tokens) => readArguments(tokens)?.length !== 0)) return null;
  const files = readArguments(source);
  if (files?.length !== 1 || files[0] === "-") return null;
  return folder && !/^[/~]/.test(files[0]) ? `${folder.replace(/\/$/, "")}/${files[0]}` : files[0];
}

/** A tool's output, credited to the file it read when it read exactly one. */
function resultItem(name, input, size) {
  const path = input?.file_path ?? input?.path ?? input?.Path ?? input?.AbsolutePath;
  if (/^(read|read_file|view_file)$/i.test(name) && path) return fileItem(path, size);
  const command = input?.command ?? input?.cmd ?? input?.CommandLine;
  const file = typeof command === "string" ? fileRead(command) : null;
  return file ? fileItem(file, size) : { group: "tools", name, size };
}

// ---------------------------------------------------------------- Claude

function claudePrompt(snapshot) {
  return [
    ...(snapshot.systemPrompt ?? []).map((text) => ({
      group: "system",
      name: text.startsWith("<runtime_info>") ? T3 : SYSTEM,
      size: text.length,
    })),
    ...(snapshot.tools ?? []).map((tool) => toolDefinition(tool.name, tool.schema ?? tool)),
  ];
}

function claudeAttachment(attachment) {
  const { type, content } = attachment;
  const size = typeof content === "string" ? content.length : JSON.stringify(attachment).length;
  if (type === "skill_listing") return listedSkills(content, BULLET, attachment);
  if (type === "invoked_skills") {
    return attachment.skills.map((skill) => loadedSkill(skill.name, skill.content.length));
  }
  const file = attachment.path ?? attachment.filename ?? attachment.file_path;
  return [file ? fileItem(file, size) : { group: "injected", name: words(type), size }];
}

function claudeUser(entry, calls) {
  return partsOf(entry.message.content).flatMap((part) => {
    if (part.type === "tool_result") {
      const call = calls.get(part.tool_use_id) ?? { name: "Other tools" };
      const pieces = partsOf(part.content);
      const loaded = pieces.filter((piece) => piece.type === "tool_reference");
      const rest = pieces.filter((piece) => piece.type !== "tool_reference");
      return [
        ...loaded.map(({ tool_name: name = "Loaded" }) => ({
          group: isMcp(name) ? "mcp" : "system",
          name: isMcp(name) ? name : `${name} tool`,
          size: TOOL_DEFINITION_LENGTH,
        })),
        resultItem(call.name, call.input, lengthOf(rest)),
      ];
    }
    const size = lengthOf([part]);
    const skill = part.text?.match(/^Base directory for this skill: (.+)/)?.[1];
    if (skill) return loadedSkill(skill.split("/").at(-1), size);
    if (entry.isCompactSummary) return { group: "conversation", name: "Compaction summary", size };
    if (entry.isMeta) return { group: "injected", name: "Reminders", size };
    return userItem(part.text, size);
  });
}

function claudeReply(part) {
  if (part.type === "tool_use") {
    return { group: "tools", name: part.name, size: JSON.stringify(part.input).length };
  }
  if (part.type === "thinking") {
    // Hidden thinking leaves only its signature, which is roughly twice as long.
    const size = part.thinking.length || (part.signature?.length ?? 0) / 2;
    return { group: "conversation", name: "Thinking", size };
  }
  return { group: "conversation", name: "Assistant", size: part.text?.length ?? 0 };
}

function claude(log) {
  const calls = new Map();
  const requests = new Set();
  let snapshot = {};
  let events = [];
  for (const entry of parse(log)) {
    if (entry.isSidechain) continue;
    const { attachment, message } = entry;
    if (entry.type === "system" && entry.subtype === "compact_boundary") events = [];
    else if (attachment?.type === "prompt_snapshot") {
      snapshot = {
        systemPrompt: attachment.systemPrompt ?? snapshot.systemPrompt,
        tools: attachment.tools ?? snapshot.tools,
      };
    } else if (entry.type === "attachment" && attachment) events.push(...claudeAttachment(attachment));
    else if (entry.type === "user" && message) events.push(...claudeUser(entry, calls));
    else if (entry.type === "assistant") {
      const usage = message.usage ?? {};
      const request =
        (usage.input_tokens ?? 0) +
        (usage.cache_read_input_tokens ?? 0) +
        (usage.cache_creation_input_tokens ?? 0);
      if (request === 0) continue; // An error, which never reached the model.
      for (const part of message.content) if (part.type === "tool_use") calls.set(part.id, part);
      // One reply spans several lines, each repeating the same usage.
      if (!requests.has(message.id)) events.push({ request, output: usage.output_tokens ?? 0 });
      requests.add(message.id);
      events.push(...message.content.map(claudeReply));
    }
  }
  // The log can record the prompt after the first reply, so it goes in front here.
  return [...claudePrompt(snapshot), ...events];
}

// ---------------------------------------------------------------- Codex

function codexTools(tools, prefix = "") {
  return tools.flatMap((tool) =>
    tool.type === "namespace"
      ? codexTools(tool.tools ?? [], isMcp(tool.name) ? `${tool.name}__` : "")
      : [toolDefinition(prefix + (tool.name ?? tool.type), tool)],
  );
}

function codexInstruction(text, base) {
  const size = text.length;
  if (text === base) return { group: "system", name: SYSTEM, size };
  const tag = text.match(/^\s*<([a-z0-9_]+)/)?.[1];
  if (tag?.startsWith("t3_code")) return { group: "system", name: T3, size };
  if (tag === "skills_instructions") return codexSkills(text);
  if (tag === "tools") return { group: "injected", name: "Deferred tools", size };
  return { group: "injected", name: tag ? words(tag) : "Instructions", size };
}

/** The list sits between its heading and the next one. */
function codexSkills(text) {
  const from = Math.max(0, text.indexOf("### Available skills"));
  const end = text.slice(from + 1).search(/\n###? |<\/skills_instructions>/);
  return listedSkills(text, BULLET, { from, to: end < 0 ? text.length : from + 1 + end });
}

function codexUser(text) {
  const size = text.length;
  const skill = text.match(/^\s*<skill>\s*<name>([^<]+)/)?.[1];
  if (skill) return loadedSkill(skill, size);
  if (/^\s*# AGENTS\.md/.test(text)) return { group: "files", name: "AGENTS.md", size };
  const tag = text.match(/^\s*<(environment_context|turn_aborted|user_instructions)/)?.[1];
  return tag ? { group: "injected", name: words(tag), size } : userItem(text, size);
}

/** `exec` runs several commands and returns one text, so the text is shared by output length. */
function codexResult(call, output, children) {
  const size = lengthOf(output);
  if (children.length === 0) {
    let input = call.input;
    try {
      input = JSON.parse(call.arguments);
    } catch {
      // Custom tools take plain text.
    }
    return [resultItem(call.name, input, size)];
  }
  const lengths = children.map((child) => child.size);
  const total = Math.max(size, lengths.reduce((sum, length) => sum + length, 0));
  const items = children.map((child, index) =>
    resultItem(child.name, child.input, (size * lengths[index]) / (total || 1)),
  );
  const rest = size - items.reduce((sum, item) => sum + item.size, 0);
  return [...items, { group: "tools", name: call.name, size: rest }];
}

function codexChild(item) {
  if (item.type === "CommandExecution") {
    const command = Array.isArray(item.command) ? item.command.at(-1) : item.command;
    return { name: "Shell commands", input: { command }, size: item.aggregated_output?.length ?? 0 };
  }
  if (item.type === "McpToolCall") {
    return { name: item.tool, input: item.arguments, size: lengthOf(item.result?.content) };
  }
  return null;
}

function codex(log) {
  const calls = new Map();
  let events = [];
  let base = null;
  let children = [];
  // Codex reports a reply's usage after the reply, so its place is held until then.
  let open = null;
  let reasoning = [];
  const reply = (item) => {
    if (!open) events.push((open = { request: 0, output: 0 }));
    events.push(item);
    return item;
  };
  const add = (item) => {
    switch (item.type) {
      case "additional_tools":
        return void events.push(...codexTools(item.tools));
      case "message":
        for (const part of item.content) {
          if (item.role === "assistant") {
            reply({ group: "conversation", name: "Assistant", size: lengthOf([part]) });
          } else if (part.text === undefined) events.push(userItem("", MEDIA_LENGTH));
          else {
            const { text } = part;
            events.push(...[item.role === "user" ? codexUser(text) : codexInstruction(text, base)].flat());
          }
        }
        return;
      case "agent_message":
        return void events.push({
          group: "conversation",
          name: "Other agents",
          size: JSON.stringify(item.content ?? "").length,
        });
      case "reasoning":
        return void reasoning.push(reply({ group: "conversation", name: "Thinking", size: 0 }));
      case "compaction":
        return void events.push({ group: "conversation", name: "Compaction summary", size: null });
      case "function_call":
      case "custom_tool_call":
        calls.set(item.call_id, item);
        return void reply({
          group: "tools",
          name: item.name,
          size: (item.arguments ?? item.input ?? "").length,
        });
      case "function_call_output":
      case "custom_tool_call_output": {
        const call = calls.get(item.call_id) ?? { name: "Other tools" };
        const ran = /^(exec|wait)$/.test(call.name) ? children : [];
        if (ran.length > 0) children = [];
        return void events.push(...codexResult(call, item.output, ran));
      }
    }
  };
  for (const { type, payload } of parse(log)) {
    if (type === "session_meta") base ??= payload.base_instructions?.text ?? null;
    else if (type === "response_item") add(payload);
    else if (type === "compacted") {
      events = [];
      open = null;
      reasoning = [];
      for (const item of payload.replacement_history ?? []) add(item);
      // Replies carried over were not made by a new request.
      events = events.filter((event) => event !== open);
      open = null;
    } else if (type === "event_msg" && payload.type === "item_completed") {
      const child = codexChild(payload.item);
      if (child) children.push(child);
    } else if (type === "event_msg" && payload.type === "token_count" && payload.info && open) {
      const usage = payload.info.last_token_usage;
      open.request = usage.input_tokens;
      open.output = usage.output_tokens;
      for (const item of reasoning) {
        item.size = (usage.reasoning_output_tokens * CHARACTERS_PER_TOKEN) / reasoning.length;
      }
      open = null;
      reasoning = [];
    }
  }
  const items = events.filter((event) => event.request !== 0);
  const hasBase = items.some((item) => item.name === SYSTEM);
  return base && !hasBase
    ? [{ group: "system", name: SYSTEM, size: base.length }, ...items]
    : items;
}

// ---------------------------------------------------------------- Pi

function piSystem(message) {
  const sections = Object.entries(message.sections ?? {});
  if (sections.length === 0 && message.content) sections.push(["prompt", message.content]);
  return [
    ...sections.flatMap(([name, value]) => {
      const size = typeof value === "string" ? value.length : JSON.stringify(value ?? "").length;
      if (name === "skills" && typeof value === "string") {
        return listedSkills(value, /<skill>\s*<name>([^<]+)/g);
      }
      return { group: "system", name: name.startsWith("t3_code") ? T3 : SYSTEM, size };
    }),
    ...(message.toolsAdded ?? []).map((tool) => toolDefinition(tool.name, tool)),
  ];
}

function piResult(message, call) {
  const size = lengthOf(message.content);
  const nested = message.nestedCalls?.calls ?? [];
  const items = nested.map(({ name, arguments: input }) => resultItem(name, input, 0));
  // A script returns one text for all its calls. It counts as files only if it did nothing else.
  if (items.length > 0 && items.every((item) => item.group !== "tools")) {
    return items.map((item) => ({ ...item, size: size / items.length }));
  }
  return [resultItem(message.toolName, call?.arguments, size)];
}

function piMessage(message, calls) {
  switch (message.role) {
    case "system":
      return piSystem(message);
    case "user":
      return partsOf(message.content).map((part) => {
        const skill = part.text?.match(/^\s*<skill name="([^"]+)"/)?.[1];
        const size = lengthOf([part]);
        return skill ? loadedSkill(skill, size) : userItem(part.text, size);
      });
    case "toolResult":
      return piResult(message, calls.get(message.toolCallId));
    case "assistant": {
      const { usage = {}, content } = message;
      const request = (usage.input ?? 0) + (usage.cacheRead ?? 0) + (usage.cacheWrite ?? 0);
      if (request === 0) return [];
      const thoughts = content.filter((part) => part.type === "thinking").length;
      const items = content.map((part) => {
        if (part.type === "toolCall") {
          calls.set(part.id, part);
          return { group: "tools", name: part.name, size: JSON.stringify(part.arguments).length };
        }
        if (part.type === "thinking") {
          const hidden = ((usage.reasoning ?? 0) * CHARACTERS_PER_TOKEN) / thoughts;
          const size = Math.max(hidden, part.thinking.length);
          return { group: "conversation", name: "Thinking", size };
        }
        return { group: "conversation", name: "Assistant", size: part.text?.length ?? 0 };
      });
      return [{ request, output: usage.output ?? 0 }, ...items];
    }
    case "bashExecution":
      return message.excludeFromContext
        ? []
        : [resultItem("bash", message, (message.output?.length ?? 0) + message.command.length)];
    default:
      return [{ group: "injected", name: words(message.role), size: lengthOf(message.content) }];
  }
}

function pi(log) {
  const entries = new Map();
  let leaf = null;
  for (const entry of parse(log)) {
    if (entry.type === "session") continue;
    entries.set(entry.id, entry);
    leaf = entry;
  }
  // The log is a tree. Only the branch that ends at the newest entry is in context.
  const branch = [];
  for (let entry = leaf; entry; entry = entries.get(entry.parentId)) branch.push(entry);
  branch.reverse();

  const calls = new Map();
  const itemsOf = (entry) => {
    if (entry.type === "message") return piMessage(entry.message, calls);
    if (entry.type === "custom_message") {
      const size = lengthOf(entry.content);
      return [{ group: "injected", name: words(entry.customType.replaceAll("-", "_")), size }];
    }
    if (entry.type === "branch_summary") {
      return [{ group: "conversation", name: "Branch summary", size: entry.summary.length }];
    }
    return [];
  };
  let events = [];
  let prompt = [];
  branch.forEach((entry, index) => {
    if (entry.type !== "compaction") {
      const items = itemsOf(entry);
      if (entry.message?.role === "system") prompt.push(...items);
      return void events.push(...items);
    }
    if (entry.systemMessage) prompt = piSystem(entry.systemMessage);
    const kept = branch.findIndex(({ id }) => id === entry.firstKeptEntryId);
    const recent = kept < 0 ? [] : branch.slice(kept, index);
    events = [
      ...prompt,
      { group: "conversation", name: "Compaction summary", size: entry.summary.length },
      ...recent
        .filter((older) => older.message?.role !== "system")
        .flatMap(itemsOf)
        .filter((item) => item.request === undefined),
    ];
  });
  return events;
}

// ---------------------------------------------------------------- Antigravity

function antigravity(log) {
  // The log leaves out the prompt, so its size is whatever the first request does not explain.
  const events = [{ group: "system", name: "System prompt and tools", size: null }];
  let waiting = [];
  for (const entry of parse(log)) {
    const size = entry.content?.length ?? 0;
    if (entry.type === "PLANNER_RESPONSE") {
      const request = (entry.input_tokens ?? 0) + (entry.cache_read_tokens ?? 0);
      if (request > 0) events.push({ request, output: entry.output_tokens ?? 0 });
      if (entry.thinking) {
        events.push({ group: "conversation", name: "Thinking", size: entry.thinking.length });
      }
      if (size > 0) events.push({ group: "conversation", name: "Assistant", size });
      waiting = [...(entry.tool_calls ?? [])];
      for (const { name, args } of waiting) {
        events.push({ group: "tools", name, size: JSON.stringify(args ?? {}).length });
      }
    } else if (entry.type === "USER_INPUT") events.push(userItem(entry.content, size));
    else if (entry.type === "SYSTEM_MESSAGE") {
      events.push({ group: "injected", name: "System messages", size });
    } else if (entry.source === "MODEL") {
      // Results follow their calls, in order.
      const call = waiting.shift() ?? { name: "Other tools" };
      events.push(resultItem(call.name, call.args, size));
    }
  }
  return events;
}

export const READERS = { claudeAgent: claude, codex, pi, antigravity };
