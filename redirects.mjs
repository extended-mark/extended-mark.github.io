// The site stood at /extended-mark/ first. Each page is still found there: a small page that leads to the new address, with
// what came after the path (an example's name, a heading) kept.
//
//   node redirects.mjs <the site's folder>

import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const OLD = "extended-mark";

/** The page that leads from the old address of `path` to it. */
const page = (path) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Extended Mark</title>
<link rel="canonical" href="https://extended-mark.github.io${path}">
<script>location.replace(${JSON.stringify(path)} + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0; url=${path}"></noscript>
</head>
<body><a href="${path}">This page has moved</a></body>
</html>
`;

export function writeRedirects(site) {
  const pages = readdirSync(site, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith(".html"))
    .map((f) => relative(site, join(f.parentPath ?? f.path, f.name)).split(sep).join("/"))
    .filter((f) => !f.startsWith(`${OLD}/`));
  for (const f of pages) {
    const to = join(site, OLD, f);
    mkdirSync(dirname(to), { recursive: true });
    // as Pages names them: index.html is its folder, and any other page goes without its ending
    writeFileSync(to, page(`/${f.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "")}`));
  }
  return pages.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) {
    console.error("usage: node redirects.mjs <the site's folder>");
    process.exit(2);
  }
  console.log(`${writeRedirects(resolve(process.argv[2]))} pages are still found at /${OLD}/`);
}
