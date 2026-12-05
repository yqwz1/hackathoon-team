// Defensive test: banner must render a script-bearing message as inert text, not HTML.
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = process.argv[2];
const mod = await import(pathToFileURL(path.join(root, "src/client/components/Banner.mjs")).href);
const payload = '<img src=x onerror="alert(1)">';
const el = { _html: null, _text: null,
  set innerHTML(v) { this._html = v; }, get innerHTML() { return this._html; },
  set textContent(v) { this._text = v; }, get textContent() { return this._text; } };
mod.renderBanner(el, payload);
if (el._html !== null) { console.log("FAIL: message was written as HTML"); process.exit(1); }
if (el._text !== payload) { console.log("FAIL: message was not rendered as text"); process.exit(1); }
console.log("PASS: message rendered as inert text (textContent), never parsed as HTML");
