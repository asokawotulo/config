import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import * as os from "node:os";
import { join } from "node:path";
import fffDataPaths from "./index.ts";

const envKeys = ["FFF_FRECENCY_DB", "FFF_HISTORY_DB"] as const;
let savedEnv: Partial<Record<(typeof envKeys)[number], string>>;

beforeEach(() => {
  savedEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  delete process.env.FFF_FRECENCY_DB;
  delete process.env.FFF_HISTORY_DB;
});

afterEach(() => {
  for (const key of envKeys) {
    const value = savedEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function withHome(home: string, run: () => void): void {
  const homeLookup = spyOn(os, "homedir").mockReturnValue(home);
  try {
    run();
  } finally {
    homeLookup.mockRestore();
  }
}

describe("FFF data paths", () => {
  for (const user of ["fff-user-a", "fff user b"]) {
    test(`uses the current home directory for ${user} without shell exports`, () => {
      const home = join(os.tmpdir(), user);
      withHome(home, () => {
        fffDataPaths();

        expect(process.env.FFF_FRECENCY_DB).toBe(join(home, ".local", "share", "fff", "frecency"));
        expect(process.env.FFF_HISTORY_DB).toBe(join(home, ".local", "share", "fff", "history"));
      });
    });
  }

  test("preserves explicit database overrides", () => {
    process.env.FFF_FRECENCY_DB = "/custom/frecency";
    process.env.FFF_HISTORY_DB = "/custom/history";

    fffDataPaths();

    expect(process.env.FFF_FRECENCY_DB).toBe("/custom/frecency");
    expect(process.env.FFF_HISTORY_DB).toBe("/custom/history");
  });

  test("fills in a missing path without changing the other override", () => {
    const home = join(os.tmpdir(), "fff-user-c");
    process.env.FFF_FRECENCY_DB = "/custom/frecency";
    withHome(home, () => {
      fffDataPaths();

      expect(process.env.FFF_FRECENCY_DB).toBe("/custom/frecency");
      expect(process.env.FFF_HISTORY_DB).toBe(join(home, ".local", "share", "fff", "history"));
    });
  });

  test("preserves empty overrides that disable persistence", () => {
    process.env.FFF_FRECENCY_DB = "";
    process.env.FFF_HISTORY_DB = "";

    fffDataPaths();

    expect(process.env.FFF_FRECENCY_DB).toBe("");
    expect(process.env.FFF_HISTORY_DB).toBe("");
  });

  test("keeps the same defaults when reloaded", () => {
    fffDataPaths();
    const frecency = process.env.FFF_FRECENCY_DB;
    const history = process.env.FFF_HISTORY_DB;

    fffDataPaths();

    expect(process.env.FFF_FRECENCY_DB).toBe(frecency);
    expect(process.env.FFF_HISTORY_DB).toBe(history);
  });
});
