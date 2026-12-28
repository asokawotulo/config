import assert from "node:assert/strict";
import { test } from "node:test";
import { breakdown } from "./breakdown.js";
import { fileRead } from "./readers.js";

const log = (...entries) => entries.flat().map((entry) => JSON.stringify(entry)).join("\n");
const text = (length) => "x".repeat(length);
const byId = ({ groups }) => Object.fromEntries(groups.map((group) => [group.id, group]));
const names = (group) => group?.items.map((item) => item.name) ?? [];
const total = ({ groups }) => groups.reduce((sum, group) => sum + group.tokens, 0);
const near = (actual, expected, slack = 2) =>
  assert.ok(Math.abs(actual - expected) <= slack, `${actual} is not about ${expected}`);

test("only plain reads of one file count as file reads", () => {
  const reads = {
    "cat src/a.ts": "src/a.ts",
    "cat 'my notes.md'": "my notes.md",
    "head -n 20 a.ts": "a.ts",
    "tail -50 a.log": "a.log",
    "sed -n '10,40p' a.ts": "a.ts",
    "sed -n '399,$p' a.ts": "a.ts",
    "nl -ba a.ts | sed -n '1,50p'": "a.ts",
    "cd /repo && cat a.ts": "/repo/a.ts",
    "cd /repo && cat /etc/hosts": "/etc/hosts",
    "cat a.ts 2>/dev/null | head -5": "a.ts",
    "bash -lc 'cat a.ts'": "a.ts",
  };
  for (const [command, file] of Object.entries(reads)) assert.equal(fileRead(command), file, command);
  const others = [
    "cat a.ts b.ts", "cat a.ts; git status", "cat a.ts && ls", "cat a.ts > b.ts", "cat *.ts", "cat $FILE",
    "cat a.ts | grep x", "cat <<'EOF'\nhi\nEOF", "sed -i 's/a/b/' a.ts", "sed -n '/x/p' a.ts", "tail -f a.log",
    "git log | head -5", "cat", "rg x a.ts", "cat `ls`", "cat \"$(ls)\"", "",
  ];
  for (const command of others) assert.equal(fileRead(command), null, command);
});

// ---------------------------------------------------------------- Claude

const claude = {
  user: (content, extra) => ({ type: "user", message: { content }, ...extra }),
  reply: (id, input, content = [], output = 0) => ({
    type: "assistant",
    message: { id, usage: { input_tokens: 1, cache_read_input_tokens: input - 1, output_tokens: output }, content },
  }),
  call: (id, name, input) => ({ type: "tool_use", id, name, input }),
  result: (id, content) => claude.user([{ type: "tool_result", tool_use_id: id, content }]),
};

test("charges a file exactly what the window grew by when it was read", () => {
  const data = breakdown(
    "claudeAgent",
    log(
      claude.user(text(400)),
      claude.reply("m1", 100, [claude.call("t1", "Read", { file_path: "/repo/a.ts" })]),
      claude.result("t1", text(9966)),
      claude.reply("m2", 3100, [], 7),
    ),
  );
  const { files, tools } = byId(data);
  assert.deepEqual(names(files), ["/repo/a.ts"]);
  near(files.tokens + tools.tokens, 3000);
  assert.ok(files.tokens > 2980);
  assert.equal(data.usedTokens, 3107);
});

test("a reply split over several lines counts once", () => {
  const part = (value) => [{ type: "text", text: value }];
  const data = breakdown(
    "claudeAgent",
    log(claude.user(text(400)), claude.reply("m1", 100, part("a")), claude.reply("m1", 100, part("b"))),
  );
  assert.equal(data.usedTokens, 100);
});

test("growth the log cannot explain is unattributed", () => {
  const data = breakdown("claudeAgent", log(claude.user(text(100)), claude.reply("m1", 5000)));
  assert.equal(byId(data).conversation.tokens, 60);
  assert.equal(byId(data).rest.tokens, 4940);
});

