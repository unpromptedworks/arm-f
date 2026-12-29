import { weave, thread, darn, inDarn, cls, STRUCTURES } from "./weave.js";

const p = JSON.parse(document.getElementById("piece").textContent);
const cloth = document.querySelector(".cloth");
const cells = [...cloth.children];
const reading = document.querySelector(".reading");
const note = document.querySelector(".note.about");
let idle = reading.innerHTML;
let structure = p.structure;
let back = false;
let lifted = null;
let torn = false;

let woven = weave(p, structure, back, torn);

function draw() {
  woven = weave(p, structure, back, torn);
  woven.forEach((cell, i) => {
    cells[i].textContent = cell.ch;
    cells[i].className = cls(cell);
  });
  if (lifted) lift(...lifted);
}

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

// Raise one thread: show every character it carries, the hidden ones too.
// In a double cloth, layer names which of the two cloths it belongs to.
function lift(kind, i, layer = 0) {
  lifted = [kind, i, layer];
  cloth.classList.add("lifting");
  cells.forEach((el) => el.classList.remove("on", "under"));
  if (kind === "darn") return liftDarn();
  const t = thread(p, structure, back, kind, i, layer, torn);
  t.forEach((x, k) => {
    const idx = kind === "warp" ? k * p.W + i : i * p.W + k;
    const el = cells[idx];
    if (x.lost) return;
    el.classList.add("on");
    if (!x.shown) {
      el.classList.add("under");
      el.textContent = x.ch;
      el.className = (layer ? "l2 " : "") + (kind === "warp" ? "" : "f") + (el.classList.contains("m") ? " m" : "") + (x.inside ? " in" : "") + " on under";
    }
  });
  const shown = t.filter((x) => x.shown).length;
  const lost = t.filter((x) => x.lost).length;
  const q = layer ? p.double : p;
  const cloth_ = p.double ? `${layer ? "Second" : "First"} cloth · ` : "";
  const label = kind === "warp"
    ? `${cloth_}Warp thread ${i + 1} of ${p.W} · ${q.warpLabel}`
    : `${cloth_}Weft pick ${i + 1} of ${p.H} · ${q.weftLabel}`;
  const inside = t.filter((x) => x.inside).length;
  const text = t.map((x) => (x.lost ? `<s class="lost">·</s>` : x.shown ? esc(x.ch) : `<s>${esc(x.ch)}</s>`)).join("");
  reading.innerHTML =
    `<span class="which">${label} · ${shown} of ${t.length} on this face${lost ? ` · ${lost} lost in the hole` : ""}${inside ? ` · ${inside} under the other cloth` : ""}</span>` +
    `<span class="text">${text.replace(/ /g, "&nbsp;")}</span>`;
}

// The darn is one length of yarn: lifting any of it lifts all of it, and the
// reading line gives its lines in the order they were laid and woven.
function liftDarn() {
  const d = p.darn;
  cells.forEach((el, idx) => {
    if (inDarn(p, Math.floor(idx / p.W), idx % p.W)) el.classList.add("on");
  });
  const lines = darn(p, back).map((l) =>
    l.map((x) => (x.shown ? esc(x.ch) : `<s>${esc(x.ch)}</s>`)).join("").replace(/( |<s> <\/s>)+$/, ""));
  const laid = lines.slice(0, d.w).join(" ");
  const woven_ = lines.slice(d.w).join(" ");
  reading.innerHTML =
    `<span class="which">The darn, in ${esc(d.dyeName)} · ${esc(d.label)} · laid down, then woven across</span>` +
    `<span class="text">${laid} / ${woven_}</span>`;
}

function drop() {
  if (!lifted) return;
  lifted = null;
  cloth.classList.remove("lifting");
  draw();
  reading.innerHTML = idle;
}

// The thread on top at the crossing under the pointer.
function at(e) {
  const el = e.target.closest(".cloth i");
  if (!el) return null;
  const i = cells.indexOf(el);
  if (woven[i].hole) return null;
  if (woven[i].darn) return ["darn", 0];
  const layer = woven[i].layer || 0;
  return woven[i].warp ? ["warp", i % p.W, layer] : ["weft", Math.floor(i / p.W), layer];
}

function same(a, b) {
  return a && b && a[0] === b[0] && a[1] === b[1] && (a[2] || 0) === (b[2] || 0);
}

