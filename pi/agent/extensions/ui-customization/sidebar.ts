import type { Theme } from "@earendil-works/pi-coding-agent";
import {
  HStack,
  ScrollView,
  truncateToWidth,
  visibleWidth,
  type Component,
} from "@earendil-works/pi-tui";
import type { SidebarMetadata } from "./metadata.ts";

export const SIDEBAR_WIDTH = 40;

const CHROME_ROWS = 2;
const OPTIONAL_PRIORITIES = [0, 50, 55, 60] as const;

type OptionalPriority = (typeof OPTIONAL_PRIORITIES)[number];
type SidebarColor = "muted" | "accent" | "error";

interface SidebarRow {
  text: string;
  color?: SidebarColor;
  heading?: boolean;
  optionalPriority?: OptionalPriority;
}

export function contextUsageColor(
  percent: number | null,
): "muted" | "accent" | "error" {
  if (percent === null || !Number.isFinite(percent) || percent <= 50) {
    return "muted";
  }
  return percent <= 80 ? "accent" : "error";
}

function formatContextPercent(percent: number | null): string {
  return percent === null || !Number.isFinite(percent)
    ? "?"
    : `${percent.toFixed(2)}%`;
}

function formatCost(cost: number): string {
  return `$${(Number.isFinite(cost) && cost >= 0 ? cost : 0).toFixed(3)}`;
}

function cacheHitRateRows(rate: number | null): SidebarRow[] {
  if (rate === null || !Number.isFinite(rate)) return [];
  return [
    {
      text: `Cache hit ${Math.max(0, Math.min(100, rate)).toFixed(1)}%`,
      optionalPriority: 50,
    },
  ];
}

function expandedRows(metadata: SidebarMetadata): SidebarRow[] {
  const contextColor = contextUsageColor(metadata.contextPercent);
  const spacer = (): SidebarRow => ({ text: "", optionalPriority: 0 });
  const heading = (text: string): SidebarRow => ({ text, heading: true });

  return [
    heading("Directory"),
    { text: metadata.directory },
    { text: metadata.branchWorktree, optionalPriority: 60 },
    spacer(),
    heading("Session"),
    { text: metadata.sessionName },
    spacer(),
    heading("Context"),
    {
      text: `${metadata.contextTokens} / ${metadata.contextWindow}  ${formatContextPercent(metadata.contextPercent)}`,
      color: contextColor,
    },
    ...cacheHitRateRows(metadata.latestCacheHitRate),
    { text: `Session cost ${formatCost(metadata.cost)}` },
    spacer(),
    heading("Model"),
    { text: metadata.modelName },
    { text: metadata.thinkingLevel, optionalPriority: 55 },
  ];
}

function compactRows(metadata: SidebarMetadata, budget: number): SidebarRow[] {
  const rows: SidebarRow[] = [
    { text: `Directory  ${metadata.directory}`, heading: true },
    { text: `Session    ${metadata.sessionName}`, heading: true },
    {
      text: `Context    ${metadata.contextTokens}/${metadata.contextWindow} ${formatContextPercent(metadata.contextPercent)}`,
      color: contextUsageColor(metadata.contextPercent),
      heading: true,
    },
    { text: `Model      ${metadata.modelName}`, heading: true },
  ];
  return rows.slice(0, budget);
}

function fitRows(rows: readonly SidebarRow[], budget: number): SidebarRow[] {
  let remaining = Math.max(0, rows.length - Math.max(0, budget));
  if (remaining === 0) return [...rows];

  const buckets = new Map<OptionalPriority, SidebarRow[]>(
    OPTIONAL_PRIORITIES.map((priority) => [priority, []]),
  );
  for (const row of rows) {
    if (row.optionalPriority !== undefined) {
      buckets.get(row.optionalPriority)!.push(row);
    }
  }

  const removed = new Set<SidebarRow>();
  for (const priority of OPTIONAL_PRIORITIES) {
    for (const row of buckets.get(priority)!) {
      if (remaining === 0) break;
      removed.add(row);
      remaining -= 1;
    }
    if (remaining === 0) break;
  }
  return rows.filter((row) => !removed.has(row));
}

function renderSidebarContentLine(
  theme: Theme,
  width: number,
  text: string,
): string {
  const safeWidth = Math.max(1, Math.floor(width));
  const clipped = truncateToWidth(text, safeWidth, "");
  const padded = `${clipped}${" ".repeat(
    Math.max(0, safeWidth - visibleWidth(clipped)),
  )}`;
  return theme.bg("customMessageBg", padded);
}

class SidebarSeparatorComponent implements Component {
  constructor(
    private readonly getTheme: () => Theme,
    private readonly getHeight: () => number,
    private readonly isActive: () => boolean,
  ) {}

  invalidate(): void {}

