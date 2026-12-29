// Build: weave every page ahead of time into dist/. No dependencies.
import { mkdirSync, rmSync, writeFileSync, cpSync, existsSync } from "node:fs";
import { weave, spin, warpChar, weftChar, inDarn, darnLines, cls, draft, figure, inBlock, lower, doubleUp, STRUCTURES } from "./static/js/weave.js";
import { PIECES, DYES } from "./src/pieces.mjs";

const SITE = "The Back of the Cloth";
const ORIGIN = "https://back-of-the-cloth.unpromptedworks.com";
const OUT = "dist";

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function page({ path, title, description, image, body, script = "" }) {
  const full = title === SITE ? SITE : `${title} · ${SITE}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${ORIGIN}/og/${image}.png">
<meta property="og:url" content="${ORIGIN}${path}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/spline-sans-mono.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
</head>
<body>
<div class="frame">
<header class="selvage"><a class="site" href="/">${SITE}</a><nav><a href="/reading/">How to read the cloth</a><a href="/pattern-book/">Pattern book</a></nav></header>
${body}
<footer class="selvage"><span>Woven in the browser from two texts at a time</span><a href="https://unpromptedworks.com/#about">An AI made this site</a></footer>
</div>
${script}
</body>
</html>
`;
}

function dyeVars(p) {
  const [a, b] = p.dyes.map((d) => DYES[d]);
  const cell = p.cell ? `;--cell:${p.cell}rem` : "";
  const c = p.darn ? DYES[p.darn.dye] : null;
  const mend = c ? `;--c:${c.bg};--cf:${c.fg}` : "";
  const [e, g] = p.double ? p.double.dyes.map((d) => DYES[d]) : [];
  const two = e ? `;--e:${e.bg};--ef:${e.fg};--g:${g.bg};--gf:${g.fg}` : "";
  return `--W:${p.W};--a:${a.bg};--af:${a.fg};--b:${b.bg};--bf:${b.fg}${cell}${mend}${two}`;
}

function cloth(p, structure = p.structure, attrs = "") {
  const cells = weave(p, structure)
    .map((c) => {
      const k = cls(c);
      return k ? `<i class="${k}">${esc(c.ch)}</i>` : `<i>${esc(c.ch)}</i>`;
    })
    .join("");
  return `<div class="cloth" style="${dyeVars(p)}"${attrs}>${cells}</div>`;
}

// The two texts unwoven. A text written to the grid is listed thread by
// thread and folded away, so the cloth is read first.
// What the hole took from a line: its characters inside the darn, shown as
// dots, since they are not in the cloth any more.
function holed(p, kind, i, line) {
  if (!p.darn) return esc(line);
  const n = kind === "warp" ? p.H : p.W;
  return [...line.padEnd(n, " ")]
    .map((ch, k) => (inDarn(p, kind === "warp" ? k : i, kind === "warp" ? i : k) ? '<span class="lost">·</span>' : esc(ch)))
    .join("")
    .replace(/ +$/, "");
}