cloth.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  const t = at(e);
  if (!t || same(t, lifted)) return;
  // Moving along the lifted thread keeps it lifted.
  if (lifted && e.target.classList.contains("on")) return;
  lifted = null;
  draw();
  lift(...t);
});
cloth.addEventListener("pointerleave", (e) => {
  if (e.pointerType === "mouse") drop();
});
cloth.addEventListener("click", (e) => {
  const t = at(e);
  if (!t) return;
  if (lifted && e.target.classList.contains("on") && e.pointerType !== "mouse") return drop();
  lifted = null;
  draw();
  lift(...t);
});

document.querySelectorAll("[data-structure]").forEach((b) => {
  b.addEventListener("click", () => {
    structure = b.dataset.structure;
    document.querySelectorAll("[data-structure]").forEach((x) =>
      x.setAttribute("aria-pressed", String(x === b)));
    note.textContent = STRUCTURES[structure].note;
    draw();
  });
});

const turn = document.querySelector(".turn");
turn.addEventListener("click", () => {
  const flip = () => {
    back = !back;
    turn.setAttribute("aria-pressed", String(back));
    turn.textContent = back ? "Turn to the front" : "Turn it over";
    document.querySelector(".face").textContent = back ? "Back, mirrored so it reads" : "Front";
    draw();
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return flip();
  cloth.classList.add("turning");
  setTimeout(() => { flip(); cloth.classList.remove("turning"); }, 260);
});

// Unpick the darn to see the hole it mends, and the broken ends round it.
const unpick = document.querySelector(".unpick");
if (unpick) unpick.addEventListener("click", () => {
  torn = !torn;
  unpick.setAttribute("aria-pressed", String(torn));
  unpick.textContent = torn ? "Darn it again" : "Unpick the darn";
  if (torn && lifted && lifted[0] === "darn") { lifted = null; cloth.classList.remove("lifting"); reading.innerHTML = idle; }
  draw();
});

// Part the two cloths of a double weave: the blocks come undone, and the
// front shows the first cloth whole, the back the second.
const part = document.querySelector(".part");
if (part) part.addEventListener("click", () => {
  torn = !torn;
  part.setAttribute("aria-pressed", String(torn));
  part.textContent = torn ? "Join them again" : "Part the two cloths";
  draw();
});

// Two viewing distances: close to, the letters; stepped back, the pattern.
const loom = document.querySelector(".loom.piece");
const distance = document.querySelector(".distance");
const HINT = p.double ? {
  far: "Stepped back: only the colours show, the upper cloth's checks and the lower cloth's blocks. Press Step back again to come close and read the letters.",
  near: "Step back to see where the lower cloth comes up.",
} : {
  far: "Stepped back: only the two colours show. Press Step back again to come close and read the letters.",
  near: "Step back to see the pattern the two colours make.",
};
distance.addEventListener("click", () => {
  const far = loom.classList.toggle("far");
  loom.classList.toggle("near", !far);
  distance.setAttribute("aria-pressed", String(far));
  idle = idle.replace(/<span class="hint">[^<]*<\/span>/, `<span class="hint">${far ? HINT.far : HINT.near}</span>`);
  if (!lifted) reading.innerHTML = idle;
  setTimeout(edge, 500);
});

// Keys: left and right lift warp threads, up and down lift weft picks.
let at_warp = -1;
let at_weft = -1;
const beam = document.querySelector(".beam");
// Fade the right edge while more cloth lies beyond it.
function edge() {
  beam.classList.toggle("more", beam.scrollLeft + beam.clientWidth < beam.scrollWidth - 2);
}
beam.addEventListener("scroll", edge, { passive: true });
addEventListener("resize", edge);
edge();
cloth.addEventListener("keydown", (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (e.key === "Escape") { drop(); return; }
  if (e.key === "d" && p.darn && !torn) { lifted = null; draw(); lift("darn", 0); return; }
  if (!step) return;
  e.preventDefault();
  let t;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    at_warp = lifted && lifted[0] === "warp" ? (lifted[1] + step + p.W) % p.W : at_warp < 0 ? 0 : at_warp;
    t = ["warp", at_warp, p.double && back ? 1 : 0];
  } else {
    at_weft = lifted && lifted[0] === "weft" ? (lifted[1] + step + p.H) % p.H : at_weft < 0 ? 0 : at_weft;
    t = ["weft", at_weft, p.double && back ? 1 : 0];
  }
  lifted = null;
  draw();
  lift(...t);
  if (t[0] === "warp") {
    const el = cells[t[1]];
    const x = el.offsetLeft - cloth.offsetLeft;
    if (x < beam.scrollLeft || x + el.offsetWidth > beam.scrollLeft + beam.clientWidth)
      beam.scrollLeft = x - beam.clientWidth / 2;
  }
});
