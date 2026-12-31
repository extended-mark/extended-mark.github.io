import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { raised, unlocked } from "../newest.mjs";

test("a newer release raises every package of Extended Mark's, and nothing else", () => {
  for (const file of ["../package.json", "../mui/package.json"]) {
    const text = readFileSync(new URL(file, import.meta.url), "utf8");
    const all = (t) => Object.entries(Object.assign({}, ...["dependencies", "devDependencies", "peerDependencies"].map((k) => JSON.parse(t)[k])));
    const ours = ([name, v]) => /^(@extended-mark\/|extended-mark$)/.test(name) && v !== "*";
    const next = raised(text, "9.8.7");
    assert.ok(all(next).filter(ours).length >= 3);
    assert.ok(all(next).filter(ours).every(([, v]) => v === "9.8.7"));
    assert.deepEqual(all(next).filter((d) => !ours(d)), all(text).filter((d) => !ours(d)));
    // all at one release, as they are published
    assert.equal(new Set(all(text).filter(ours).map(([, v]) => v)).size, 1);
    assert.equal(raised(text, all(text).find(ours)[1]), text);
  }
});

const lock = readFileSync(new URL("../package-lock.json", import.meta.url), "utf8");
const ours = (at) => /node_modules\/(@extended-mark\/|extended-mark$)/.test(at);

test("the lock forgets Extended Mark's packages, and keeps every other as it is", () => {
  const [was, now] = [JSON.parse(lock).packages, JSON.parse(unlocked(lock)).packages];
  assert.deepEqual(Object.keys(now).filter(ours), ["node_modules/@extended-mark/mui"], "the site's own, which is a folder here");
  for (const [at, p] of Object.entries(was)) if (!ours(at) || p.link) assert.deepEqual(now[at], p, at);
});

test("npm takes another release of all of them together, the rest at the version it was locked at", (t) => {
  // 0.4.1 and 0.4.2 are both on npm: the site is put at one and raised to the other, as a new release does
  const dir = mkdtempSync(join(tmpdir(), "newest-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const npm = () => {
    const r = spawnSync("npm", ["install", "--package-lock-only", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
  };
  const text = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  delete text.workspaces;
  delete text.dependencies["@extended-mark/mui"];
  const first = JSON.parse(lock);
  delete first.packages["node_modules/@extended-mark/mui"];
  writeFileSync(join(dir, "package-lock.json"), `${JSON.stringify(first)}\n`);
  const versions = () => Object.entries(JSON.parse(readFileSync(join(dir, "package-lock.json"), "utf8")).packages).filter(([at]) => at);
  const locked = new Map(Object.entries(first.packages).map(([at, p]) => [at, p.version]));
  for (const version of ["0.4.1", "0.4.2"]) {
    writeFileSync(join(dir, "package.json"), raised(JSON.stringify(text), version));
    writeFileSync(join(dir, "package-lock.json"), unlocked(readFileSync(join(dir, "package-lock.json"), "utf8")));
    npm();
    const got = versions();
    assert.ok(got.filter(([at]) => ours(at)).length >= 10);
    for (const [at, p] of got) assert.equal(p.version, ours(at) ? version : locked.get(at), at);
  }
});