  render(_width: number): string[] {
    if (!this.isActive()) return [" "];
    const line = this.getTheme().fg("borderMuted", "│");
    return Array.from(
      { length: Math.max(1, Math.floor(this.getHeight())) },
      () => line,
    );
  }
}

class SidebarContentComponent implements Component {
  private cachedMetadata: SidebarMetadata | undefined;
  private cachedWidth: number | undefined;
  private cachedHeight: number | undefined;
  private cachedLines: string[] | undefined;

  constructor(
    private readonly getMetadata: () => SidebarMetadata,
    private readonly getTheme: () => Theme,
    private readonly getHeight: () => number,
    private readonly isActive: () => boolean,
  ) {}

  invalidate(): void {
    this.cachedMetadata = undefined;
    this.cachedWidth = undefined;
    this.cachedHeight = undefined;
    this.cachedLines = undefined;
  }

  render(width: number): string[] {
    if (!this.isActive()) return [" ".repeat(Math.max(1, Math.floor(width)))];
    const height = Math.max(1, Math.floor(this.getHeight()));
    if (
      this.cachedLines &&
      this.cachedWidth === width &&
      this.cachedHeight === height
    ) {
      return this.cachedLines;
    }

    const metadata = this.cachedMetadata ?? this.getMetadata();
    this.cachedMetadata = metadata;
    const theme = this.getTheme();
    const bodyBudget = Math.max(0, height - CHROME_ROWS);
    const expanded = fitRows(expandedRows(metadata), bodyBudget);
    const selected =
      expanded.length <= bodyBudget
        ? expanded
        : compactRows(metadata, bodyBudget);
    const body = selected.slice(0, bodyBudget);
    while (body.length < bodyBudget) body.push({ text: "" });

    const bodyLines = body.map((row) => {
      const text = truncateToWidth(row.text, Math.max(1, width - 1), "…");
      if (row.heading) return ` ${theme.fg("accent", theme.bold(text))}`;
      return ` ${theme.fg(row.color ?? "muted", text)}`;
    });

    this.cachedWidth = width;
    this.cachedHeight = height;
    this.cachedLines = [
      ` ${theme.fg("accent", theme.bold("Session Inspector"))}`,
      "",
      ...bodyLines,
    ]
      .slice(0, height)
      .map((line) => renderSidebarContentLine(theme, width, line));
    return this.cachedLines;
  }
}

/** Read-only inspector whose content owns a border-free selection region. */
export class SidebarComponent extends HStack {
  private readonly separator: SidebarSeparatorComponent;
  private readonly contentViewport: ScrollView;
  private readonly lifecycle: { active: boolean };
  private cachedWidth: number | undefined;
  private cachedHeight: number | undefined;
  private cachedLines: string[] | undefined;

  constructor(
    getMetadata: () => SidebarMetadata,
    getTheme: () => Theme,
    private readonly getHeight: () => number,
  ) {
    const lifecycle = { active: true };
    const isActive = () => lifecycle.active;
    const separator = new SidebarSeparatorComponent(
      getTheme,
      getHeight,
      isActive,
    );
    const content = new SidebarContentComponent(
      getMetadata,
      getTheme,
      getHeight,
      isActive,
    );
    const contentViewport = new ScrollView(content, {
      primary: false,
      overscroll: "chain",
    });
    super([
      {
        component: separator,
        basis: 1,
        grow: 0,
        shrink: 0,
        minSize: 1,
        maxSize: 1,
      },
      {
        component: contentViewport,
        basis: 0,
        grow: 1,
        shrink: 1,
        minSize: 1,
      },
    ]);
    this.separator = separator;
    this.contentViewport = contentViewport;
    this.lifecycle = lifecycle;
  }

  deactivate(): void {
    if (!this.lifecycle.active) return;
    this.lifecycle.active = false;
    this.invalidate();
  }

  override invalidate(): void {
    super.invalidate();
    this.cachedWidth = undefined;
    this.cachedHeight = undefined;
    this.cachedLines = undefined;
  }

  /** Preserve normal component rendering for measurement and focused tests. */
  override render(width: number): string[] {
    const safeWidth = Math.max(1, Math.floor(width));
    if (!this.lifecycle.active) return [" ".repeat(safeWidth)];
    const height = Math.max(1, Math.floor(this.getHeight()));
    if (
      this.cachedLines &&
      this.cachedWidth === safeWidth &&
      this.cachedHeight === height
    ) {
      return this.cachedLines;
    }

    const separatorLines = this.separator.render(1);
    const contentLines =
      safeWidth === 1 ? [] : this.contentViewport.render(safeWidth - 1);
    this.cachedWidth = safeWidth;
    this.cachedHeight = height;
    this.cachedLines = separatorLines.map(
      (separator, index) => `${separator}${contentLines[index] ?? ""}`,
    );
    return this.cachedLines;
  }
}
