// Raises the site to Extended Mark's newest release: the packages in both package.json files, then installed. Nothing is
// written when it is that release already.
//
//   node newest.mjs

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const FILES = ["package.json", "mui/package.json"];

/** The text of a package.json with every package of Extended Mark's at `version`. The site's own (`*`) stay. */
export function raised(text, version) {
  const pkg = JSON.parse(text);
  for (const of of ["dependencies", "devDependencies", "peerDependencies"])
    for (const [name, now] of Object.entries(pkg[of] ?? {})) if (/^(@extended-mark\/|extended-mark$)/.test(name) && now !== "*") pkg[of][name] = version;
  return `${JSON.stringify(pkg, null, 2)}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = await fetch("https://registry.npmjs.org/extended-mark/latest");
  if (!r.ok) throw new Error(`npm answered ${r.status}`);
  const { version } = await r.json();
  const before = FILES.map((f) => readFileSync(join(here, f), "utf8"));
  const after = before.map((t) => raised(t, version));
  if (after.every((t, k) => t === before[k])) console.log(`Extended Mark ${version} is the newest, and the site's`);
  else {
    FILES.forEach((f, k) => writeFileSync(join(here, f), after[k]));
    // npm may still be putting out some of a release's packages: this fails then, and the next hour's run tries again
    const { status } = spawnSync("npm", ["install", "--no-audit", "--no-fund"], { cwd: here, stdio: "inherit" });
    if (status !== 0) process.exit(status ?? 1);
    console.log(`raised to Extended Mark ${version}`);
  }
}
