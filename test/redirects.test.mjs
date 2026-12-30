import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { writeRedirects } from "../redirects.mjs";

test("each page is found at its old address, what is no page isn't, and doing it again changes nothing", () => {
  const site = mkdtempSync(join(tmpdir(), "redirects-"));
  try {
    mkdirSync(join(site, "docs"));
    for (const f of ["index.html", "playground.html", "docs/index.html", "docs/start.html", "home.js"]) writeFileSync(join(site, f), "");
    for (let k = 0; k < 2; k++) assert.equal(writeRedirects(site), 4);
    const to = (f) => /location\.replace\("([^"]*)" \+ location\.search \+ location\.hash\)/.exec(readFileSync(join(site, "extended-mark", f), "utf8"))[1];
    assert.deepEqual(["index.html", "playground.html", "docs/index.html", "docs/start.html"].map(to), ["/", "/playground", "/docs/", "/docs/start"]);
    assert.throws(() => to("home.js"), /ENOENT/);
    assert.throws(() => to("extended-mark/index.html"), /ENOENT/);
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});