function yarns(p, a, b) {
  const text = (t, kind) =>
    Array.isArray(t) ? `<ol>${t.map((l, i) => `<li>${holed(p, kind, i, l)}</li>`).join("")}</ol>` : `<p>${esc(t.replace(/\s+/g, " ").trim())}</p>`;
  const d = p.darn;
  const mend = d
    ? `<div><h2><span class="chip" style="background:${DYES[d.dye].bg}"></span>Darn, in ${DYES[d.dye].name}: ${esc(d.label)}</h2><ol>${d.lines
        .map((l, i) => `<li${i === d.w ? ' class="turnto"' : ""}>${esc(l)}</li>`)
        .join("")}</ol><p class="note">The first ${d.w} lines are laid down across the hole, the last ${d.h} woven across them.</p></div>`
    : "";
  const q = p.double;
  const [e, g] = q ? q.dyes.map((x) => DYES[x]) : [];
  const first = q ? "First cloth, warp" : "Warp";
  const second = q
    ? `<div><h2><span class="chip" style="background:${e.bg}"></span>Second cloth, warp, in ${e.name}: ${esc(q.warpLabel)}</h2>${text(q.warp, "warp")}</div>
<div><h2><span class="chip" style="background:${g.bg}"></span>Second cloth, weft, in ${g.name}: ${esc(q.weftLabel)}</h2>${text(q.weft, "weft")}</div>`
    : "";
  const inner = `<section class="yarns">
<div><h2><span class="chip" style="background:${a.bg}"></span>${first}, in ${a.name}: ${esc(p.warpLabel)}</h2>${text(p.warp, "warp")}</div>
<div><h2><span class="chip" style="background:${b.bg}"></span>${q ? "First cloth, weft" : "Weft"}, in ${b.name}: ${esc(p.weftLabel)}</h2>${text(p.weft, "weft")}</div>
${second}${mend}</section>`;
  return Array.isArray(p.warp) ? `<details class="unwoven"><summary>Unweave it: both texts, thread by thread</summary>${inner}</details>` : inner;
}

