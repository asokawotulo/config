import { describe, expect, test } from "bun:test";
import type {
  ExtensionAPI,
  ExtensionContext,
  SessionEntry,
  Theme,
} from "@earendil-works/pi-coding-agent";
import {
  TuiAltScreen,
  visibleWidth,
  type Component,
  type Terminal,
} from "@earendil-works/pi-tui";
import { resolveGitMetadata } from "./git-metadata.ts";
import {
  buildSidebarMetadata,
  calculateLatestCacheHitRate,
  formatDirectory,
  formatTokenCount,
  type SidebarMetadata,
} from "./metadata.ts";
import { calculateSessionCost } from "./session-cost.ts";
import {
  contextUsageColor,
  SIDEBAR_WIDTH,
  SidebarComponent,
} from "./sidebar.ts";

function entry(value: unknown): SessionEntry {
  return value as SessionEntry;
}

function usage(cost: number) {
  return {
    input: 0,
    output: 0,
    cacheRead: 0,
    cacheWrite: 0,
    totalTokens: 0,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: cost },
  };
}

function widgetMetadata(): SidebarMetadata {
  return {
    directory: "~/config",
    branchWorktree: "main",
    sessionName: "UI customization",
    contextTokens: "0",
    contextWindow: "272K",
    contextPercent: 0,
    latestCacheHitRate: 75,
    cost: 1.234,
    modelName: "gpt-5.6-sol",
    thinkingLevel: "medium",
  };
}

function identityTheme(): Theme {
  const identity = (text: string) => text;
  return {
    fg: (_color: string, text: string) => text,
    bg: (_color: string, text: string) => text,
    bold: identity,
  } as unknown as Theme;
}

class SelectionTerminal implements Terminal {
  writes: string[] = [];
  kittyProtocolActive = false;

  constructor(
    public columns: number,
    public rows: number,
  ) {}

  start(): void {}
  stop(): void {}
  async drainInput(): Promise<void> {}
  write(data: string): void {
    this.writes.push(data);
  }
  moveBy(): void {}
  hideCursor(): void {}
  showCursor(): void {}
  clearLine(): void {}
  clearFromCursor(): void {}
  clearScreen(): void {}
  setTitle(): void {}
  setProgress(): void {}
  setProgramStatus(): void {}
}

