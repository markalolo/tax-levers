// A small stand-in for the browser, so tests can run the real page scripts. It checks behavior only, not how the pages look.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const site = new URL("../site/", import.meta.url), plainText = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
export class Item {
  constructor(id = "", more = {}) { Object.assign(this, { id, dataset: {}, attributes: {}, listeners: {}, hidden: false, value: "", style: { setProperty() {} }, html: "", ...more }); }
  get innerHTML() { return this.html; }
  set innerHTML(html) {
    this.html = html;
    for (const [, id] of html.matchAll(/ id="([\w-]+)"/g)) Item.made?.add(id);
    this.inputs = [...html.matchAll(/<input type="(radio|checkbox)" name="(\w+)" value="([^"]*)"/g)].map(([, type, name, value]) => new Item("", { type, name, value }));
    this.children = [...html.matchAll(this.id === "rows" ? /<li\b/g : /<button\b/g)].map(() => new Item());
  }
  get textContent() { return plainText(this.html); }
  set textContent(text) { this.html = String(text); }
  get children() { return this.kids ?? []; }
  set children(kids) { this.kids = kids; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  removeAttribute(name) { delete this.attributes[name]; }
  addEventListener(kind, run) { this.listeners[kind] = run; }
  querySelectorAll(q) { return (q === "button" ? this.children : this.inputs) ?? []; }
  querySelector() { return this.part ??= new Item(); }
  focus() { Item.focused = this.id; }
  scrollIntoView() { Item.scrolledTo = this.id; }
}

let visits = 0;
// The pages wait 700 ms before they speak a result. Tests call speak() instead of waiting.
const wait = globalThis.setTimeout;
let speech;
globalThis.setTimeout = (run, ms, ...rest) => (ms === 700 ? ((speech = run), 0) : wait(run, ms, ...rest));
// Opens a page at a link. Returns ways to look at it and use it.
export async function open(page, hash = "") {
  const script = { "index.html": "app.js", "spending.html": "spending.js", "social-security.html": "social-security.js", "how-it-works.html": "how.js" }[page];
  const html = readFileSync(new URL(page, site), "utf8"), items = new Map(), heard = {}, errors = [];
  const ids = new Set([...html.matchAll(/ id="([\w-]+)"/g)].map((m) => m[1]));
  Item.made = ids; // parts the scripts add count too
  const get = (id) => {
    // Parts the scripts make themselves, such as rate-0, are not in the file.
    if (!ids.has(id) && !/^(rate|exact|start|was|couple|error)-\d+$/.test(id)) return null;
    return items.get(id) ?? items.set(id, new Item(id)).get(id);
  };
  const links = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => new Item("", { attributes: { href: m[1] } }));
  const place = { hash, get href() { return `https://example.test/site/${page}${this.hash}`; } };
  Item.scrolledTo = null;
  Object.assign(globalThis, {
    document: { getElementById: get, querySelectorAll: (q) => (q === "a[href]" ? links : []), querySelector: () => new Item() },
    location: place, history: { replaceState: (a, b, url) => { place.hash = url.includes("#") ? url.slice(url.indexOf("#")) : ""; } },
    addEventListener: (kind, run) => { heard[kind] = run; },
    fetch: async (url) => { const path = fileURLToPath(new URL(url.pathname, "file://")); return { ok: existsSync(path), json: async () => JSON.parse(readFileSync(path, "utf8")) }; },
  });
  const log = console.error;
  console.error = (e) => errors.push(e);
  try { await import(`${new URL(script, site)}?visit=${++visits}`); } finally { console.error = log; }
  assert.deepEqual(errors, [], `${page}${hash}`);
  return {
    get, place, speak: () => { speech(); return get("live").textContent; }, text: (id) => get(id).textContent, scrolledTo: Item.scrolledTo,
    goTo: (to) => { place.hash = to; heard.hashchange(); },
    linkTo: (to) => links.find((a) => (a.dataset.to ?? a.getAttribute("href")) === to).getAttribute("href"),
    act: (id, kind, target) => get(id).listeners[kind]({ target, preventDefault() {} }),
  };
}
export const hashOf = (link) => link.slice(link.indexOf("#"));