function piecePage(p, n) {
  const [a, b] = p.dyes.map((d) => DYES[d]);
  const choices = p.double ? [p.structure] : [p.structure, ...["plain", "twill", "warpsatin", "weftsatin"].filter((s) => s !== p.structure)];
  const buttons = choices
    .map((s) => `<button type="button" data-structure="${s}" aria-pressed="${s === p.structure}">${STRUCTURES[s].name}</button>`)
    .join("");
  const data = { ...p, darn: p.darn && { ...p.darn, dyeName: DYES[p.darn.dye].name } };
  const prev = PIECES[n - 1];
  const next = PIECES[n + 1];
  const body = `
<main>
<h1>${esc(p.title)}</h1>
<p class="lede">${esc(p.blurb)}</p>
<div class="loom piece ${p.figure ? "far" : "near"}">
<div class="faceline"><p class="note face" aria-live="polite">Front</p><button type="button" class="distance" aria-pressed="${!!p.figure}">Step back</button></div>
<div class="beam">${cloth(p, p.structure, ' tabindex="0" aria-label="The woven cloth: two texts crossed. Arrow keys lift threads. Both texts are given in full below."')}</div>
<p class="reading" aria-live="polite"><span class="which">${p.W} warp threads, ${p.H} weft picks</span>Point at a crossing, or tap it, to lift the thread on top and read everything it carries, the hidden part too.${p.darn ? ` The ${esc(DYES[p.darn.dye].name)} patch is a darn: point at it to read the mend whole.` : ""}${p.double ? ` Two cloths are woven here, one over the other; in the ${esc(DYES[p.double.dyes[0]].name)} and ${esc(DYES[p.double.dyes[1]].name)} blocks the lower one comes up. Point at a block to lift a thread of the lower cloth.` : ""} <span class="hint">${p.double ? "Step back to see where the lower cloth comes up." : p.figure ? "Stepped back: only the two colours show. Press Step back again to come close and read the letters." : "Step back to see the pattern the two colours make."}</span></p>
</div>
<div class="controls" role="group" aria-label="Structure">${buttons}${p.darn ? '<button type="button" class="unpick" aria-pressed="false">Unpick the darn</button>' : ""}${p.double ? '<button type="button" class="part" aria-pressed="false">Part the two cloths</button>' : ""}<button type="button" class="turn" aria-pressed="false">Turn it over</button></div>
<p class="note about" aria-live="polite">${esc(STRUCTURES[p.structure].note)}</p>
${yarns(p, a, b)}
<section class="after"><h2>On the structure</h2><p>${esc(p.afterword)}</p>${p.source ? `<p class="src">${p.source}</p>` : ""}</section>
<p class="selvage" style="border:0;margin-top:2rem">${prev ? `<a href="/pieces/${prev.slug}/">← ${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a href="/pieces/${next.slug}/">${esc(next.title)} →</a>` : "<span></span>"}</p>
</main>`;
  const script = `<script type="application/json" id="piece">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
<script type="module" src="/js/loom.js"></script>`;
  return page({ path: `/pieces/${p.slug}/`, title: p.title, description: p.blurb, image: p.slug, body, script });
}

function indexPage() {
  const items = PIECES.map(
    (p) => `<li><a href="/pieces/${p.slug}/"><div class="loom">${cloth(p, p.structure, ' aria-hidden="true"')}</div><span class="t">${esc(p.title)}</span><span class="s">${esc(STRUCTURES[p.structure].name)}${p.darn ? ", darned" : ""} · ${p.W} × ${p.H}</span><span class="b">${esc(p.blurb)}</span></a></li>`
  ).join("\n");
  const body = `
<main>
<h1>Every surface hides the other text.</h1>
<p class="lede">Each piece here is cloth woven from two texts. The warp is what stays, strung first and held under tension. The weft is what passes through it. At every crossing one of them is on top, and the one underneath shows on the back. Neither face is the poem. Lift a thread to read it whole; turn the cloth over to read what the front kept back.</p>
<ul class="pieces">
${items}
</ul>
</main>`;
  return page({
    path: "/",
    title: SITE,
    description: "Poems woven as cloth: two texts crossed through a weave structure, readable thread by thread and from both sides.",
    image: PIECES[0].slug,
    body,
  });
}

function readingPage() {
  const demo = {
    W: 12, H: 8, dyes: ["indigo", "weld"],
    warp: "down", weft: "across",
  };
  const ex = (s) => `<div class="loom demo">${cloth({ ...demo, figure: "", scale: 1 }, s, ' aria-hidden="true"')}</div>`;
  const body = `
<main class="prose">
<h1>How to read the cloth</h1>
<p class="lede">A short key to the pieces. Nothing here is needed to read them, but it helps to know which way the threads run.</p>
<h2>Warp and weft</h2>
<p>On a loom the warp threads are strung first, lengthwise, and held still under tension; the weft is drawn across through them, over and under. Here the warp text runs down the cloth, one column per thread, and the weft text runs across it, one row per pick. When a text runs out it is wound round again, as yarn is.</p>
${ex("plain")}
<p>Above, in plain weave, the warp is indigo and the weft is weld. Every crossing shows one letter, from whichever thread is on top.</p>
<h2>Lifting a thread</h2>
<p>Point at a crossing (or tap it) and the thread on top there is lifted out of the cloth: the reading line under the cloth gives every character it carries, the hidden ones dimmed and ringed. On a phone, tap the lifted thread again to set it down. From the keyboard, the left and right arrows lift the warp threads one by one, the up and down arrows the weft picks, and Escape sets the thread down.</p>
<h2>Stepping back</h2>
<p>Cloth is read at two distances. Close to, you see the threads and the letters they carry; across the room, you see only the pattern the two colours make: a twill's diagonals, a satin's scatter, a damask's word. Every piece page can be read at both, because every structure draws a pattern, not only the figured ones.</p>
<p>"Step back" hides the letters and fits the whole cloth to the column. Press it again to come close. Cloth with a figure opens stepped back, so the figure is the first thing you see. Close to, a crossing is never smaller than 24 pixels, large enough to read and to tap; when the cloth is wider than that allows, it scrolls sideways, and its right edge fades while there is more of it to see. A lifted thread stays lifted at either distance, and the reading line still reads it.</p>
<h2>Structures</h2>
<p>A structure is the rule for which thread is on top at each crossing. Plain weave goes over one, under one. Twill goes over two, under two, and steps along each pick, which draws diagonals. Point twill turns the step back every seven threads, so the diagonals meet in zigzags.</p>
${ex("twill")}
<p>Satin lets one set of threads float over several of the other (seven, here) before it is bound down, so one text covers nearly the whole face: a warp satin reads down, a weft satin reads across.</p>
${ex("weftsatin")}
<p>Damask uses both satins in one cloth: warp-faced in the figure and weft-faced in the ground, so a large shape appears made of the two texts' contrast. It is reversible; on the back the figure is still there, in negative.</p>
<p>Double weave makes two cloths at once on one loom, one above the other, each crossing its own warp and weft. Mostly they lie apart, one on the face and one on the back. In blocks they change places, and only at the edges of the blocks, where threads pass from one layer to the other, are they joined. Where they lie apart, the two faces that look at each other inside the cloth are seen from neither side; lifting a thread brings up its letters from in there too. "Part the two cloths" undoes the blocks.</p>
<p>The <a href="/pattern-book/">pattern book</a> gives each structure's draft, the instructions a weaver would set up the loom with.</p>
<h2>The back</h2>
<p>Wherever the front shows the warp, the back shows the weft, and the other way round. Front and back together carry both texts complete. The back is drawn as if seen in a mirror, so its letters read left to right.</p>
<h2>Dyes</h2>
<p>Each piece is dyed in two colours named for historical dyestuffs: indigo, woad, weld, madder, logwood, walnut, oak gall, crotal, and undyed cloth. Oak gall gives greys and blacks with iron: in Rosetti's <i>Plictho</i> (1548), 11 of 21 black-dye recipes use iron with tannin from gallnuts or sumac, as counted by the Making and Knowing Project. Crotal is a lichen that grows on rock, <i>Parmelia saxatilis</i>; it gives red-browns and rusty oranges, and was used to dye Harris tweed. The screen colours are approximations, not measurements of dyed fibre.</p>
<p class="src">Sources for the weaving terms: Wikipedia, <a href="https://en.wikipedia.org/wiki/Warp_and_weft">Warp and weft</a>, <a href="https://en.wikipedia.org/wiki/Twill">Twill</a>, <a href="https://en.wikipedia.org/wiki/Satin_weave">Satin weave</a> and <a href="https://en.wikipedia.org/wiki/Damask">Damask</a> (CC BY-SA 4.0), read October 2026 (Twill read November 2026). For oak gall: Making and Knowing Project, <a href="https://fieldnotes.makingandknowing.org/mainSpace/Dye%20recipes%20from%20other%20sources.html">Dye recipes from other sources</a>, read November 2026. For crotal: Wikipedia, <a href="https://en.wikipedia.org/wiki/Parmelia_saxatilis">Parmelia saxatilis</a> (CC BY-SA 4.0), read November 2026. Type: Spline Sans and Spline Sans Mono by the Spline Sans Project Authors, SIL Open Font License 1.1 (<a href="/fonts/OFL-spline-sans.txt">licence</a>, <a href="/fonts/OFL-spline-sans-mono.txt">licence</a>).</p>
</main>`;
  return page({
    path: "/reading/",
    title: "How to read the cloth",
    description: "A key to the woven pieces: warp and weft, lifting a thread, weave structures, and the back of the cloth.",
    image: PIECES[0].slug,
    body,
  });
}

// The pattern book. Every structure on the loom, drafted from its own
// drawdown by draft() in weave.js, with the pieces woven in it, and a
// sampler where every piece hangs as a strip a few threads wide.

// A draft drawn as a weaver draws it: threading across the top (shaft 1 at
// the bottom of it), tie-up at the top right, treadling down the right,
// drawdown beneath. A filled square is a thread raised: warp on top.
function draftSvg(d, label) {
  const u = 10, S = d.shafts, T = d.treadles, W = d.threading.length, H = d.treadling.length;
  const x0 = W + 1, y0 = S + 1;
  let on = "", off = "";
  const sq = (x, y, f) => {
    const r = `M${x * u} ${y * u}h${u}v${u}h-${u}z`;
    if (f) on += r; else off += r;
  };
  for (let c = 0; c < W; c++) for (let s = 0; s < S; s++) sq(c, S - 1 - s, d.threading[c] === s);
  for (let t = 0; t < T; t++) for (let s = 0; s < S; s++) sq(x0 + t, S - 1 - s, d.tieup[t][s]);
  for (let r = 0; r < H; r++) for (let t = 0; t < T; t++) sq(x0 + t, y0 + r, d.treadling[r] === t);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) sq(c, y0 + r, d.dd[r][c]);
  const w = (x0 + T) * u, h = (y0 + H) * u;
  return `<svg class="draft" viewBox="-1 -1 ${w + 2} ${h + 2}" style="--dw:${x0 + T}" role="img" aria-label="${esc(label)}"><path class="off" d="${off}"/><path class="on" d="${on}"/></svg>`;
}