test("only what follows the last compaction counts, plus the prompt", () => {
  const data = breakdown(
    "claudeAgent",
    log(
      {
        type: "attachment",
        attachment: {
          type: "prompt_snapshot",
          systemPrompt: [text(400), `<runtime_info>${text(386)}`],
          tools: [{ name: "Bash", schema: text(398) }, { name: "mcp__t3__wait", schema: text(398) }],
        },
      },
      claude.reply("m1", 9000, [claude.call("t1", "Read", { file_path: "/old.ts" })]),
      claude.result("t1", text(9000)),
      { type: "system", subtype: "compact_boundary" },
      claude.user(text(400), { isCompactSummary: true }),
      claude.user([{ type: "text", text: `Base directory for this skill: /s/council\n${text(358)}` }], { isMeta: true }),
      claude.reply("m2", 600),
    ),
  );
  const groups = byId(data);
  assert.equal(groups.files, undefined);
  assert.deepEqual(groups.mcp.items, [{ name: "mcp__t3__wait", tokens: 100 }]);
  assert.deepEqual(groups.skills.items, [{ name: "council (loaded)", tokens: 100 }]);
  assert.deepEqual(names(groups.conversation), ["Compaction summary"]);
  assert.ok(names(groups.system).includes("T3 Code instructions"));
  near(total(data), 600);
});

test("totals still match after the window shrinks", () => {
  const data = breakdown(
    "claudeAgent",
    log(
      claude.user(text(4000)),
      claude.reply("m1", 1000, [{ type: "text", text: text(400) }]),
      claude.user(text(400)),
      claude.reply("m2", 700),
    ),
  );
  near(total(data), 700);
});

test("images, subagent lines, half-written lines and shell reads are handled", () => {
  const data = breakdown(
    "claudeAgent",
    `${log(
      claude.user("hi"),
      claude.reply("m1", 10, [
        claude.call("t1", "Read", { file_path: "/shot.png" }),
        claude.call("t2", "Bash", { command: "cat .agents/skills/unslop/SKILL.md" }),
        claude.call("t3", "Bash", { command: "cat a.ts" }),
      ]),
      { ...claude.reply("side", 99_999), isSidechain: true },
      claude.result("t1", [{ type: "image", source: {} }]),
      claude.result("t2", text(400)),
      claude.result("t3", text(400)),
      claude.reply("m2", 1700),
    )}\n{"type":"assis`,
  );
  assert.deepEqual(names(byId(data).files), ["/shot.png", "a.ts"]);
  assert.deepEqual(names(byId(data).skills), ["unslop (loaded)"]);
  assert.equal(data.usedTokens, 1700);
});

test("a log without requests has nothing to show", () => {
  for (const driver of ["claudeAgent", "codex", "pi", "antigravity"]) assert.equal(breakdown(driver, ""), null);
});

// ---------------------------------------------------------------- Codex

const codex = {
  item: (payload) => ({ type: "response_item", payload }),
  message: (role, value) =>
    codex.item({ type: "message", role, content: [{ type: role === "assistant" ? "output_text" : "input_text", text: value }] }),
  exec: (id, input) => codex.item({ type: "custom_tool_call", call_id: id, name: "exec", input }),
  output: (id, value) => codex.item({ type: "custom_tool_call_output", call_id: id, output: [{ type: "input_text", text: value }] }),
  ran: (command, output) => ({
    type: "event_msg",
    payload: { type: "item_completed", item: { type: "CommandExecution", command: ["/bin/zsh", "-lc", command], aggregated_output: output } },
  }),
  usage: (input, output = 0, reasoning = 0) => ({
    type: "event_msg",
    payload: { type: "token_count", info: { last_token_usage: { input_tokens: input, output_tokens: output, reasoning_output_tokens: reasoning } } },
  }),
};
const codexStart = [
  { type: "session_meta", payload: { base_instructions: { text: text(400) } } },
  codex.item({
    type: "additional_tools",
    tools: [
      { type: "namespace", name: "functions", tools: [{ type: "custom", name: "exec", description: text(350) }] },
      { type: "namespace", name: "mcp__t3", tools: [{ type: "function", name: "wait", description: text(350) }] },
    ],
  }),
  codex.message("developer", text(400)),
  codex.message("developer", `<skills_instructions>${text(379)}`),
  codex.message("developer", `<t3_code_tools>${text(385)}`),
  codex.message("user", text(400)),
];

