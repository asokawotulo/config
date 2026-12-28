// Runs inside the bundled T3 Code frontend, before it. Adds a context breakdown to the thread
// details card, using the connection the app already has to its server.
{
const BUILT_FOR = document.currentScript.dataset.builtFor;
const REFRESH_MS = 10_000;
const OPEN_KEY = "t3-overlay:context-open";

// ---------------------------------------------------------------- server connection

const NativeWebSocket = window.WebSocket;
const connections = new Set();
const PART = "\u001e";
// The app counts its own request ids up from zero.
let nextId = 2 ** 52;

class Connection {
  waiting = new Map();
  parts = "";
  constructor(socket) {
    this.socket = socket;
    socket.addEventListener("message", ({ data }) => typeof data === "string" && this.receive(data));
    // The details card can appear first, and then it is waiting for this.
    socket.addEventListener("open", () => setTimeout(refresh, 500));
    socket.addEventListener("close", () => {
      connections.delete(this);
      for (const { reject } of this.waiting.values()) reject(new Error("Connection closed"));
    });
  }
  receive(frame) {
    // Large messages arrive in marked parts, then an unmarked last one.
    if (frame.startsWith(PART)) return void (this.parts += frame.slice(1));
    const whole = this.parts + frame;
    this.parts = "";
    if (this.waiting.size === 0 || !whole.includes('"Exit"')) return;
    for (const message of [JSON.parse(whole)].flat()) {
      const request = message._tag === "Exit" && this.waiting.get(Number(message.requestId));
      if (!request) continue;
      if (message.exit._tag === "Success") request.resolve(message.exit.value);
      else request.reject(new Error(`${request.tag} failed`));
    }
  }
  call(tag, payload) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { tag, resolve, reject });
      setTimeout(() => reject(new Error(`${tag} timed out`)), 15_000);
      this.socket.send(JSON.stringify({ _tag: "Request", id, tag, payload, headers: [] }));
    }).finally(() => this.waiting.delete(id));
  }
  config() {
    return (this.settings ??= this.call("server.getConfig", {}).catch((error) => {
      this.settings = undefined;
      throw error;
    }));
  }
}

window.WebSocket = class WebSocket extends NativeWebSocket {
  constructor(url, protocols) {
    super(url, protocols);
    if (new URL(this.url).searchParams.has("frameParts")) connections.add(new Connection(this));
  }
};

// ---------------------------------------------------------------- panel

const style = document.createElement("style");
style.textContent = `
.t3o { --system:#257de0; --mcp:#f47230; --skills:#00b894; --files:#f2a600; --tools:#ee7fac;
  --conversation:#008a17; --injected:#6a4ce2; --rest:#a1a1aa;
  min-width:0; padding:6px; font-size:12px; line-height:16px;
  border-top:1px solid var(--border); color:var(--foreground); font-variant-numeric:tabular-nums; }
.dark .t3o { --system:#338ced; --mcp:#e76624; --skills:#00a888; --files:#d28e05; --tools:#e24d8b;
  --conversation:#0aac23; --injected:#9887ef; --rest:#71717a; }
.t3o button { border:0; background:none; color:inherit; font:inherit; text-align:start; }
.t3o-line, .t3o-row, .t3o-item { display:flex; align-items:center; gap:8px; }
.t3o-head { display:block; width:100%; padding:4px; border-radius:8px; }
.t3o-row { width:100%; padding:3px 4px; border-radius:6px; }
.t3o-head:hover, button.t3o-row:hover { background:color-mix(in srgb, var(--foreground) 6%, transparent); }
.t3o :focus-visible { outline:2px solid var(--ring, currentColor); outline-offset:-2px; }
.t3o-name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.t3o-strong { font-weight:500; }
.t3o-muted { color:var(--muted-foreground); font-weight:400; }
.t3o-bar { display:flex; gap:2px; height:6px; margin-top:8px; }
.t3o-bar span { min-width:2px; border-radius:1px; background:var(--c); transition:opacity .1s; }
.t3o-bar span:first-child { border-radius:3px 1px 1px 3px; }
.t3o-bar span:last-child { border-radius:1px 3px 3px 1px; }
.t3o-bar[data-active] span:not([data-on]) { opacity:.25; }
.t3o-dot { flex:none; width:8px; height:8px; border-radius:2px; background:var(--c); }
.t3o-chevron { flex:none; width:12px; height:12px; color:var(--muted-foreground); }
.t3o-chevron[data-to=down] { transform:rotate(90deg); }
.t3o-chevron[data-to=left] { transform:rotate(180deg); }
.t3o-body { padding-top:4px; }
/* A selected group with a long list is as tall as all eight groups. The half row shows it scrolls. */
.t3o-scroll { max-height:min(154px, 35vh); overflow-y:auto; overscroll-behavior:contain; scrollbar-gutter:stable; border-top:1px solid transparent; }
.t3o-scroll[data-moved] { border-top-color:var(--border); }
.t3o-groups { max-height:45vh; overflow-y:auto; }
.t3o-item { padding:2px 18px 2px 40px; color:var(--muted-foreground); }
.t3o-note { padding:6px 4px 4px; }
@media (prefers-reduced-motion: reduce) { .t3o * { transition:none !important; } }
`;
document.head.append(style);

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
};
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const count = (tokens) => compact.format(tokens).toLowerCase();
const percent = (part, whole) => {
  const value = (part / whole) * 100;
  return value > 0 && value < 1 ? "<1%" : `${Math.round(value)}%`;
};
const shortName = (name) => (name.startsWith("/") ? name.split("/").slice(-2).join("/") : name);