describe("status widget metadata", () => {
  test("counts recorded assistant, tool, compaction, branch-summary, and standalone costs", () => {
    const entries = [
      entry({
        type: "message",
        message: { role: "assistant", usage: usage(1) },
      }),
      entry({
        type: "message",
        message: {
          role: "toolResult",
          usage: usage(2),
          details: { agents: [{ usage: usage(99) }] },
        },
      }),
      entry({ type: "compaction", usage: usage(3) }),
      entry({ type: "branch_summary", usage: usage(4) }),
      entry({ type: "usage", kind: "cache_warm", usage: { cost: 0.25 } }),
    ];

    expect(calculateSessionCost(entries)).toBe(10.25);
  });

  test("ignores missing and malformed billing", () => {
    const entries = [undefined, -1, NaN, Infinity, { total: "2" }].map(
      (cost) => entry({ type: "usage", usage: { cost } }),
    );

    expect(calculateSessionCost(entries)).toBe(0);
  });

  test("formats context tokens, percentages, and home-relative directories", () => {
    expect(formatTokenCount(0)).toBe("0");
    expect(formatTokenCount(272_000)).toBe("272K");
    expect(formatTokenCount(null)).toBe("?");
    expect(formatDirectory("/Users/test/project", "/Users/test")).toBe(
      "~/project",
    );
    expect(contextUsageColor(50)).toBe("muted");
    expect(contextUsageColor(50.01)).toBe("accent");
    expect(contextUsageColor(80)).toBe("accent");
    expect(contextUsageColor(80.01)).toBe("error");
  });

  test("uses the latest assistant prompt cache hit rate", () => {
    const entries = [
      entry({
        type: "message",
        message: {
          role: "assistant",
          usage: { ...usage(0), input: 20, cacheRead: 80 },
        },
      }),
      entry({
        type: "message",
        message: {
          role: "assistant",
          usage: { ...usage(0), input: 25, cacheRead: 75 },
        },
      }),
    ];

    expect(calculateLatestCacheHitRate(entries)).toBe(75);
    expect(
      calculateLatestCacheHitRate([
        ...entries,
        entry({
          type: "message",
          message: { role: "assistant", usage: { ...usage(0), input: 100 } },
        }),
      ]),
    ).toBe(0);
    expect(
      calculateLatestCacheHitRate([
        entry({
          type: "message",
          message: { role: "assistant", usage: { ...usage(0), input: 100 } },
        }),
      ]),
    ).toBeNull();
  });

  test("carries the raw context percentage", () => {
    const pi = {
      getSessionName: () => "test session",
      getThinkingLevel: () => "off",
    } as unknown as ExtensionAPI;
    const ctx = {
      cwd: "/repo",
      getContextUsage: () => ({
        tokens: 10_000,
        contextWindow: 100_000,
        percent: 63.125,
      }),
      sessionManager: { getEntries: () => [], getBranch: () => [] },
    } as unknown as ExtensionContext;

    expect(
      buildSidebarMetadata(pi, ctx, { branchWorktree: "main" }).contextPercent,
    ).toBe(63.125);
  });

  test("formats linked worktrees as branch/worktree", async () => {
    const pi = {
      exec: async () => ({
        code: 0,
        stdout:
          "/repo/worktrees/feature\n/repo/.git/worktrees/feature\n/repo/.git\nfeature/login\n",
        stderr: "",
        killed: false,
      }),
    } as unknown as ExtensionAPI;

    await expect(
      resolveGitMetadata(pi, "/repo/worktrees/feature"),
    ).resolves.toEqual({
      branchWorktree: "feature/login/feature",
    });
  });
});