test("Codex: a reply's usage arrives after it, and exec output is shared by command", () => {
  const data = breakdown(
    "codex",
    log(
      codexStart,
      codex.exec("c1", text(40)),
      codex.ran("cat a.ts", text(3000)),
      codex.ran("git status", text(1000)),
      codex.output("c1", text(4000)),
      codex.usage(700, 10),
      codex.usage(700, 10),
      codex.message("assistant", text(40)),
      codex.usage(1720, 30),
    ),
  );
  const groups = byId(data);
  assert.deepEqual(names(groups.files), ["a.ts"]);
  near(groups.files.tokens, 757, 5);
  assert.deepEqual(names(groups.mcp), ["mcp__t3__wait"]);
  assert.deepEqual(names(groups.skills), ["Skill list"]);
  assert.ok(names(groups.system).includes("T3 Code instructions"));
  assert.equal(names(groups.system).filter((name) => name === "System prompt").length, 1);
  assert.equal(data.usedTokens, 1750);
  near(total(data), 1750, 4);
});

test("Codex: compaction replaces the history, and its hidden summary takes the remainder", () => {
  const history = [codex.message("developer", text(400)).payload, codex.message("user", text(400)).payload, { type: "compaction", encrypted_content: text(90_000) }];
  const data = breakdown(
    "codex",
    log(
      codexStart,
      codex.exec("c1", ""),
      codex.usage(700),
      { type: "compacted", payload: { replacement_history: history } },
      codex.message("assistant", "ok"),
      codex.usage(3200),
    ),
  );
  const summary = byId(data).conversation.items.find((item) => item.name === "Compaction summary");
  near(summary.tokens, 3000);
  assert.equal(byId(data).mcp, undefined);
  near(total(data), 3200);
});

// ---------------------------------------------------------------- Pi

const pi = {
  entry: (id, parentId, message) => ({ type: "message", id, parentId, message }),
  reply: (input, content, usage) => ({ role: "assistant", content, usage: { input: 1, cacheRead: input - 1, cacheWrite: 0, output: 0, ...usage } }),
};
const piSystem = { role: "system", content: "", sections: { rules: text(400), skills: text(400), t3_code_orchestration: text(400) }, toolsAdded: [{ name: "read", description: text(370) }, { name: "mcp__t3__wait", description: text(360) }] };

test("Pi: follows the newest branch and reads nested calls", () => {
  const data = breakdown(
    "pi",
    log(
      { type: "session", id: "s", cwd: "/repo" },
      pi.entry("a", null, piSystem),
      pi.entry("b", "a", { role: "user", content: [{ type: "text", text: text(400) }] }),
      pi.entry("dead", "b", { role: "user", content: text(90_000) }),
      pi.entry("c", "b", pi.reply(600, [{ type: "toolCall", id: "t1", name: "codemode", arguments: {} }])),
      pi.entry("d", "c", {
        role: "toolResult", toolCallId: "t1", toolName: "codemode", content: [{ type: "text", text: text(4000) }],
        nestedCalls: { calls: [{ name: "read", arguments: { path: "a.ts" } }, { name: "bash", arguments: { command: "cat b.ts" } }] },
      }),
      pi.entry("e", "d", pi.reply(1600, [], { output: 5 })),
    ),
  );
  const groups = byId(data);
  assert.deepEqual(names(groups.files).sort(), ["a.ts", "b.ts"]);
  near(groups.files.tokens, 998, 4);
  assert.deepEqual(names(groups.mcp), ["mcp__t3__wait"]);
  assert.deepEqual(names(groups.skills), ["Skill list"]);
  assert.equal(data.usedTokens, 1605);
});