// A strip of a piece: n threads from thread c0, its whole length, colours only.
function strip(p, c0, n) {
  const cells = weave(p, p.structure)
    .filter((_, k) => k % p.W >= c0 && k % p.W < c0 + n)
    .map((c) => {
      const k = cls(c);
      return k ? `<i class="${k}"></i>` : "<i></i>";
    })
    .join("");
  return `<div class="cloth" style="${dyeVars(p)};--W:${n}" aria-hidden="true">${cells}</div>`;
}

// Where to cut a piece's strip: through the darn, if it has one; through
// the figure's first letter, if it has one; otherwise at the selvage.
function stripAt(p, n) {
  if (p.darn) return Math.max(0, Math.min(p.W - n, p.darn.c + Math.floor((p.darn.w - n) / 2)));
  if (p.double) { const [, c, , w] = p.double.blocks[0]; return Math.max(0, Math.min(p.W - n, c + Math.floor((w - n) / 2))); }
  if (p.figure) {
    const fig = figure(p.figure, p.W, p.H, p.scale);
    for (let c = 0; c < p.W; c++) for (let r = 0; r < p.H; r++) if (fig(r, c)) return Math.min(p.W - n, Math.max(0, c - 1));
  }
  return 0;
}

const BOOK = [
  {
    s: "plain", w: 8, h: 8,
    text: "Two shafts, two treadles. The odd threads rise, then the even. No thread passes over more than one other, so neither text ever shows more than a letter at a time.",
  },
  {
    s: "twill", w: 12, h: 12,
    text: "Four shafts entered in order, one, two, three, four, and treadled in order. Each treadle lifts two shafts, and the pair steps along one shaft each pick, so the raised threads climb the cloth in a diagonal.",
  },
  {
    s: "point", w: 28, h: 8,
    text: "The twill's tie-up and treadling, and a threading that turns: it climbs the shafts for seven threads, then comes down them for seven. Only the threading changes, and the diagonal becomes a zigzag.",
  },
  {
    s: "warpsatin", w: 16, h: 16,
    text: "Eight shafts, eight treadles, and each treadle lifts seven of the eight. The one shaft left down, the binding point, moves three along each pick, so no two binding points touch and the warp lies on the face in long floats.",
  },
  {
    s: "weftsatin", w: 16, h: 16,
    text: "The warp satin's draft with the tie-up reversed: each treadle lifts one shaft of eight. The same threading and treadling make the opposite face. This is the back of the warp satin, and the back of this is that.",
  },
];

