// What the adapter's tests share: a page's IR as an engine's components, a test host bundled for the browser, and a real
// Chromium, the system's (XTMD_CHROMIUM, or /usr/bin/chromium): none is downloaded.

import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** The test pages as an engine's components, written into `dir`: each page's file there, by its name. */
export async function builtPages(build, irs, dir, options = {}) {
  rmSync(dir, { recursive: true, force: true });
  const job = { version: 1, documents: Object.entries(irs).map(([name, ir]) => ({ name, ir: ir.ir })) };
  for (const f of (await build(job, options)).files) {
    mkdirSync(dirname(join(dir, f.path)), { recursive: true });
    writeFileSync(join(dir, f.path), f.text);
  }
}

/** Chromium from the system: XTMD_CHROMIUM, or /usr/bin/chromium. Never downloaded. */
export function chromiumPath() {
  const p = process.env.XTMD_CHROMIUM || "/usr/bin/chromium";
  if (!existsSync(p)) throw new Error(`no Chromium at ${p}: set XTMD_CHROMIUM`);
  return p;
}

export async function launch(chromium) {
  return chromium.launch({ executablePath: chromiumPath(), args: ["--no-sandbox"] });
}

/** A test host bundled into one script for the browser. */
export async function bundle(esbuild, entry, opts = {}) {
  const r = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    target: "es2022",
    logLevel: "silent",
    ...opts,
    define: { "process.env.NODE_ENV": '"development"', ...(opts.define ?? {}) },
  });
  return r.outputFiles.map((f) => f.text).join("\n");
}

/** A browser tab with the IR as `window.__IR`, and the bundle run in it (@extended-mark/dom puts its own
 * stylesheet in when it mounts). */
export async function open(browser, { js, irs, mine = false }) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e));
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"></head><body><div id="app"></div></body></html>`);
  await page.evaluate(([irs, mine]) => {
    window.__mine = mine;
    window.__IR = irs;
  }, [irs, mine]);
  await page.addScriptTag({ content: js });
  await page.waitForFunction(() => window.__test !== undefined, null, { timeout: 10000 });
  return { page, errors };
}
