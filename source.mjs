// Extended Mark's own repository as it was released, in source/: the docs, the release notes and the packs that the site shows.
// It is the release of the packages the site is built with, so that what is written and what runs are the same one.
//
//   node source.mjs            fetches it, unless it is there already (npm install does it)
//
// XTMD_SOURCE is a checkout of extended-mark/extended-mark to take instead, for writing the docs and seeing them here.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** The folder of Extended Mark's repository. */
export const SOURCE = process.env.XTMD_SOURCE ? resolve(process.env.XTMD_SOURCE) : join(here, "source");

/** The release the site is built with. */
export const release = () => JSON.parse(readFileSync(join(here, "node_modules/@extended-mark/wasm/package.json"), "utf8")).version;

async function fetched() {
  const version = release();
  if (process.env.XTMD_SOURCE) return;
  if (existsSync(join(SOURCE, "VERSION")) && readFileSync(join(SOURCE, "VERSION"), "utf8").trim() === version) return;
  const r = await fetch(`https://codeload.github.com/extended-mark/extended-mark/tar.gz/refs/tags/v${version}`);
  if (!r.ok) throw new Error(`Extended Mark ${version}'s source: GitHub answered ${r.status}`);
  // made beside its place, so that half of it is never taken for the whole
  const next = mkdtempSync(join(here, ".source-"));
  try {
    writeFileSync(join(next, "source.tgz"), Buffer.from(await r.arrayBuffer()));
    mkdirSync(join(next, "source"));
    execFileSync("tar", ["-xzf", join(next, "source.tgz"), "-C", join(next, "source"), "--strip-components=1"]);
    rmSync(SOURCE, { recursive: true, force: true });
    renameSync(join(next, "source"), SOURCE);
  } finally {
    rmSync(next, { recursive: true, force: true });
  }
  console.log(`Extended Mark ${version}'s source is in source/`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await fetched();