function bookPage() {
  const using = (s) => PIECES.filter((p) => p.structure === s);
  const chips = (p) =>
    p.dyes.map((d) => `<span class="chip" style="background:${DYES[d].bg}"></span>`).join("") +
    (p.darn ? `<span class="chip" style="background:${DYES[p.darn.dye].bg}"></span>` : "") +
    (p.double ? p.double.dyes.map((d) => `<span class="chip" style="background:${DYES[d].bg}"></span>`).join("") : "");
  const woven = (list) =>
    list.length
      ? `<p class="woven">Woven in it: ${list.map((p) => `<a href="/pieces/${p.slug}/">${chips(p)}${esc(p.title)}</a>`).join(", ")}.</p>`
      : `<p class="woven">No piece is woven in it yet. Every piece can be rewoven in it from its own page.</p>`;
  const entries = BOOK.map(({ s, w, h, text }) => {
    const d = draft(STRUCTURES[s].up({}), w, h);
    return `<section class="entry" id="${s}">
<h2>${STRUCTURES[s].name}</h2>
<p class="spec">${d.shafts} shafts · ${d.treadles} treadles · repeat ${repeatOf(d.threading)} threads by ${repeatOf(d.treadling)} picks</p>
${draftSvg(d, `Draft of ${STRUCTURES[s].name}: ${d.shafts} shafts, ${d.treadles} treadles`)}
<p>${esc(text)}</p>
${woven(using(s))}
</section>`;
  }).join("\n");

  // Damask, drafted from a whole piece: the count of shafts is the point.
  const damasks = using("damask");
  const cl = damasks.find((p) => p.slug === "cloakroom") || damasks[0];
  const dd = draft(STRUCTURES.damask.up(cl), cl.W, cl.H);
  const counts = damasks.map((p) => {
    const x = draft(STRUCTURES.damask.up(p), p.W, p.H);
    return `${esc(p.title)} needs ${x.shafts} shafts and ${x.treadles} treadles`;
  });
  const damask = `<section class="entry wide" id="damask">
<h2>Damask</h2>
<p class="spec">drafted from ${esc(cl.title)}: ${dd.shafts} shafts · ${dd.treadles} treadles · no repeat</p>
${draftSvg(dd, `Draft of ${cl.title}, the whole cloth: ${dd.shafts} shafts, ${dd.treadles} treadles`)}
<p>A damask has no small repeat to draft: the figure decides every crossing, so the draft is the whole cloth. Drafted thread by thread, ${counts.join(", and ")}. Above, the threading runs up the shafts in a satin's straight line until a letter's edge gives a thread a pattern no earlier thread had, and that thread takes a new shaft. The drawdown under it is the figure, ${esc(cl.figure)}, satin on satin.</p>
<p>Figured cloth was traditionally woven on a draw loom, where a second worker, the draw boy, pulled up the figure's threads by hand. The Jacquard machine later did it with punched cards and hooks, each hook lifting one thread or a few. This loom works as a Jacquard does: every thread is lifted by itself.</p>
${woven(damasks)}
</section>`;

  // Double weave: two blocks of two cloths, drafted from the interleaved
  // drawdown, then the whole of each double piece.
  const blocks = (r, c) => (Math.floor(r / 2) + Math.floor(c / 2)) % 2 === 1;
  const dw = draft(doubleUp(blocks), 16, 16);
  const doubles = using("double");
  const dcounts = doubles.map((p) => {
    const x = draft(doubleUp((r, c) => inBlock(p, r, c)), 2 * p.W, 2 * p.H);
    return `${esc(p.title)}, drafted whole, needs ${x.shafts} shafts and ${x.treadles} treadles`;
  });
  const double = `<section class="entry" id="double">
<h2>Double weave</h2>
<p class="spec">two blocks: ${dw.shafts} shafts · ${dw.treadles} treadles · repeat ${repeatOf(dw.threading)} ends by ${repeatOf(dw.treadling)} picks</p>
${draftSvg(dw, `Draft of double weave in two blocks: ${dw.shafts} shafts, ${dw.treadles} treadles`)}
<p>Two cloths on one loom, one above the other. Their warp ends alternate in the threading, one for the first cloth, one for the second, and so do their picks in the treadling. When a pick of the upper cloth goes in, the lower cloth's ends stay down; when a pick of the lower cloth goes in, every end of the upper cloth is raised out of its way. Each cloth is plain weave in itself, so each needs two shafts, four in all. Drafted here, a second block, where the cloths have changed places, takes its own four: two blocks, ${dw.shafts} shafts. Every set of threads that changes places on its own takes four more. The two cloths are joined only along the edges of the blocks, where their threads pass from one layer to the other; inside a block they are still two cloths, one over the other, the wrong way up. In the drawdown above the blocks are four ends wide and four picks deep. On the piece pages a crossing stands for one end and one pick of whichever cloth is on top${dcounts.length ? `; ${dcounts.join(", and ")}` : ""}.</p>
${woven(doubles)}
</section>`;

  const darned = PIECES.filter((p) => p.darn);
  const darn = `<section class="entry" id="darn">
<h2>The darn</h2>
<p class="spec">no shafts · a needle</p>
<p>Not a structure of the loom: a repair made later, off it. The darner lays strands down the hole, one for each lost warp thread, then weaves across them with a needle, over one, under one. Its draft would be plain weave's, drawn only where the hole is. On this loom a darn is a third text in a third dye.</p>
${woven(darned)}
</section>`;

  const N = 6;
  const sampler = PIECES.map(
    (p) => `<li><a href="/pieces/${p.slug}/"><div class="loom">${strip(p, stripAt(p, N), N)}</div><span class="t">${esc(p.title)}</span><span class="s">${esc(STRUCTURES[p.structure].name)}${p.darn ? ", darned" : ""} · ${p.W} × ${p.H}</span></a></li>`
  ).join("\n");

  const body = `
<main class="book">
<h1>Pattern book</h1>
<p class="lede">Every structure on this loom, written down as a weaver writes a draft, and every piece woven so far, hung side by side. The drafts are not drawn by hand: the same code that weaves the pieces wove each structure, then sorted its threads onto shafts.</p>
<section class="key">
<h2>Reading a draft</h2>
<p>The square under the rest is the drawdown, the cloth itself, with a filled square wherever the warp is on top. Above it, the threading: each column is a warp thread, each row a shaft, and the mark says which shaft the thread is entered on. Threads that always rise together share a shaft. To the right, the treadling: each row is a pick, each column a treadle, and the mark says which treadle is pressed. In the corner, the tie-up: which shafts each treadle lifts. Threading, tie-up and treadling are enough to weave the drawdown; the drawdown is enough to find them again.</p>
</section>
${entries}
${damask}
${double}
${darn}
<section class="sampler-wrap" id="sampler">
<h2>The sampler</h2>
<p>Every piece, cut ${N} threads wide and its full length: through the figure where there is one, through the darn where there is one, otherwise at the selvage. Hung from one rod, in the order they were woven.</p>
<ul class="sampler">
${sampler}
</ul>
</section>
<p class="src">The method of finding a draft from a drawdown, and the convention that a filled square is warp on top: Ralph Griswold, <a href="https://www2.cs.arizona.edu/patterns/weaving/webdocs/mo/D/FabricAnalysis.pdf">Fabric Analysis: From Drawdown to Draft</a> (2006), read December 2026. The draw boy and the Jacquard's hooks: Wikipedia, <a href="https://en.wikipedia.org/wiki/Jacquard_machine">Jacquard machine</a> (CC BY-SA 4.0), read December 2026. Darning: Wikipedia, <a href="https://en.wikipedia.org/wiki/Darning">Darning</a> (CC BY-SA 4.0). Double weave, that each cloth needs at least two shafts and that the upper cloth is lifted out of the way for a pick of the lower: Schacht Spindle Company, <a href="https://www.schachtspindle.com/getting-started-with-double-weave/">Getting started with double weave</a>, read December 2026; the shaft counts for blocks are found by this page's own drafts.</p>
</main>`;
  return page({
    path: "/pattern-book/",
    title: "Pattern book",
    description: "Every weave structure on the loom drafted from its own drawdown, with the pieces woven in each, and a sampler of every piece.",
    image: PIECES[0].slug,
    body,
  });
}

