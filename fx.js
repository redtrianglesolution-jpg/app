// Motion and cursor response for the dashboard (index.html only). Pure
// presentation: it never touches app state, only CSS variables and classes
// that fx.css reads. app.js re-renders #main on every action, so entrance
// animations and count-ups run on page changes only, not on each re-render.
//   --gx/--gy        page-wide ambient light (on :root)
//   --mx/--my, .fx-hot   spotlight and border light on the hovered surface
//   --rx/--ry        tilt on board cards
//   --tx/--ty        magnetic buttons and metric numbers

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
const SURFACES = ".race-row, .doc-pick, .dest-row, .deal, .qa-card, .metric, .slot, .attention-item, .calendar-day, .expense-category, .nav-item, .board-col, .panel";
const TILT = ".deal, .qa-card";
const MAGNET = ".primary, .secondary";
const root = document.documentElement;

let hot = null; // surface under the cursor
let magnet = null; // button being pulled
let frame = 0;
let last = null;

const clearHot = () => {
  if (!hot) return;
  hot.classList.remove("fx-hot");
  for (const v of ["--rx", "--ry"]) hot.style.removeProperty(v);
  const n = hot.querySelector(":scope > .number");
  if (n) { n.style.removeProperty("--tx"); n.style.removeProperty("--ty"); }
  hot = null;
};
const clearMagnet = () => {
  if (!magnet) return;
  magnet.style.removeProperty("--tx");
  magnet.style.removeProperty("--ty");
  magnet = null;
};

function update() {
  frame = 0;
  const ev = last;
  if (!ev) return;
  root.style.setProperty("--gx", `${ev.clientX}px`);
  root.style.setProperty("--gy", `${ev.clientY}px`);
  const target = ev.target instanceof Element ? ev.target : null;

  // Spotlight: the innermost surface under the cursor lights up.
  const surface = target?.closest(SURFACES) || null;
  if (surface !== hot) { clearHot(); if (surface) { hot = surface; hot.classList.add("fx-hot"); } }
  if (hot) {
    const r = hot.getBoundingClientRect();
    const x = ev.clientX - r.left;
    const y = ev.clientY - r.top;
    hot.style.setProperty("--mx", `${x}px`);
    hot.style.setProperty("--my", `${y}px`);
    if (!reduced.matches && finePointer.matches) {
      const px = x / r.width - 0.5; // -0.5 … 0.5
      const py = y / r.height - 0.5;
      if (hot.matches(TILT)) {
        hot.style.setProperty("--rx", `${(-py * 6).toFixed(2)}deg`);
        hot.style.setProperty("--ry", `${(px * 6).toFixed(2)}deg`);
      }
      const n = hot.matches(".metric") ? hot.querySelector(":scope > .number") : null;
      if (n) { n.style.setProperty("--tx", `${(px * 8).toFixed(1)}px`); n.style.setProperty("--ty", `${(py * 5).toFixed(1)}px`); }
    }
  }

  // Magnetic buttons: drift a few pixels toward the cursor.
  const btn = !reduced.matches && finePointer.matches ? target?.closest(MAGNET) : null;
  if (btn !== magnet) clearMagnet();
  if (btn) {
    magnet = btn;
    const r = btn.getBoundingClientRect();
    const dx = (ev.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (ev.clientY - (r.top + r.height / 2)) / (r.height / 2);
    btn.style.setProperty("--tx", `${(dx * 4).toFixed(1)}px`);
    btn.style.setProperty("--ty", `${(dy * 3).toFixed(1)}px`);
  }
}

document.addEventListener("pointermove", (ev) => {
  if (ev.pointerType && ev.pointerType !== "mouse" && ev.pointerType !== "pen") return;
  last = ev;
  if (!frame) frame = requestAnimationFrame(update);
}, { passive: true });
document.addEventListener("pointerleave", () => { clearHot(); clearMagnet(); });
// A re-render can swap the hovered element out of the DOM.
new MutationObserver(() => {
  if (hot && !hot.isConnected) hot = null;
  if (magnet && !magnet.isConnected) magnet = null;
}).observe(document.getElementById("main"), { childList: true });

// ── page change: racing stripe, staggered entrance, count-up ────────────
const stripe = Object.assign(document.createElement("div"), { className: "fx-stripe" });
stripe.setAttribute("aria-hidden", "true");
document.body.append(stripe);

function countUp(el) {
  const node = [...el.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.nodeValue));
  if (!node) return;
  const text = node.nodeValue;
  const m = text.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/);
  if (!m) return;
  const [, pre, num, post] = m;
  const target = Number(num.replace(/,/g, ""));
  if (!Number.isFinite(target) || target === 0) return;
  const decimals = (num.split(".")[1] || "").length;
  const grouped = num.includes(",");
  const fmt = (v) => {
    const s = v.toFixed(decimals);
    return grouped ? Number(s).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : s;
  };
  const start = performance.now();
  const dur = 900;
  const step = (now) => {
    if (!node.isConnected) return;
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    node.nodeValue = pre + fmt(target * eased) + post;
    if (t < 1) requestAnimationFrame(step);
    else node.nodeValue = text; // exact original text at the end
  };
  node.nodeValue = pre + fmt(0) + post;
  requestAnimationFrame(step);
}

function enter() {
  if (reduced.matches) return;
  const main = document.getElementById("main");
  let i = 0;
  for (const el of main.querySelectorAll(".page-head, .banner, .metric, .panel, .board-col")) el.style.setProperty("--i", String(i++ % 14));
  main.classList.remove("fx-enter");
  void main.offsetWidth; // restart the animations
  main.classList.add("fx-enter");
  clearTimeout(enter.t);
  enter.t = setTimeout(() => main.classList.remove("fx-enter"), 600 + i * 55);
  stripe.classList.remove("run");
  void stripe.offsetWidth;
  stripe.classList.add("run");
  for (const n of main.querySelectorAll(".metric > .number, .race-amount strong")) countUp(n);
}

// Re-ranking the clients re-renders the list: let the rows slide into place.
document.addEventListener("click", (ev) => {
  if (!ev.target.closest?.('[data-action="client-rank"]') || reduced.matches) return;
  requestAnimationFrame(() => {
    for (const race of document.querySelectorAll(".race")) {
      race.classList.remove("fx-shuffle");
      void race.offsetWidth;
      race.classList.add("fx-shuffle");
    }
  });
});

// fx.js loads after app.js, so this runs after the app has rendered the new page.
window.addEventListener("hashchange", () => requestAnimationFrame(enter));
requestAnimationFrame(enter);
