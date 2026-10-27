import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getAgentDir, type Theme } from "@earendil-works/pi-coding-agent";
import { backgroundAnsi, parseColor } from "@earendil-works/pi-tui";
import type { DiffBackgroundColorKey } from "./types.ts";

const BACKGROUND_RESET = "\x1b[49m";
const FULL_SGR_RESET = /\x1b\[0m/g;
const customBackgrounds = new WeakMap<Theme["colors"], Partial<Record<DiffBackgroundColorKey, string>>>();

function readCustomBackgrounds(theme: Theme): Partial<Record<DiffBackgroundColorKey, string>> {
  const backgrounds: Partial<Record<DiffBackgroundColorKey, string>> = {};
  const sourcePath = theme.sourcePath ?? (
    theme.name && theme.name !== "system" && !theme.name.includes("/")
      ? join(getAgentDir(), "themes", `${theme.name}.json`)
      : undefined
  );
  if (!sourcePath) return backgrounds;

  try {
    const document = JSON.parse(readFileSync(sourcePath, "utf8").replace(/^\uFEFF/, ""));
    const vars: Record<string, unknown> = document.vars ?? {};
    for (const key of ["toolDiffAddedBg", "toolDiffRemovedBg"] as const) {
      try {
        let value = vars[key];
        const visited = new Set<string>();
        while (typeof value === "string" && Object.hasOwn(vars, value)) {
          if (visited.has(value)) throw new Error("Circular theme variable");
          visited.add(value);
          value = vars[value];
        }
        if (value === "") backgrounds[key] = BACKGROUND_RESET;
        else if (typeof value === "string" || typeof value === "number") {
          backgrounds[key] = backgroundAnsi(parseColor(value), theme.getColorMode());
        }
      } catch {
        // An invalid extension variable must not break the rest of the diff.
      }
    }
  } catch {
    // Built-in, in-memory, and unavailable theme files use native backgrounds.
  }
  return backgrounds;
}

export function foregroundAnsiToBackground(ansi: string): string | undefined {
  const background = ansi.replace("[38;", "[48;");
  return background === ansi ? undefined : background;
}

function fallbackBackground(theme: Theme, key: DiffBackgroundColorKey): string {
  return key === "toolDiffAddedBg"
    ? theme.getBgAnsi("toolSuccessBg")
    : theme.getBgAnsi("toolErrorBg");
}

export function getDiffBackgroundAnsi(theme: Theme, key: DiffBackgroundColorKey): string {
  // `colors` changes on theme reload, even when callers hold Pi's stable theme proxy.
  const palette = theme.colors;
  let backgrounds = customBackgrounds.get(palette);
  if (!backgrounds) {
    backgrounds = readCustomBackgrounds(theme);
    if (palette) customBackgrounds.set(palette, backgrounds);
  }
  if (backgrounds[key] !== undefined) return backgrounds[key];

  // Preserve support for older Pi versions that allowed custom foreground tokens.
  try {
    const foreground = theme.getFgAnsi(key as Parameters<Theme["getFgAnsi"]>[0]);
    return foregroundAnsiToBackground(foreground) ?? fallbackBackground(theme, key);
  } catch {
    return fallbackBackground(theme, key);
  }
}

export function applyDiffBackground(
  theme: Theme,
  key: DiffBackgroundColorKey,
  text: string,
): string {
  const background = getDiffBackgroundAnsi(theme, key);
  const stableText = text.replace(FULL_SGR_RESET, `\x1b[0m${background}`);
  return `${background}${stableText}${BACKGROUND_RESET}`;
}
