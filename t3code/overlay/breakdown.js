// Works out what fills a session's context window.
//
// Every model request records its exact input size. Whatever was added between two requests
// therefore cost exactly the difference, which is shared over those items by length.
import { READERS } from "./readers.js";

const GROUPS = [
  ["system", "System"],
  ["mcp", "MCP"],
  ["skills", "Skills"],
  ["files", "Files"],
  ["tools", "Tool calls"],
  ["conversation", "Conversation"],
  ["injected", "Injected context"],
  ["rest", "Unattributed"],
];
const CHARACTERS_PER_TOKEN = 4;
// Dense text costs about one token per two characters. Growth beyond that came from
// something the log does not show.
const MAX_TOKENS_PER_CHARACTER = 0.6;

export function measure(events) {
  let settled = [];
  let pending = [];
  let total = 0;
  let reply = 0;

  /** The window now holds `next` tokens, so the pending items cost the difference. */
  const settle = (next) => {
    const visible = pending.filter((item) => item.size !== null);
    const hidden = pending.filter((item) => item.size === null);
    const size = visible.reduce((sum, item) => sum + item.size, 0);
    const estimate = size / CHARACTERS_PER_TOKEN;
    let growth = next - total;
    if (growth < estimate / 2) {
      // Something earlier was dropped, such as old thinking. Shrink what was there.
      growth = Math.min(next, estimate);
      const scale = total > 0 ? (next - growth) / total : 0;
      for (const item of settled) item.tokens *= scale;
      if (total === 0) growth = next;
    }
    // An item of unknown length takes what the others do not need.
    const limit = hidden.length > 0 ? estimate : size * MAX_TOKENS_PER_CHARACTER;
    const known = Math.min(growth, limit);
    const rest = growth - known;
    for (const item of visible) {
      settled.push({ ...item, tokens: size > 0 ? (known * item.size) / size : 0 });
    }
    for (const item of hidden) settled.push({ ...item, tokens: rest / hidden.length });
    if (hidden.length === 0) settled.push({ group: "rest", name: "", tokens: rest });
    pending = [];
    total = next;
  };

  for (const event of events) {
    if (event.request === undefined) pending.push(event);
    else {
      settle(event.request);
      reply = event.output;
    }
  }
  if (total > 0) settle(total + reply);
  // Nothing was sent since the last compaction, so lengths are all there is.
  else settle(pending.reduce((sum, item) => sum + (item.size ?? 0), 0) / CHARACTERS_PER_TOKEN);

  const sums = new Map(GROUPS.map(([id]) => [id, new Map()]));
  for (const { group, name, tokens } of settled) {
    const names = sums.get(group);
    names.set(name, (names.get(name) ?? 0) + tokens);
  }
  const groups = GROUPS.map(([id, label]) => {
    const items = [...sums.get(id)]
      .map(([name, tokens]) => ({ name, tokens: Math.round(tokens) }))
      .filter((item) => item.tokens > 0)
      .sort((a, b) => b.tokens - a.tokens);
    const tokens = items.reduce((sum, item) => sum + item.tokens, 0);
    return { id, label, tokens, items: id === "rest" ? [] : items };
  });
  return { usedTokens: Math.round(total), groups: groups.filter((group) => group.tokens > 0) };
}

/** Null when the log holds no request, so there is nothing to measure. */
export function breakdown(driver, log) {
  const events = READERS[driver](log);
  return events.some((event) => event.request !== undefined) ? measure(events) : null;
}
