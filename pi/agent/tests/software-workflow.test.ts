import { describe, expect, test } from "bun:test";
import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  formatSkillsForPrompt,
  loadSkillsFromDir,
  type Skill,
} from "@earendil-works/pi-coding-agent";

const agentDir = resolve(dirname(fileURLToPath(import.meta.url)), "../../../agents");
const skillsDir = join(agentDir, "skills");
const workflowDir = join(agentDir, "docs", "software-workflow");
const invocation = {
  "setup-project": true,
  grilling: false,
  "to-spec": true,
  "full-stop": true,
  council: false,
  "file-pr": false,
} as const;
const names = Object.keys(invocation) as (keyof typeof invocation)[];

function loadSkill(name: keyof typeof invocation): Skill {
  const loaded = loadSkillsFromDir({
    dir: join(skillsDir, name),
    source: "software-workflow-test",
  });
  expect(loaded.diagnostics).toEqual([]);
  expect(loaded.skills).toHaveLength(1);
  const skill = loaded.skills[0];
  if (!skill) throw new Error(`Skill not discovered: ${name}`);
  return skill;
}

async function markdownFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return markdownFiles(path);
      return entry.isFile() && entry.name.endsWith(".md") ? [path] : [];
    }),
  );
  return nested.flat();
}

describe("software workflow skill discovery", () => {
  for (const name of names) {
    test(`${name} has valid metadata and the intended invocation policy`, async () => {
      const skill = loadSkill(name);
      expect(skill.name).toBe(name);
      expect(skill.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(skill.name.length).toBeLessThanOrEqual(64);
      expect(skill.description.length).toBeGreaterThan(0);
      expect(skill.description.length).toBeLessThanOrEqual(1024);
      expect(skill.disableModelInvocation).toBe(invocation[name]);
      if (invocation[name]) {
        const policy = await readFile(join(skillsDir, name, "agents/openai.yaml"), "utf8");
        expect(policy).toMatch(/policy:\s+allow_implicit_invocation: false/);
      }

      const text = await readFile(skill.filePath, "utf8");
      expect(text.startsWith("---\n")).toBe(true);
      expect(text).not.toContain("{{");
    });
  }

  test("explicit commands stay out of automatic skill discovery", () => {
    const empty = formatSkillsForPrompt([]);
    for (const name of names) {
      const prompt = formatSkillsForPrompt([loadSkill(name)]);
      if (invocation[name]) expect(prompt).toBe(empty);
      else expect(prompt).not.toBe(empty);
    }
  });

  test("new names coexist with existing skills and templates do not register", () => {
    const loaded = loadSkillsFromDir({
      dir: skillsDir,
      source: "software-workflow-test",
    });
    expect(loaded.diagnostics).toEqual([]);
    const allNames = loaded.skills.map((skill) => skill.name);
    expect(new Set(allNames).size).toBe(allNames.length);
    for (const name of [...names, "handoff", "unslop", "clickup", "show-me"]) {
      expect(allNames).toContain(name);
    }
    expect(allNames.some((name) => name.includes("{{"))).toBe(false);
    expect(allNames).not.toContain("verify-project");
  });

  test("grilling is the single interview skill", () => {
    const loaded = loadSkillsFromDir({
      dir: skillsDir,
      source: "software-workflow-test",
    });
    const allNames = loaded.skills.map((skill) => skill.name);
    expect(allNames).toContain("grilling");
    expect(allNames).not.toContain("grill-me");
  });
});

describe("software workflow references", () => {
  test("local Markdown links resolve inside the agent configuration", async () => {
    const files = [
      join(agentDir, "README.md"),
      ...(await markdownFiles(workflowDir)),
      ...(await markdownFiles(skillsDir)),
    ];
    let localLinks = 0;
    const failures: string[] = [];
    for (const file of files) {
      const text = await readFile(file, "utf8");
      for (const match of text.matchAll(/!?\[[^\]\n]*\]\(([^)\n]+)\)/g)) {
        const href = match[1];
        if (!href || /^(?:[a-z][a-z0-9+.-]*:|#)/i.test(href)) continue;
        const pathname = href.split("#")[0];
        if (!pathname) continue;
        const target = resolve(dirname(file), decodeURIComponent(pathname));
        const targetRelative = relative(agentDir, target);
        if (targetRelative === ".." || targetRelative.startsWith("../")) {
          failures.push(`${relative(agentDir, file)} links outside the configuration: ${href}`);
          continue;
        }
        localLinks++;
        try {
          await stat(target);
        } catch {
          failures.push(`${relative(agentDir, file)} has a missing target: ${href}`);
        }
      }
    }
    expect(localLinks).toBeGreaterThan(0);
    expect(failures).toEqual([]);
  });
});

describe("software workflow evidence template", () => {
  test("the evidence template is valid JSON and claims no observations", async () => {
    const evidence = JSON.parse(
      await readFile(join(workflowDir, "templates", "evidence.json"), "utf8"),
    );
    expect(evidence.schemaVersion).toBe(1);
    expect(evidence.status).toBe("not-run");
    for (const key of [
      "taskId",
      "scenarioId",
      "repository",
      "baseRevision",
      "integrationBaseRevision",
      "candidateRevision",
      "buildIdentity",
    ]) {
      expect(evidence[key]).toBeNull();
    }
    expect(evidence.checks).toEqual([]);
    expect(evidence.artifacts).toEqual([]);
    expect(evidence.limitations).toEqual([]);
  });
});