describe("SidebarComponent", () => {
  test("deactivated children never consult stale session callbacks", () => {
    let stale = false;
    const live = <T>(value: T): T => {
      if (stale) throw new Error("stale session callback");
      return value;
    };
    const sidebar = new SidebarComponent(
      () => live(widgetMetadata()),
      () => live(identityTheme()),
      () => live(34),
    );
    expect(sidebar.render(SIDEBAR_WIDTH).join("\n")).toContain("~/config");
    const [separator, viewport] = (sidebar as unknown as {
      children: Component[];
    }).children;
    const content = (viewport as unknown as { children: Component[] })
      .children[0]!;

    stale = true;
    sidebar.deactivate();
    sidebar.deactivate();
    expect(separator!.render(1)).toEqual([" "]);
    expect(content.render(SIDEBAR_WIDTH - 1)).toEqual([
      " ".repeat(SIDEBAR_WIDTH - 1),
    ]);
    expect(sidebar.render(SIDEBAR_WIDTH)).toEqual([
      " ".repeat(SIDEBAR_WIDTH),
    ]);
    sidebar.invalidate();
    expect(sidebar.render(SIDEBAR_WIDTH).join("")).not.toContain("config");
  });

  test("renders session metadata in the expected order", () => {
    const sidebar = new SidebarComponent(
      widgetMetadata,
      identityTheme,
      () => 34,
    );
    const lines = sidebar.render(SIDEBAR_WIDTH);
    const text = lines.join("\n");

    const sectionRow = (heading: string) =>
      lines.findIndex((line) => line.replace(/^│\s*/, "").trim() === heading);
    expect(sectionRow("Directory")).toBeLessThan(sectionRow("Session"));
    expect(sectionRow("Session")).toBeLessThan(sectionRow("Context"));
    expect(sectionRow("Context")).toBeLessThan(sectionRow("Model"));
    expect(sectionRow("Model")).toBeGreaterThanOrEqual(0);
    expect(text).toContain("~/config");
    expect(text).toContain("0 / 272K  0.00%");
    expect(text).toContain("Cache hit 75.0%");
    expect(text).toContain("Session cost $1.234");
    expect(text.indexOf("0 / 272K")).toBeLessThan(
      text.indexOf("Cache hit 75.0%"),
    );
    expect(text.indexOf("Cache hit 75.0%")).toBeLessThan(
      text.indexOf("Session cost $1.234"),
    );
    expect(text).not.toContain("Ctrl+B hide");
    expect(text).not.toContain("/workflows inspect");
    expect(text).not.toContain("─");
    expect(lines.every((line) => line.startsWith("│"))).toBe(true);
    expect(lines.every((line) => visibleWidth(line) === SIDEBAR_WIDTH)).toBe(
      true,
    );

    const withoutCacheRate = new SidebarComponent(
      () => ({ ...widgetMetadata(), latestCacheHitRate: null }),
      identityTheme,
      () => 34,
    )
      .render(SIDEBAR_WIDTH)
      .join("\n");
    expect(withoutCacheRate).not.toContain("Cache hit");
  });

  test("keeps key metadata readable at short and narrow sizes", () => {
    for (const [height, width] of [[6, 40], [9, 40], [34, 22]] as const) {
      const lines = new SidebarComponent(
        widgetMetadata,
        identityTheme,
        () => height,
      ).render(width);
      const text = lines.join("\n");
      expect(lines).toHaveLength(height);
      expect(lines.every((line) => visibleWidth(line) === width)).toBe(true);
      for (const heading of ["Directory", "Session", "Context", "Model"])
        expect(text).toContain(heading);
    }
  });

  test("caches by width and transcript height until invalidated", () => {
    const metadata = widgetMetadata();
    let metadataCalls = 0;
    let height = 34;
    const sidebar = new SidebarComponent(
      () => {
        metadataCalls += 1;
        return metadata;
      },
      identityTheme,
      () => height,
    );

    const first = sidebar.render(SIDEBAR_WIDTH);
    expect(sidebar.render(SIDEBAR_WIDTH)).toBe(first);
    expect(metadataCalls).toBe(1);

    height = 35;
    expect(sidebar.render(SIDEBAR_WIDTH)).toHaveLength(35);
    expect(metadataCalls).toBe(1);

    metadata.sessionName = "Updated session";
    sidebar.invalidate();
    expect(sidebar.render(SIDEBAR_WIDTH).join("\n")).toContain(
      "Updated session",
    );
    expect(metadataCalls).toBe(2);
  });

  test("copies multiline content without the separator", () => {
    const height = 12;
    const sidebar = new SidebarComponent(
      widgetMetadata,
      identityTheme,
      () => height,
    );
    const terminal = new SelectionTerminal(SIDEBAR_WIDTH, height);
    const tui = new TuiAltScreen(terminal);
    tui.setLayoutRoot(sidebar);
    tui.start();
    tui.renderNow(true);

    const select = tui as unknown as {
      handleSelectionMouseEvent(event: {
        button: number;
        x: number;
        y: number;
        release: boolean;
      }): void;
    };
    select.handleSelectionMouseEvent({
      button: 0,
      x: 2,
      y: 2,
      release: false,
    });
    select.handleSelectionMouseEvent({
      button: 32,
      x: 12,
      y: 4,
      release: false,
    });
    select.handleSelectionMouseEvent({
      button: 0,
      x: 12,
      y: 4,
      release: true,
    });

    const clipboardWrite = terminal.writes.findLast((write) =>
      write.startsWith("\u001b]52;c;"),
    );
    expect(clipboardWrite).toBeDefined();
    const encoded = clipboardWrite!.slice("\u001b]52;c;".length, -1);
    const copied = Buffer.from(encoded, "base64").toString("utf8");
    expect(copied).toContain("Directory");
    expect(copied).toContain("~/config");
    expect(copied).not.toContain("│");

    tui.stop();
  });
});