const HINTS = {
  rest: "Growth the session's log does not explain.",
  injected: "Added by the agent's own software, such as deferred tool names, environment details and reminders.",
};

const chevron = (to) => {
  const box = document.createElement("template");
  box.innerHTML = `<svg class="t3o-chevron" data-to="${to}" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>`;
  return box.content.firstChild;
};
/** `id` lets a redraw find the button that had focus. */
const button = (id, className, onClick, ...children) => {
  const node = el("button", className, ...children);
  node.type = "button";
  node.dataset.id = id;
  node.addEventListener("click", onClick);
  return node;
};

const panel = el("section", "t3o");
panel.setAttribute("aria-label", "Context breakdown");
let shown = null;
let open = localStorage.getItem(OPEN_KEY) === "true";
let selected = null;

function toggle() {
  open = !open;
  localStorage.setItem(OPEN_KEY, String(open));
  render();
}

function select(id) {
  const from = selected;
  selected = id;
  render();
  panel.querySelector(`button[data-id="${id === null ? from : "back"}"]`)?.focus({ preventScroll: true });
}

panel.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !open || selected === null) return;
  // T3 Code has its own uses for Escape.
  event.preventDefault();
  event.stopPropagation();
  select(null);
});

function render() {
  const { groups, usedTokens, maxTokens, serverVersion } = shown;
  const group = groups.find(({ id, items }) => id === selected && items.length > 0);
  if (!group) selected = null;

  const bar = el("div", "t3o-bar");
  bar.setAttribute("aria-hidden", "true");
  const highlight = (id) => {
    bar.toggleAttribute("data-active", id !== null);
    for (const span of bar.children) span.toggleAttribute("data-on", span.dataset.id === id);
  };
  const tip = ({ id, label, tokens }) =>
    `${label}: ${tokens.toLocaleString("en")} tokens, ${percent(tokens, usedTokens)} of used context${HINTS[id] ? `. ${HINTS[id]}` : ""}`;
  for (const entry of groups) {
    const segment = el("span", "");
    segment.dataset.id = entry.id;
    segment.title = tip(entry);
    segment.style.cssText = `flex:${entry.tokens} 0 0;--c:var(--${entry.id})`;
    bar.append(segment);
  }
  if (open && group) highlight(group.id);

  const summary = el(
    "div",
    "t3o-line t3o-strong",
    el("span", "t3o-name", "Context"),
    el("span", "t3o-muted", maxTokens ? `${count(usedTokens)} / ${count(maxTokens)}` : count(usedTokens)),
    el("span", "", maxTokens ? percent(usedTokens, maxTokens) : ""),
    chevron(open ? "down" : "right"),
  );
  const head = button("head", "t3o-head", toggle, summary, bar);
  head.setAttribute("aria-expanded", String(open));

  const labelOf = (entry) => {
    const dot = el("span", "t3o-dot");
    dot.style.setProperty("--c", `var(--${entry.id})`);
    return [dot, el("span", "t3o-name", entry.label), el("span", "", count(entry.tokens))];
  };
  const groupList = () =>
    el(
      "div",
      "t3o-groups",
      ...groups.map((entry) => {
        const row =
          entry.items.length > 0
            ? button(entry.id, "t3o-row", () => select(entry.id), ...labelOf(entry), chevron("right"))
            : el("div", "t3o-row", ...labelOf(entry), el("span", "t3o-chevron"));
        row.title = tip(entry);
        row.addEventListener("pointerenter", () => highlight(entry.id));
        row.addEventListener("pointerleave", () => highlight(null));
        return row;
      }),
    );
  const selectedGroup = () => {
    const back = button("back", "t3o-row t3o-strong", () => select(null), chevron("left"), ...labelOf(group), el("span", "t3o-chevron"));
    back.title = `${tip(group)}. Click to go back.`;
    back.setAttribute("aria-label", `${group.label}, ${count(group.tokens)}. Back to all groups`);
    const list = el(
      "div",
      "t3o-scroll",
      ...group.items.map((item) => {
        const name = el("span", "t3o-name", shortName(item.name));
        name.title = item.name;
        return el("div", "t3o-item", name, el("span", "", count(item.tokens)));
      }),
    );
    list.dataset.id = "items";
    list.tabIndex = 0;
    list.setAttribute("role", "region");
    list.setAttribute("aria-label", `${group.label} items`);
    list.addEventListener("scroll", () => list.toggleAttribute("data-moved", list.scrollTop > 0));
    return el("div", "", back, list);
  };

  const stale = serverVersion && serverVersion !== BUILT_FOR;
  const focused = panel.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  const before = panel.querySelector(".t3o-scroll");
  const scrollTop = before && panel.dataset.group === selected ? before.scrollTop : 0;
  panel.dataset.group = selected ?? "";
  panel.replaceChildren(
    head,
    ...(open ? [el("div", "t3o-body", group ? selectedGroup() : groupList())] : []),
    ...(stale ? [el("div", "t3o-note t3o-muted", `Built for ${BUILT_FOR}. T3 Code is now ${serverVersion}, so run the overlay build again.`)] : []),
  );
  if (scrollTop > 0 && open) panel.querySelector(".t3o-scroll").scrollTop = scrollTop;
  if (focused) panel.querySelector(`[data-id="${focused}"]:not(span)`)?.focus({ preventScroll: true });
}

