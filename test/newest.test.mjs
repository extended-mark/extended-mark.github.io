import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { raised } from "../newest.mjs";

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
