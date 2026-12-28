#!/usr/bin/env node
// Copies the frontend out of the installed T3 Code app into ../dist and adds every custom UI script.
// Run it once, and again after T3 Code updates. Nothing keeps running.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const APP = process.env.T3_APP ?? "/Applications/T3 Code (Nightly).app";
const ASAR = path.join(APP, "Contents/Resources/app.asar");
const CLIENT = "apps/server/dist/client";
const DIST = path.join(here, "../dist");
// Loaded by the page, in order. The other .js files here are copied for these to import.
const SCRIPTS = ["context-panel.js"];

const version = execFileSync(
  "/usr/bin/plutil",
  ["-extract", "CFBundleShortVersionString", "raw", path.join(APP, "Contents/Info.plist")],
  { encoding: "utf8" },
).trim();
const kept = new Set(["index.html"]);
const write = (rel, data) => {
  const target = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, data);
  kept.add(rel);
};

const fd = fs.openSync(ASAR, "r");
const head = Buffer.alloc(16);
fs.readSync(fd, head, 0, 16, 0);
const header = Buffer.alloc(head.readUInt32LE(12));
fs.readSync(fd, header, 0, header.length, 16);
const base = 8 + head.readUInt32LE(4);
let root = JSON.parse(header.toString("utf8"));
for (const part of CLIENT.split("/")) root = root.files?.[part];
if (!root?.files?.["index.html"]) throw new Error(`No ${CLIENT}/index.html in ${ASAR}`);

const read = (entry, rel) => {
  if (entry.unpacked) return fs.readFileSync(path.join(`${ASAR}.unpacked`, CLIENT, rel));
  const data = Buffer.alloc(entry.size);
  fs.readSync(fd, data, 0, entry.size, base + Number(entry.offset));
  return data;
};
const copy = (dir, prefix) => {
  for (const [name, entry] of Object.entries(dir.files)) {
    const rel = prefix + name;
    if (entry.files) copy(entry, `${rel}/`);
    else if (!entry.link && rel !== "index.html" && !rel.endsWith(".map")) write(rel, read(entry, rel));
  }
};
copy(root, "");
const sources = fs.readdirSync(here).filter((name) => name.endsWith(".js"));
for (const name of sources) write(`t3-overlay/${name}`, fs.readFileSync(path.join(here, name)));

const html = read(root.files["index.html"], "index.html").toString("utf8");
if (!html.includes("<head>")) throw new Error("The bundled index.html has no <head>");
// First and blocking: the panel must see the app open its connection.
const tags = SCRIPTS.map(
  (name) => `<script src="/t3-overlay/${name}" data-built-for="${version}"></script>`,
).join("");
// T3 reloads its window when index.html changes, so it goes last and lands whole.
const pending = path.join(here, "../.index.tmp");
fs.writeFileSync(pending, html.replace("<head>", `<head>${tags}`));
fs.renameSync(pending, path.join(DIST, "index.html"));

for (const file of fs.readdirSync(DIST, { recursive: true, withFileTypes: true })) {
  const full = path.join(file.parentPath, file.name);
  if (!file.isDirectory() && !kept.has(path.relative(DIST, full))) fs.rmSync(full);
}
console.log(`Built for T3 Code ${version}: ${DIST}`);
