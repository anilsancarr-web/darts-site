// Builds the checkout pages from one template.
//   node tools/build.mjs [path/to/oche/src/features/game/checkouts.ts]
// The routes come from the app's own table, so the site and the app never disagree.
// Writes: assets/checkout-core.js, <locale path>/index.html, sitemap.xml.

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { locales, APP_URL, SITE } from './strings.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2] || path.join(os.homedir(), 'Desktop/apps/oche/src/features/game/checkouts.ts');

function writeFile(rel, text) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', text);
  fs.renameSync(file + '.tmp', file);
}

// ---- the table, read from the app ----
const table = {};
for (const line of fs.readFileSync(src, 'utf8').split('\n')) {
  const m = line.match(/^\s*(\d+): (\[\[.*\]\]),\s*$/);
  if (m) table[m[1]] = JSON.parse(m[2].replace(/'/g, '"'));
}
const count = Object.keys(table).length;
if (count !== 162) throw new Error(`expected 162 checkout scores (2..170 minus 7 bogeys), read ${count}`);

const core = fs.readFileSync(path.join(root, 'tools/checkout-core.template.js'), 'utf8')
  .replace('/*TABLE*/{}', JSON.stringify(table));
writeFile('assets/checkout-core.js', core);

// ---- the board ----
const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const R = { bi: 6.35, bo: 15.9, ti: 99, to: 107, di: 162, do: 170, num: 188 };
// Badges (throw order) sit outside the numbers at r = 216, so they never cover a target.
const f = (x) => Math.round(x * 100) / 100;
function pt(r, deg) {
  const a = (deg * Math.PI) / 180;
  return `${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`;
}
function sector(r1, r2, a0, a1) {
  return `M${pt(r1, a0)} L${pt(r2, a0)} A${r2} ${r2} 0 0 1 ${pt(r2, a1)} L${pt(r1, a1)} A${r1} ${r1} 0 0 0 ${pt(r1, a0)}Z`;
}
function board() {
  const parts = [];
  ORDER.forEach((n, i) => {
    const mid = -90 + i * 18;
    const a0 = mid - 9;
    const a1 = mid + 9;
    const odd = i % 2;
    parts.push(
      `<path id="b-s${n}-i" class="seg ${odd ? 'b' : 'a'}" d="${sector(R.bo, R.ti, a0, a1)}"/>`,
      `<path id="b-t${n}" class="seg ${odd ? 'a' : 'b'} ring" d="${sector(R.ti, R.to, a0, a1)}"/>`,
      `<path id="b-s${n}-o" class="seg ${odd ? 'b' : 'a'}" d="${sector(R.to, R.di, a0, a1)}"/>`,
      `<path id="b-d${n}" class="seg ${odd ? 'a' : 'b'} ring" d="${sector(R.di, R.do, a0, a1)}"/>`,
    );
    const [x, y] = pt(R.num, mid).split(' ');
    parts.push(`<text id="b-n${n}" class="num" x="${x}" y="${y}">${n}</text>`);
  });
  parts.push(`<circle id="b-25" class="seg a ring" r="${R.bo}"/>`, `<circle id="b-50" class="seg b ring" r="${R.bi}"/>`);
  return `<svg class="board" viewBox="-236 -236 472 472" role="img" aria-labelledby="board-label"><title id="board-label"></title>${parts.join('')}<g id="badges"></g></svg>`;
}

// ---- pages ----
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BOGEYS = [169, 168, 166, 165, 163, 162, 159];

function chartRows(L) {
  const rows = [];
  for (let n = 170; n >= 2; n--) {
    const r = table[n];
    if (r) rows.push(`<li><b>${n}</b><span>${r[0].join(' ')}</span></li>`);
    else if (BOGEYS.includes(n)) rows.push(`<li class="bogey"><b>${n}</b><span>${esc(L.bogeyRow)}</span></li>`);
  }
  return rows.join('');
}

function page(L) {
  const url = `${SITE}/${L.path}`;
  const depth = L.path.split('/').filter(Boolean).length;
  const up = '../'.repeat(depth);
  const alternates = locales
    .map((o) => `<link rel="alternate" hreflang="${o.lang}" href="${SITE}/${o.path}">`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${SITE}/${locales[0].path}">`)
    .join('\n');
  const langLinks = locales
    .map((o) =>
      o.lang === L.lang
        ? `<a href="${up}${o.path}" lang="${o.lang}" aria-current="page" title="${esc(o.langName)}">${o.label}</a>`
        : `<a href="${up}${o.path}" lang="${o.lang}" hreflang="${o.lang}" title="${esc(o.langName)}">${o.label}</a>`,
    )
    .join('');
  const strings = {
    checkout: L.checkout, otherWays: L.otherWays, empty: L.empty, one: L.one, over: L.over,
    bogey: L.bogey, noFinish: L.noFinish, leave: L.leave, dart: L.dart, boardLabel: L.boardLabel,
  };
  const darts = [3, 2, 1]
    .map((d) => `<label><input type="radio" name="darts" value="${d}"${d === 3 ? ' checked' : ''}><span>${d}</span></label>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="${L.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(L.title)}</title>
<meta name="description" content="${esc(L.description)}">
<link rel="canonical" href="${url}">
${alternates}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(L.title)}">
<meta property="og:description" content="${esc(L.description)}">
<meta property="og:url" content="${url}">
<meta name="color-scheme" content="dark light">
<meta name="theme-color" content="#0B0E10" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#EFF1F0" media="(prefers-color-scheme: light)">
<link rel="stylesheet" href="${up}assets/checkout.css">
</head>
<body>
<header class="top">
  <a class="mark" href="${up}">Darts</a>
  <nav class="langs" aria-label="Language">${langLinks}</nav>
</header>
<main>
<section class="tool" aria-labelledby="h1">
  <div class="intro">
    <h1 id="h1">${esc(L.h1)}</h1>
    <p class="lead">${esc(L.lead)}</p>
  </div>
  <div class="panel">
    <div class="inputs">
      <label class="score"><span>${esc(L.scoreLabel)}</span>
        <input id="score" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" value="121" aria-describedby="status">
      </label>
      <fieldset class="darts"><legend>${esc(L.dartsLabel)}</legend>${darts}</fieldset>
    </div>
    <div class="answer" aria-live="polite">
      <p class="kicker" id="kicker">${esc(L.checkout)}</p>
      <ol class="route" id="route"></ol>
      <p class="status" id="status"></p>
    </div>
  </div>
  <figure class="board-wrap">${board()}</figure>
  <div class="alts" id="alts-wrap" hidden><p class="kicker">${esc(L.otherWays)}</p><ul id="alts"></ul></div>
</section>

<section class="chart" aria-labelledby="chart-h">
  <div class="chart-head">
    <h2 id="chart-h">${esc(L.chartTitle)}</h2>
    <p class="note">${esc(L.chartNote)}</p>
    <p class="print-row"><button type="button" id="print">${esc(L.print)}</button> <span class="note">${esc(L.printNote)}</span></p>
  </div>
  <ol class="rows">${chartRows(L)}</ol>
  <p class="print-foot">${esc(url)}</p>
</section>

<section class="notes" aria-labelledby="notes-h">
  <h2 id="notes-h">${esc(L.notesTitle)}</h2>
  ${L.notes.map((n) => `<p>${n}</p>`).join('\n  ')}
</section>

<section class="app" aria-labelledby="app-h">
  <h2 id="app-h">${esc(L.appTitle)}</h2>
  <p>${esc(L.appText)}</p>
  <a class="button" href="${APP_URL}">${esc(L.appButton)}</a>
</section>
</main>
<footer class="foot">
  <a href="${up}">${esc(L.support)}</a>
  <a href="${up}privacy/">${esc(L.privacy)}</a>
</footer>
<script>window.CHECKOUT_STRINGS = ${JSON.stringify(strings)};</script>
<script src="${up}assets/checkout-core.js"></script>
<script src="${up}assets/checkout-ui.js"></script>
</body>
</html>
`;
}

for (const L of locales) writeFile(path.join(L.path, 'index.html'), page(L));

const today = new Date().toISOString().slice(0, 10);
writeFile(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[`${SITE}/`, ...locales.map((o) => `${SITE}/${o.path}`)].map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`,
);

console.log(`built ${locales.length} pages from ${count} checkout scores`);