/** Desktop puts the route in the hash, browsers in the path: /<environment>/<thread>. */
function currentThread() {
  const route = location.hash.startsWith("#/") ? location.hash.slice(1) : location.pathname;
  const [environment, thread] = route.split("?")[0].split("/").filter(Boolean);
  return thread && /^[0-9a-f-]{36}$/i.test(environment) ? decodeURIComponent(thread) : null;
}

/** Signs a link to a file on the server's machine, or returns null when it does not exist. */
async function openFile(connection, threadId, path) {
  const asset = await connection
    .call("assets.createUrl", {
      resource: { _tag: "media-file", threadId, path, disposition: "attachment" },
    })
    .catch(() => null);
  if (!asset) return null;
  const origin = new URL(connection.socket.url).origin.replace(/^ws/, "http");
  return { path, url: origin + asset.relativeUrl, revision: `${path}:${asset.fileRevision}` };
}

async function download(file, from, to) {
  // The end of a range is inclusive.
  const response = await fetch(file.url, { headers: { Range: `bytes=${from}-${to - 1}` } });
  if (!response.ok) throw new Error(`Session log: HTTP ${response.status}`);
  return response.text();
}

async function sizeOf(file) {
  const response = await fetch(file.url, { method: "HEAD" });
  if (!response.ok) throw new Error(`Session log: HTTP ${response.status}`);
  return Number(response.headers.get("Content-Length"));
}

