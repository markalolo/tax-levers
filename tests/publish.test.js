// What Cloudflare would publish: exactly the files the pages load, and nothing else.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { posix } from "node:path";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const lines = (path) => read(path).split(/\r?\n/).filter((line) => line && !line.startsWith("#"));

// Starts at the pages and follows every link, script, import, and data file.
function loadedByPages() {
  const found = new Set(), waiting = ["site/index.html", "site/how-it-works.html", "site/spending.html", "site/social-security.html", "site/research/index.html"];
  while (waiting.length) {
    const path = waiting.pop();
    if (found.has(path)) continue;
    found.add(path);
    const text = read(path), near = (name) => waiting.push(posix.join(posix.dirname(path), name));
    if (path.endsWith(".html")) for (const m of text.matchAll(/(?:href|src)="([^"#:]+)(?:#[^"]*)?"/g)) near(m[1]);
    // The link-preview picture is named by its full public address, which has no "site/" in it.
    if (path.endsWith(".html")) for (const m of text.matchAll(/og:image" content="https:\/\/thefederalgap\.org\/([^"]+)"/g)) waiting.push(`site/${m[1]}`);
    if (path.endsWith(".js")) {
      for (const m of text.matchAll(/(?:from\s+|import\s*\(?\s*)"(\.[^"]+)"/g)) near(m[1]);
      for (const m of text.matchAll(/"([\w.-]+\.json)"/g)) waiting.push(`data/${m[1]}`);
      for (const m of text.matchAll(/href="([\w-]+\.html)/g)) near(m[1]);
    }
    if (path.endsWith(".css")) assert.doesNotMatch(text, /url\(|@import/, "this test does not follow files loaded by CSS");
  }
  return [...found].sort();
}
const listed = () => lines(".assetsignore").filter((line) => /^!.*[^/]$/.test(line)).map((line) => line.slice(2)).sort();

test("the publish list has a shape that can only allow, never leak", () => {
  // Everything is blocked first. A folder is opened, then blocked again, and then single files are named.
  const [first, ...rest] = lines(".assetsignore");
  assert.equal(first, "/*");
  let folder = null, blockedAgain = true;
  for (const line of rest) {
    if (/^!\/(?:[\w-]+|site\/research)\/$/.test(line)) {
      assert.ok(blockedAgain, `${folder} was opened and not blocked again`);
      folder = line.slice(1);
      blockedAgain = false;
    } else if (line === `${folder}*`) blockedAgain = true;
    else {
      assert.ok(blockedAgain && line.startsWith(`!${folder}`), line);
      assert.match(line, /^!\/(?:[\w-]+|site\/research)\/[\w.-]+\.(html|css|js|json|svg|png)$/);
    }
  }
  assert.ok(blockedAgain);
});

test("every file the pages load is published, and nothing else is", () => {
  const files = loadedByPages();
  for (const path of files) assert.ok(existsSync(new URL(path, root)), `${path} is missing`);
  assert.ok(files.length > 25);
  assert.deepEqual(listed(), files);
});

// The address a visitor sees for a file. Files outside site/ keep their own.
const address = (path) => `/${path.replace(/^site\//, "").replace(/(index)?\.html$/, "")}`;

test("every page and file in site/ has a short address, and older links lead to it", () => {
  const rules = lines("_redirects"), files = listed().filter((path) => path.startsWith("site/")), pages = files.filter((path) => path.endsWith(".html"));
  assert.deepEqual([...rules].sort(), [
    ...files.map((path) => `${address(path)} /${path.replace(/(index)?\.html$/, "")} 200`),
    ...pages.map((path) => `/${path.slice(5)} ${address(path)} 302`),
    ...pages.map(address).filter((to) => !to.endsWith("/")).map((to) => `${to}/ ${to} 302`),
    "/index / 302", "/research/index /research/ 302", "/research /research/ 302", "/site/* /:splat 302",
  ].sort());
  // Cloudflare says rules with a "*" come last.
  assert.equal(rules.at(-1), "/site/* /:splat 302");
  // Everything a page asks for, from its short address, is a published file.
  const served = new Set(listed().map((path) => (path.startsWith("site/") ? `/${path.slice(5)}` : `/${path}`)));
  for (const path of files) {
    const text = read(path), here = `https://thefederalgap.org${address(path)}`;
    const asked = path.endsWith(".html") ? [...text.matchAll(/(?:href|src)="([^"#:]+)(?:#[^"]*)?"/g)] : path.endsWith(".js") ? [...text.matchAll(/(?:from\s+|import\s*\(?\s*)"(\.[^"]+)"/g)] : [];
    for (const [, name] of asked) assert.ok(served.has(new URL(name, here).pathname), `${path} asks for ${name}`);
  }
});

test("every page has a tab icon and words for a link preview, and nothing from another site", () => {
  const pages = listed().filter((path) => path.endsWith(".html"));
  assert.equal(pages.length, 19);
  const picture = "https://thefederalgap.org/preview.png", png = readFileSync(new URL("site/preview.png", root));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  for (const path of pages) {
    const head = /<head>.*?<\/head>/s.exec(read(path))[0], of = (pattern) => pattern.exec(head)?.[1];
    const title = of(/<title>(.*?)<\/title>/), words = of(/<meta name="description" content="(.*?)">/);
    assert.ok(title && words, path);
    assert.deepEqual([of(/og:title" content="(.*?)">/), of(/og:description" content="(.*?)">/)], [title, words], path);
    assert.equal(of(/<link rel="icon" href="(.*?)"/), path.includes("/research/") ? "../icon.svg" : "icon.svg", path);
    // The page's own address, as Cloudflare serves it: no "site/", no ".html", and a folder for index pages.
    const own = `https://thefederalgap.org${address(path)}`;
    assert.deepEqual([of(/og:url" content="(.*?)">/), of(/<link rel="canonical" href="(.*?)">/)], [own, own], path);
    // The same picture on every page, with its size and words that describe it.
    assert.deepEqual([of(/og:image" content="(.*?)">/), of(/og:image:width" content="(.*?)">/), of(/og:image:height" content="(.*?)">/), of(/og:image:alt" content="(.*?)">/), of(/twitter:card" content="(.*?)">/)],
      [picture, "1200", "630", "Two bars: for every $1,000 the federal government spent in 2026, it collected $731 and borrowed $269.", "summary_large_image"], path);
    assert.doesNotMatch(head.replaceAll(`"${own}"`, "").replace(`"${picture}"`, ""), /https?:/, path);
  }
  assert.doesNotMatch(read("site/icon.svg").replace("http://www.w3.org/2000/svg", ""), /https?:|<script|href/);
});

test("private files are not on the list", () => {
  const list = listed();
  for (const path of list) {
    assert.match(path, /^(site|engine|data)\//);
    assert.doesNotMatch(path, /raw|\.py$|\/(cap|corporate|budget)\.js$/);
    assert.doesNotMatch(read(path), /\bMark\b|PLAN\.md|CLAUDE\.md|@[\w-]+\.(org|com)/, `${path} mentions something private`);
  }
  for (const name of readdirSync(root)) assert.ok(!list.includes(name), name);
  // The licenses are for people who copy the project. They are in the repo and not on the site.
  for (const name of ["LICENSE", "LICENSE-CONTENT"]) assert.ok(existsSync(new URL(name, root)) && !list.some((path) => path.endsWith(name)), name);
});

test("the privacy words say that visits are counted, and no page adds tracking of its own", () => {
  const how = read("site/how-it-works.html"), part = how.slice(how.indexOf('id="privacy"'));
  for (const words of ["We count visits.", "Cloudflare Web Analytics", "does not include the tax and spending changes you pick", "does not use cookies"]) assert.ok(part.includes(words), words);
  // Cloudflare adds its script by itself. Our own files load no script from another site.
  for (const path of listed().filter((p) => p.endsWith(".html"))) assert.doesNotMatch(read(path), /<script[^>]+src="(https?:)?\/\//, path);
});

test("Cloudflare settings", () => {
  const settings = JSON.parse(read("wrangler.jsonc").replace(/^\s*\/\/.*$/gm, ""));
  assert.equal(settings.name, "tax-levers");
  assert.deepEqual(settings.assets, { directory: "." });
  assert.equal(settings.main, undefined); // no server code
  assert.equal(settings.preview_urls, false);
  assert.equal(settings.workers_dev, true);
  // The dev site is a separate Worker, with no address of its own making. It publishes the same files as the live site.
  assert.deepEqual(settings.env, { dev: { name: "tax-levers-dev", workers_dev: false, preview_urls: false } });
});
