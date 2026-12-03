// What the workspace keeps online (the RTS data server on Railway, server/),
// and who may read or change each part. Pure, and shared: the workspace uses
// it to decide what to send, the server uses the same table to refuse
// requests. The server is the one that counts.
//
// Applicants, job posts and screening rules are not here: they live in the
// Google Sheet (sync.js). Per-person drafts (alertDraft) stay in the browser.
import { canSee } from "./access-core.js";

// key: the top-level workspace field. read / write: pages; a role that can see
// any of them may read / change the section. empty: what a new workspace holds.
export const SECTIONS = {
  clients: { read: ["clients", "overview"], write: ["clients", "overview"], empty: [] },
  tasks: { read: ["calendar", "overview"], write: ["calendar", "overview"], empty: [] },
  shifts: { read: ["coverage"], write: ["coverage"], empty: [] },
  team: { read: ["team", "coverage", "shadow-training", "shadow-management"], write: ["team"], empty: [] },
  shadowSessions: { read: ["shadow-training", "shadow-management"], write: ["shadow-training", "shadow-management"], empty: [] },
  activity: { read: ["overview"], write: ["overview"], empty: [] },
  ledger: { read: ["finance"], write: ["finance"], empty: [] },
  cashTransactions: { read: ["finance"], write: ["finance"], empty: [] },
  recurringExpenses: { read: ["finance"], write: ["finance"], empty: [] },
  scenario: { read: ["finance"], write: ["finance"], empty: { sales: "", rate: "", labour: "", delivery: "" } },
  docs: { read: ["documents"], write: ["documents"], empty: {} },
  financeKit: { read: ["finance"], write: ["finance"], empty: { groups: [], templates: [], billingEmail: "" } },
};
export const SECTION_KEYS = Object.keys(SECTIONS);

const any = (role, pages) => pages.some((p) => canSee(role, p));
export function canRead(role, key) {
  return Object.prototype.hasOwnProperty.call(SECTIONS, key) && any(role, SECTIONS[key].read);
}
export function canWrite(role, key) {
  return Object.prototype.hasOwnProperty.call(SECTIONS, key) && any(role, SECTIONS[key].write);
}
export const readableKeys = (role) => SECTION_KEYS.filter((k) => canRead(role, k));
export const emptyValue = (key) => JSON.parse(JSON.stringify(SECTIONS[key].empty));

// A section's value must have the same shape as its empty value.
export function checkValue(key, value) {
  if (!Object.prototype.hasOwnProperty.call(SECTIONS, key)) return "Unknown section.";
  const wantArray = Array.isArray(SECTIONS[key].empty);
  if (wantArray !== Array.isArray(value) || value === null || typeof value !== "object") return wantArray ? "Expected a list." : "Expected an object.";
  return "";
}

// Three-way merge for when two people change the same section at once.
// base: the copy both started from; mine: this browser's; theirs: the server's.
// Lists of records merge record by record (by id, or by content for records
// without one), objects field by field. Where both changed the same field,
// mine wins: the person who just saved sees their own edit. A record one side
// deleted and the other edited is kept, so no edit is lost.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const idOf = (item) => (isObj(item) && item.id != null ? "id:" + item.id : "v:" + JSON.stringify(item));

export function merge3(base, mine, theirs) {
  if (same(mine, theirs) || same(theirs, base)) return clone(mine);
  if (same(mine, base)) return clone(theirs);
  if (Array.isArray(mine) && Array.isArray(theirs)) return mergeList(Array.isArray(base) ? base : [], mine, theirs);
  if (isObj(mine) && isObj(theirs)) return mergeObject(isObj(base) ? base : {}, mine, theirs);
  return clone(mine);
}

function mergeObject(base, mine, theirs) {
  const out = {};
  const keys = new Set([...Object.keys(theirs), ...Object.keys(mine)]);
  for (const k of keys) {
    const inBase = Object.prototype.hasOwnProperty.call(base, k);
    const inMine = Object.prototype.hasOwnProperty.call(mine, k);
    const inTheirs = Object.prototype.hasOwnProperty.call(theirs, k);
    if (inMine && inTheirs) out[k] = merge3(base[k], mine[k], theirs[k]);
    else if (inMine) { if (!inBase || !same(mine[k], base[k])) out[k] = clone(mine[k]); } // they removed it: keep only if I changed it
    else if (inTheirs) { if (!inBase || !same(theirs[k], base[k])) out[k] = clone(theirs[k]); } // I removed it
  }
  return out;
}

function mergeList(base, mine, theirs) {
  const b = new Map(base.map((x) => [idOf(x), x]));
  const m = new Map(mine.map((x) => [idOf(x), x]));
  const out = [];
  const placed = new Set();
  for (const item of theirs) {
    const id = idOf(item);
    if (placed.has(id)) continue;
    if (m.has(id)) out.push(merge3(b.has(id) ? b.get(id) : item, m.get(id), item));
    else if (b.has(id) && same(b.get(id), item)) continue; // I deleted it and they didn't touch it
    else out.push(clone(item));
    placed.add(id);
  }
  // Records I added (or kept after they deleted it): put each before the next
  // record of mine that is already placed, so new-first lists stay new-first.
  for (let i = 0; i < mine.length; i += 1) {
    const id = idOf(mine[i]);
    if (placed.has(id)) continue;
    if (b.has(id) && same(b.get(id), mine[i])) { placed.add(id); continue; } // they deleted it, I didn't edit it
    let at = out.length;
    for (let j = i + 1; j < mine.length; j += 1) {
      const next = idOf(mine[j]);
      if (placed.has(next)) { const k = out.findIndex((x) => idOf(x) === next); if (k >= 0) { at = k; break; } }
    }
    out.splice(at, 0, clone(mine[i]));
    placed.add(id);
  }
  return out;
}

function clone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}