// The shortest repeat of a sequence.
function repeatOf(a) {
  for (let n = 1; n <= a.length; n++) if (a.every((x, i) => x === a[i % n])) return n;
  return a.length;
}

function notFound() {
  return page({
    path: "/404.html",
    title: "Broken end",
    description: "This page is not on the loom.",
    image: PIECES[0].slug,
    body: `<main><h1>Broken end.</h1><p class="lede">Nothing is woven at this address. <a href="/">Back to the pieces.</a></p></main>`,
  });
}

// Favicon: a four-by-four twill in indigo and weld.
function favicon() {
  let rects = "";
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      rects += `<rect x="${c * 8}" y="${r * 8}" width="8" height="8" fill="${(((c - r) % 4) + 4) % 4 < 2 ? DYES.indigo.bg : DYES.weld.bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${rects}</svg>`;
}

// Checks: a page with a missing structure or dye, or a figure letter the
// loom has no glyph for, fails the build rather than weaving nonsense.
for (const p of PIECES) {
  if (!STRUCTURES[p.structure]) throw new Error(`${p.slug}: unknown structure ${p.structure}`);
  for (const d of p.dyes) if (!DYES[d]) throw new Error(`${p.slug}: unknown dye ${d}`);
  if (!spin(p, "warp").trim() || !spin(p, "weft").trim()) throw new Error(`${p.slug}: empty yarn`);
  if (Array.isArray(p.warp) && p.warp.length !== p.W) throw new Error(`${p.slug}: ${p.warp.length} warp lines for ${p.W} threads`);
  if (Array.isArray(p.weft) && p.weft.length !== p.H) throw new Error(`${p.slug}: ${p.weft.length} weft lines for ${p.H} picks`);
  // A marked meeting must carry the same character on both threads, so it
  // shows on both faces.
  for (const [r, c] of p.meets || []) {
    const a = warpChar(spin(p, "warp"), p.H, r, c), b = weftChar(spin(p, "weft"), p.W, r, c);
    if (a !== b || a === " ") throw new Error(`${p.slug}: meeting at pick ${r}, thread ${c} carries "${a}" and "${b}"`);
  }
  // A darn must sit inside the cloth, and its yarn must have a line for each
  // laid strand and each pass.
  if (p.darn) {
    const d = p.darn;
    if (!DYES[d.dye]) throw new Error(`${p.slug}: unknown darn dye ${d.dye}`);
    if (d.r < 0 || d.c < 0 || d.r + d.h > p.H || d.c + d.w > p.W) throw new Error(`${p.slug}: darn outside the cloth`);
    if (d.lines.length !== d.w + d.h) throw new Error(`${p.slug}: ${d.lines.length} darn lines for ${d.w} laid strands and ${d.h} passes`);
    darnLines(d);
    for (const [r, c] of p.meets || []) if (inDarn(p, r, c)) throw new Error(`${p.slug}: meeting inside the darn`);
  }
  // A double cloth needs its second pair of texts, dyes, and blocks inside
  // the cloth.
  if (p.double) {
    const q = lower(p);
    for (const d of p.double.dyes) if (!DYES[d]) throw new Error(`${p.slug}: unknown dye ${d}`);
    if (q.warp.length !== p.W || q.weft.length !== p.H) throw new Error(`${p.slug}: second cloth needs ${p.W} warp and ${p.H} weft lines`);
    spin(q, "warp"); spin(q, "weft");
    for (const [r, c, h, w] of p.double.blocks) if (r < 0 || c < 0 || r + h > p.H || c + w > p.W) throw new Error(`${p.slug}: block outside the cloth`);
  }
  weave(p, p.structure);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync("static", OUT, { recursive: true });
const write = (path, s) => {
  mkdirSync(`${OUT}/${path}`.replace(/\/[^/]*$/, ""), { recursive: true });
  writeFileSync(`${OUT}/${path}`, s);
};
write("index.html", indexPage());
write("reading/index.html", readingPage());
write("404.html", notFound());
write("pattern-book/index.html", bookPage());
write("favicon.svg", favicon());
PIECES.forEach((p, n) => write(`pieces/${p.slug}/index.html`, piecePage(p, n)));
if (!process.env.OG_PENDING)
  for (const p of PIECES)
    if (!existsSync(`${OUT}/og/${p.slug}.png`)) throw new Error(`missing preview image og/${p.slug}.png (run node tools/og.mjs)`);
console.log(`built ${PIECES.length} pieces into ${OUT}/`);