const CHUNK = 16 * 1024 * 1024;

/** The end of a log, back to its last compaction. Codex logs can pass 100 MB. */
async function readBack(file, end, marker) {
  let from = Math.max(0, end - CHUNK);
  let text = end > 0 ? await download(file, from, end) : "";
  while (from > 0 && !text.includes(marker)) {
    const next = Math.max(0, from - CHUNK);
    text = (await download(file, next, from)) + text;
    from = next;
  }
  return { text, complete: from === 0 && !text.includes(marker) };
}

async function readWhole(file) {
  const response = await fetch(file.url);
  if (!response.ok) throw new Error(`Session log: HTTP ${response.status}`);
  return response.text();
}

const CLAUDE = {
  async find({ connection, threadId, session, projection }) {
    for (const folder of new Set(projection.providerSessions.map((entry) => entry.cwd))) {
      const project = folder.replace(/[^a-zA-Z0-9]/g, "-");
      const path = `~/.claude/projects/${project}/${session}.jsonl`;
      const file = await openFile(connection, threadId, path);
      if (file) return file;
    }
    return null;
  },
  read: readWhole,
};

const PI = {
  // Pi names a session by the path of its log.
  find: ({ connection, threadId, session }) => openFile(connection, threadId, session),
  read: readWhole,
};

const ANTIGRAVITY = {
  async find({ connection, threadId, session }) {
    // T3 Code keeps one folder per Antigravity profile, next to its own settings.
    const { keybindingsConfigPath } = await connection.config();
    const root = keybindingsConfigPath.replace(/[^/]+$/, "providers/antigravity/");
    const { entries } = await connection.call("filesystem.browse", { partialPath: root });
    for (const { fullPath } of entries) {
      const log = `antigravity-acp/brain/${session}/.system_generated/logs/transcript_full.jsonl`;
      const file = await openFile(connection, threadId, `${fullPath}/${log}`);
      if (file) return file;
    }
    return null;
  },
  read: readWhole,
};

const CODEX_LOGS = "~/.codex/sessions";
const CODEX_ARCHIVE = "~/.codex/archived_sessions";

/** Codex files a log under the day it began, and starts another file when a session is split. */
async function listCodexLogs(connection, session) {
  const list = (cwd, directoryPath) =>
    connection.call("projects.listEntries", { cwd, directoryPath }).then(
      ({ entries }) => entries.map(({ path }) => path),
      () => [],
    );
  // The ID starts with its creation time. A day's slack covers the server's time zone.
  const created = Number.parseInt(session.replaceAll("-", "").slice(0, 12), 16);
  const since = new Date(created - 86_400_000).toISOString().slice(0, 10).replaceAll("-", "/");
  let folders = [""];
  for (const length of [4, 7, 10]) {
    const deeper = await Promise.all(folders.map((folder) => list(CODEX_LOGS, folder)));
    folders = deeper.flat().filter((path) => path.length === length && path >= since.slice(0, length));
  }
  const live = await Promise.all(folders.map((folder) => list(CODEX_LOGS, folder)));
  const paths = [
    ...live.flat().map((path) => `${CODEX_LOGS}/${path}`),
    ...(await list(CODEX_ARCHIVE, "")).map((path) => `${CODEX_ARCHIVE}/${path}`),
  ];
  const name = (path) => path.split("/").at(-1);
  // Names start with a timestamp, so the newest file sorts last.
  return paths
    .filter((path) => path.endsWith(".jsonl"))
    .sort((a, b) => (name(a) < name(b) ? -1 : 1));
}

const codexLogs = new Map();

/** The logs that may belong to a session, oldest first. Kept for a minute: an old session has many days to list. */
async function codexFiles(connection, session) {
  const known = codexLogs.get(session);
  if (known && Date.now() - known.at < 60_000) return known.files;
  const files = await listCodexLogs(connection, session);
  if (files.some((file) => file.includes(session))) codexLogs.set(session, { files, at: Date.now() });
  return files;
}

