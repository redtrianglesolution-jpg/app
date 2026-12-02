// The recruiting numbers made readable: how many people reach each step, and
// whether each funnel measure is on target. Pure, and kept out of
// recruiting-core.js because the public form bundles that file.
import { funnelMetrics } from "./recruiting-core.js";

// Steps by how far an applicant's current stage has got. A rejected or
// withdrawn applicant counts as applied (and passed screening) only: their
// record no longer says how far they got.
const ORDER = ["Review", "Shortlist", "Interview", "Training", "Test", "Pool", "Trial", "Hired"];
const reach = (stage) => ORDER.indexOf(stage);
export const STEPS = [
  { id: "applied", label: "Applied", test: () => true },
  { id: "passed", label: "Passed screening", test: (a) => a.stage !== "Screened out" },
  { id: "shortlisted", label: "Shortlisted", test: (a) => reach(a.stage) >= reach("Shortlist") },
  { id: "interviewed", label: "Interview & test", test: (a) => reach(a.stage) >= reach("Interview") },
  { id: "trial", label: "Paid trial", test: (a) => reach(a.stage) >= reach("Trial") },
  { id: "hired", label: "Hired", test: (a) => a.stage === "Hired" },
];

export function funnelSteps(apps) {
  let prev = null;
  return STEPS.map((s) => {
    const n = apps.filter(s.test).length;
    const step = {
      id: s.id, label: s.label, n,
      ofApplied: apps.length ? Math.round((n / apps.length) * 100) : 0,
      fromPrev: prev === null ? null : prev ? Math.round((n / prev) * 100) : null,
    };
    prev = n;
    return step;
  });
}

// Targets are starting points from the Nov 2026 recruiting audit; recalibrate
// after about 50 decisions. hint: what being outside the range usually means.
export const HEALTH = [
  { key: "knockoutRate", label: "Screened out automatically", of: "applicants", min: 25, max: 40, low: "The knockouts may be too loose.", high: "The ad may be reaching the wrong people." },
  { key: "fastLaneRate", label: "Graded applicants at shortlist score", of: "graded", min: 20, max: 35, low: "The bar may be too strict.", high: "The bar may be too easy." },
  { key: "showRate", label: "Showed up when invited", of: "invited", min: 70, low: "Chase faster after inviting." },
  { key: "testPassRate", label: "Test chats passed", of: "tested", min: 30, max: 50, low: "Shortlisting may be too loose.", high: "The test may be too easy." },
  { key: "trialToHire", label: "Trials that became hires", of: "trials", min: 50, low: "Earlier steps are letting weak people through." },
  { key: "retention90", label: "Still active at 90 days", of: "with a 90-day outcome", min: 70, low: "Look at onboarding and pay timing." },
  { key: "hours", label: "Median time to first decision", unit: "h", max: 48, high: "People wait too long; reply within 2 days." },
];
const SMALL = 5; // fewer cases than this: show the number, call it early

export function funnelHealth(apps, rules) {
  const m = funnelMetrics(apps, rules);
  const cards = HEALTH.map((h) => {
    const r = h.key === "hours" ? { value: m.medianHoursToDecision, x: null, of: null } : m[h.key];
    const value = r.value;
    let status = "none";
    if (value !== null) status = (h.min !== undefined && value < h.min) ? "low" : (h.max !== undefined && value > h.max) ? "high" : "ok";
    const early = h.key !== "hours" && r.of !== null && r.of > 0 && r.of < SMALL;
    const target = h.min !== undefined && h.max !== undefined ? `${h.min}–${h.max}%` : h.min !== undefined ? `${h.min}% or more` : `${h.max} h or less`;
    return {
      key: h.key, label: h.label, value, unit: h.unit || "%", status, early, target,
      min: h.min ?? null, max: h.max ?? null,
      basis: h.key === "hours" ? `${m.waitingOver24h} waiting over 24 h` : `${r.x} of ${r.of} ${h.of}`,
      hint: status === "low" ? h.low || "" : status === "high" ? h.high || "" : "",
    };
  });
  return {
    cards,
    onTarget: cards.filter((c) => c.status === "ok").length,
    offTarget: cards.filter((c) => c.status === "low" || c.status === "high").length,
    noData: cards.filter((c) => c.status === "none").length,
    metrics: m,
  };
}
