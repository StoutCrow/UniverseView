// Draws the roadmap from its one data file: node dev/roadmap.mjs (or npm run roadmap)
// Reads docs/data/roadmap.json and writes docs/media/roadmap.svg and the
// Next, Then and Later sections of ROADMAP.md (between the roadmap:start and roadmap:end markers).
// docs/timeline.html reads the same file for the planned part of its chart.
import fs from "node:fs";

const data = JSON.parse(fs.readFileSync("docs/data/roadmap.json", "utf8"));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cols = [{ k: "built", name: "Built", sub: "what you can use today", items: data.built.map((label) => ({ label })) }, ...data.stages];
const rows = Math.max(...cols.map((c) => c.items.length));
const colH = 104 + 38 * (rows - 1) + 40, H = 112 + colH + 38;

const col = (c, i, all) => { const w = i === all.length - 1 ? 1160 - (40 + 282 * i) : 262; return `  <g transform="translate(${40 + 282 * i},112)">
    <rect class="col" width="${w}" height="${colH}" rx="12"/>
    <rect class="bar-${c.k}" width="${w}" height="8" rx="4"/>
    <text class="head" x="20" y="44">${esc(c.name)}</text>
    <text class="sub" x="20" y="66">${esc(c.sub)}</text>
    <g class="item">
${c.items.map((it, j) => `      <circle class="dot-${c.k}" cx="26" cy="${104 + 38 * j}" r="5"/><text x="42" y="${109 + 38 * j}">${esc(it.label)}</text>`).join("\n")}
    </g>
  </g>`; };

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${H}" role="img" aria-labelledby="t d">
  <title id="t">UniverseView roadmap</title>
  <desc id="d">Four columns: Built, Next, Then, Later. Each lists the kinds of things UniverseView does or will do, with no versions or dates.</desc>
  <style>
    .bg { fill: #f6f3ee; }
    .col { fill: #ffffff; stroke: #d9d2c6; stroke-width: 1.5; }
    .head { font: 700 20px 'Segoe UI', system-ui, -apple-system, sans-serif; fill: #2b2620; }
    .sub { font: 400 14px 'Segoe UI', system-ui, -apple-system, sans-serif; fill: #6b6256; }
    .item { font: 400 16px 'Segoe UI', system-ui, -apple-system, sans-serif; fill: #2b2620; }
    .title { font: 700 30px 'Segoe UI', system-ui, -apple-system, sans-serif; fill: #2b2620; }
    .tag { font: 400 15px 'Segoe UI', system-ui, -apple-system, sans-serif; fill: #6b6256; }
    .dot-built { fill: #3f7d5a; }
    .dot-next { fill: #8a5cf5; }
    .dot-then { fill: #c48a2c; }
    .dot-later { fill: #9a9288; }
    .bar-built { fill: #3f7d5a; }
    .bar-next { fill: #8a5cf5; }
    .bar-then { fill: #c48a2c; }
    .bar-later { fill: #9a9288; }
  </style>
  <rect class="bg" width="1200" height="${H}" rx="16"/>
  <text class="title" x="40" y="58">Where UniverseView is going</text>
  <text class="tag" x="40" y="86">Ideas, not promises: no versions, no dates. The order follows what the work before it makes possible.</text>

${cols.map(col).join("\n\n")}
</svg>
`;
fs.writeFileSync("docs/media/roadmap.svg", svg);

const md = fs.readFileSync("ROADMAP.md", "utf8");
const block = `<!-- roadmap:start: written by dev/roadmap.mjs from docs/data/roadmap.json; edit that file, not this section -->\n\n${data.stages.map((s) => `## ${s.name}: ${s.sub.split(",")[0]}\n\n${s.text}`).join("\n\n")}\n\n<!-- roadmap:end -->`;
const re = /<!-- roadmap:start[\s\S]*?<!-- roadmap:end -->/;
if (!re.test(md)) throw new Error("ROADMAP.md has no roadmap:start and roadmap:end markers");
fs.writeFileSync("ROADMAP.md", md.replace(re, block));
console.log(`Wrote docs/media/roadmap.svg (${cols.map((c) => c.items.length).join(", ")} items) and ROADMAP.md`);