const CODEX = {
  async find({ connection, threadId, session }) {
    const files = await codexFiles(connection, session);
    const path = files.findLast((file) => file.includes(session));
    const file = path && (await openFile(connection, threadId, path));
    return file ? { ...file, connection, threadId } : null;
  },
  async read(file) {
    const marker = '"type":"compacted"';
    let text = "";
    let end = await sizeOf(file);
    for (let current = file; current; ) {
      const part = await readBack(current, end, marker);
      text = part.text + text;
      if (!part.complete) break;
      // A split session continues another file, up to a byte offset.
      const first = part.text.slice(0, part.text.indexOf("\n"));
      const base = first.startsWith("{") ? JSON.parse(first).payload?.history_base : null;
      if (!base) break;
      const files = await codexFiles(file.connection, base.thread_id);
      const path = files.findLast((name) => name.endsWith(`${base.thread_id}.jsonl`));
      current = path && (await openFile(file.connection, file.threadId, path));
      end = base.end_byte_offset;
    }
    return text;
  },
};

const PROVIDERS = { claudeAgent: CLAUDE, codex: CODEX, pi: PI, antigravity: ANTIGRAVITY };

/** The thread's session log, through the server that runs the thread. */
async function locate(threadId) {
  for (const connection of connections) {
    if (connection.socket.readyState !== NativeWebSocket.OPEN) continue;
    const projection = await connection
      .call("orchestration.getThreadProjection", {
        threadId,
        fields: ["providerThreads", "providerTurns", "providerSessions"],
      })
      .catch(() => null);
    if (!projection) continue; // Another environment's thread.
    const active = projection.providerThreads.find(
      (entry) => entry.id === projection.thread.activeProviderThreadId,
    );
    const session = active?.nativeThreadRef?.nativeId;
    const provider = PROVIDERS[active?.driver];
    if (!provider || !session) return null;
    const file = await provider.find({ connection, threadId, session, projection });
    if (!file) return null;
    const usage = projection.providerTurns.findLast(
      (turn) => turn.providerThreadId === active.id && turn.tokenUsage,
    )?.tokenUsage;
    return {
      connection,
      driver: active.driver,
      revision: file.revision,
      read: () => provider.read(file),
      maxTokens: usage?.maxTokens ?? active.contextUsage?.maxTokens ?? null,
    };
  }
  return null;
}

let shownThread = null;
let shownRevision = null;
let loading = null;

async function refresh() {
  const thread = currentThread();
  if (!thread || !panel.isConnected || document.hidden || loading === thread) return;
  loading = thread;
  try {
    const found = await locate(thread);
    if (thread !== currentThread()) return;
    if (found && thread === shownThread && found.revision === shownRevision) return;
    if (!found) {
      panel.hidden = true;
      return;
    }
    const [{ breakdown }, log, config] = await Promise.all([
      import("/t3-overlay/breakdown.js"),
      found.read(),
      found.connection.config().catch(() => null),
    ]);
    if (thread !== currentThread()) return;
    const data = breakdown(found.driver, log);
    if (thread !== shownThread) selected = null;
    shownThread = thread;
    shownRevision = found.revision;
    panel.hidden = data === null;
    if (!data) return;
    const serverVersion = config?.environment.serverVersion;
    shown = { ...data, maxTokens: found.maxTokens, serverVersion };
    render();
  } catch (error) {
    console.warn("[context panel]", error);
  } finally {
    if (loading === thread) loading = null;
  }
}

function attach() {
  const card = document.querySelector("[data-thread-details-card]");
  const moved = card && panel.parentElement !== card;
  if (moved) card.append(panel);
  if (currentThread() !== shownThread) panel.hidden = true;
  if (moved) void refresh();
}

let queued = false;
new MutationObserver(() => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    attach();
  });
}).observe(document.documentElement, { childList: true, subtree: true });
let lastUrl = location.href;
setInterval(() => {
  // Router navigation uses pushState, which fires no event.
  if (location.href === lastUrl) return;
  lastUrl = location.href;
  attach();
  void refresh();
}, 250);
setInterval(refresh, REFRESH_MS);
document.addEventListener("visibilitychange", refresh);
panel.hidden = true;
attach();
}