test("Pi: compaction keeps the prompt, the summary and recent messages", () => {
  const data = breakdown(
    "pi",
    log(
      pi.entry("a", null, piSystem),
      pi.entry("b", "a", { role: "user", content: text(8000) }),
      pi.entry("c", "b", pi.reply(2500, [])),
      pi.entry("d", "c", { role: "user", content: [{ type: "text", text: `<skill name="council">${text(378)}` }] }),
      { type: "compaction", id: "e", parentId: "d", summary: text(400), firstKeptEntryId: "d" },
      pi.entry("f", "e", pi.reply(700, [])),
    ),
  );
  const groups = byId(data);
  assert.deepEqual(names(groups.conversation), ["Compaction summary"]);
  assert.deepEqual(names(groups.skills).sort(), ["Skill list", "council (loaded)"]);
  near(total(data), 700, 4);
});

// ---------------------------------------------------------------- Antigravity

test("Antigravity: adds cached tokens, pairs results in order and sizes the hidden prompt", () => {
  const data = breakdown(
    "antigravity",
    log(
      { source: "USER_EXPLICIT", type: "USER_INPUT", content: `[T3 Code: the agent in T3 thread "x"]${text(363)}` },
      {
        source: "MODEL", type: "PLANNER_RESPONSE", input_tokens: 13_100, cache_read_tokens: 0, output_tokens: 1,
        tool_calls: [{ name: "run_command", args: { CommandLine: "git status" } }, { name: "read_file", args: { Path: "/repo/a.ts" } }],
      },
      { source: "MODEL", type: "GENERIC", content: text(1000) },
      { source: "MODEL", type: "GENERIC", content: text(3000) },
      { source: "MODEL", type: "PLANNER_RESPONSE", input_tokens: 1000, cache_read_tokens: 13_100, output_tokens: 20, content: "done" },
    ),
  );
  const groups = byId(data);
  assert.deepEqual(groups.system.items, [{ name: "System prompt and tools", tokens: 13_000 }]);
  assert.deepEqual(names(groups.conversation).sort(), ["Assistant", "Other agents"]);
  assert.deepEqual(names(groups.files), ["/repo/a.ts"]);
  assert.ok(groups.files.tokens > 700);
  assert.equal(data.usedTokens, 14_120);
});

// ---------------------------------------------------------------- Skill lists

test("Claude: a skill list is split by skill, and loaded skills are separate", () => {
  const list = `- council: ${text(389)}\n- docs:pdf: Use for PDFs.\n- note: not a skill\n${text(359)}\n- bare`;
  const attachment = (value) => ({ type: "attachment", attachment: value });
  const data = breakdown(
    "claudeAgent",
    log(
      attachment({ type: "skill_listing", content: list, names: ["council", "docs:pdf", "bare"] }),
      attachment({ type: "invoked_skills", skills: [{ name: "council", path: "/s", content: text(4000) }] }),
      claude.reply("m1", 1201),
    ),
  );
  assert.deepEqual(names(byId(data).skills), ["council (loaded)", "docs:pdf", "council", "bare"]);
  near(byId(data).skills.items[1].tokens, 100);
  near(byId(data).skills.items[2].tokens, 101);
});

test("Codex: only the entries under the list's heading are skills", () => {
  const list = `<skills_instructions>\n## Skills\n- \`r0\` = \`/s\`\n### Available skills\n- council: ${text(400)} (file: r0/council/SKILL.md)\n- docs:pdf: (file: r0/pdf/SKILL.md)\n### How to use skills\n- Discovery: ${text(400)}\n</skills_instructions>`;
  const data = breakdown("codex", log(codex.message("developer", list), codex.message("assistant", "ok"), codex.usage(list.length / 4)));
  assert.deepEqual(names(byId(data).skills), ["How to use skills", "council", "docs:pdf"]);
  near(total(data), list.length / 4);
});

test("Pi: a skill list is split by skill", () => {
  const entry = (name) => `<skill>\n<name>${name}</name>\n<description>${text(400)}</description>\n</skill>\n`;
  const skills = `<skills>\nHow to use.\n<available_skills>\n${entry("council")}${entry("unslop")}</available_skills>`;
  const data = breakdown(
    "pi",
    log(pi.entry("a", null, { role: "system", sections: { skills } }), pi.entry("b", "a", pi.reply(250, []))),
  );
  assert.deepEqual(names(byId(data).skills).sort(), ["How to use skills", "council", "unslop"]);
});
