// Operator Recruiting workspace view. Rendering and handlers only; all
// scoring lives in recruiting-core.js. app.js passes its helpers in, so this
// view looks and behaves like the rest of the workspace.
import {
  ROLES, TEAM_ROLES, SHIFTS, SOURCES, EXPERIENCE, MANAGEMENT, SCENARIOS, JUDGEMENT, TEAM_QUESTIONS,
  NOTES_PROFILE, NOTE_FACTS, CEFR, STAGES, ACTIVE_STAGES, normalizeApplication, scoreApplication,
  suggestedStage, mergeRules, rubricItems, salesPerHour, breakdown, INBOX_KEY,
  DEVICES, BACKGROUNDS, REJECT_REASONS, OUTCOMES, TEST_RUBRIC, testResult, outcomesDue, funnelMetrics, effortChars, trialVerdict,
  G1_PARTS, ZOOM_RUBRIC, ZOOM_FLAGS, ZOOM_RUN_SHEET, zoomResult, phase2Status, trainingPath, hireApprovals, isProposedRejection,
} from "./recruiting-core.js";
import { funnelSteps, funnelHealth } from "./recruiting-insights.js";


// Pool = passed, waiting until RTS needs people. Anyone can be pulled from it.
// Mission Plan gates: Shortlist (G1) → Phase 2 → Interview (G3, Zoom) →
// Training → Test → Trial → Hired (G4, both partners approve).
const NEXT = {
  Review: ["Shortlist", "Pool", "Rejected"],
  Shortlist: ["Interview", "Pool", "Rejected"],
  Interview: ["Training", "Pool", "Rejected"],
  Training: ["Test", "Pool", "Rejected"],
  Test: ["Trial", "Training", "Pool", "Rejected"],
  Pool: ["Interview", "Training", "Rejected"],
  Trial: ["Hired", "Pool", "Rejected"],
  "Screened out": ["Review"],
  Rejected: ["Review"],
  Withdrawn: ["Review"],
  Hired: ["Withdrawn"],
};
const STAGE_KIND = { Shortlist: "green", Interview: "green", Training: "amber", Test: "amber", Pool: "green", Trial: "amber", Hired: "green", "Screened out": "red", Rejected: "red" };
const label = (list, id) => list.find(([k]) => k === id)?.[1] || id || "—";
const TIER_KIND = { A: "green", B: "green", C: "amber", D: "red" };
const SHIFT_SHORT = { MORNING: "US prime", AFTERNOON: "EU day", NIGHT: "EU eve", FLEXIBLE: "Flex" };
const PART_LABEL = Object.fromEntries(Object.entries(G1_PARTS).map(([k, [name]]) => [k, name]));
const BAND_TEXT = { pass: ["Gate 1 pass", "green"], review: ["Gate 1 review", "amber"], reject: ["Gate 1 reject?", "red"] };
const first = (name) => String(name || "").split(" ")[0] || "there";
const MESSAGES = {
  Interview: (a) => `Hi ${first(a.name)}, thanks for applying to Red Triangle Solutions (ref ${a.ref}). You passed our screening and we'd like a 45-minute Zoom interview. Send two times this week that work for you (Bangkok time, 10:00–24:00), and have your ID ready for the call.`,
  Trial: (a) => `Hi ${first(a.name)}, you're through to a paid trial shift with RTS. We'll send the creator brief, approved boundaries and your shift time. You'll be measured on sales, reply speed and quality.`,
  Hired: (a) => `Hi ${first(a.name)}, welcome to RTS. Your trial results were strong and we'd like you on the team. Your onboarding pack and schedule are on the way.`,
  Rejection: (a) => `Hi ${first(a.name)}, thank you for applying to Red Triangle Solutions (ref ${a.ref}). We won't be moving forward right now. You're welcome to apply again in 60 days.`,
};

function demoApplicants(uid) {
  const best = Object.fromEntries(JUDGEMENT.map((q) => [q.id, "b"]));
  const answers = (overrides = {}) => ({
    scenarios: {
      welcome: "heyy Jake 😘 so glad you’re here. what made you subscribe? I want to know you a little first. Why: open warm and get him talking before any offer.",
      reply: "bored at work?? same lol 😅 what do you do? bet you’re the fun one there. Taking it toward what he likes so the first offer fits him.",
      broke: "don’t worry about it, I like talking to you 🥺 how’s your week going? when payday comes I’ll have something saved for you",
      ladder: "SFW selfie free, lingerie $8 once he flirts back, topless $15 after he reacts well, ass $18, strip video $25 when he asks for more, solo $35, boy/girl $50 only after two buys.",
      objection: "haha free stuff isn’t me though 😏 this one I made thinking about what you told me earlier… your call",
    },
    notes: "Mike 34, ICU nurse in Columbus Ohio. Divorced. Dog Max. Night shifts. Bought $40 shower bundle. Likes feet. Hates being sold to. Bday March 14.",
    motivation: "Around $1,200 a month. I’d leave if pay was late or nobody trained me.",
    judgement: best,
    ...overrides,
  });
  const base = { country: "Philippines", deviceType: "Laptop", ramGb: 16, shifts: ["MORNING"], hoursPerWeek: 40, english: "B2", wpm: 58, accuracy: 96, mbps: 60, backupInternet: "YES", longTerm: "YES", proofs: ["english", "typing", "internet"], signals: { pasteCount: 0, scenarioSeconds: 840 } };
  const make = (p, extra = {}) => ({
    ...normalizeApplication({ ...base, ...p }),
    id: uid(), ref: `OP-DEMO${p.n}`, createdAt: new Date(Date.now() - p.n * 864e5).toISOString(),
    stage: "Review", stageSetBy: "system", notes: "", review: {}, verified: {}, trial: {}, events: [], demo: true, ...extra,
  });
  return [
    make({ n: 1, name: "Demo applicant A", telegram: "demo_applicant_a", age: 24, gender: "Female", source: "Facebook", experience: "1TO2Y", weeklySales: 1800, proofs: ["english", "typing", "internet", "sales"], answers: answers() },
      { review: { grades: { rapport: 8, sales_instinct: 8, writing: 7, objection_handling: 8, pricing_logic: 8, judgement: 9 }, reviewer: "Demo reviewer" } }),
    make({ n: 2, name: "Demo applicant B", telegram: "demo_applicant_b", age: 29, gender: "Male", source: "Telegram", role: "Team lead", management: "YES", experience: "2Y_PLUS", english: "C1", wpm: 66,
      answers: answers({ team: Object.fromEntries(TEAM_QUESTIONS.map((q) => [q.id, "I take it private first, listen, agree one standard, then check in after the next shift so it doesn’t fester."])) }) }),
    make({ n: 3, name: "Demo applicant C", telegram: "demo_applicant_c", age: 21, gender: "Female", source: "OnlineJobs.ph", experience: "NONE", english: "B1", wpm: 34, signals: { pasteCount: 4, pastedChars: 900, scenarioSeconds: 70 },
      answers: answers({ judgement: { ...best, disclosure: "a" } }) }),
    make({ n: 4, name: "Demo applicant D", telegram: "demo_applicant_d", age: 26, gender: "Male", source: "Facebook", experience: "6TO12", answers: answers() },
      { stage: "Trial", stageSetBy: "person", trial: { hours: 8, sales: 212, qa: 84 }, review: { grades: { rapport: 7, sales_instinct: 7, writing: 7, objection_handling: 6, pricing_logic: 7, judgement: 8 }, reviewer: "Demo reviewer" } }),
  ];
}

export function createRecruiting(ctx) {
  const { getState, save, log, render, modal, toast, $, e, pill, header, panel, metric, button, empty, field, uid } = ctx;
  const live = () => ctx.isLive?.();
  let stageFilter = "Active";
  let search = "";
  let linkSource = "Facebook";
  let openId = null;

  const S = () => getState();
  function ensure() {
    const st = S();
    st.recruitingRules = mergeRules(st.recruitingRules);
    if (live()) { st.applicants ??= []; return st; } // the Google Sheet is the source
    if (!st.applicants) {
      st.applicants = demoApplicants(uid);
      st.applicants.forEach(syncStage); // demo records get sorted like real ones
    }
    // Move anything the public form saved in this browser into the workspace.
    let inbox = [];
    try { inbox = JSON.parse(localStorage.getItem(INBOX_KEY) || "[]"); } catch { inbox = []; }
    if (Array.isArray(inbox) && inbox.length) {
      for (const item of inbox) {
        if (!item?.ref || st.applicants.some((a) => a.ref === item.ref)) continue;
        const app = { ...item, id: uid(), stage: "Review", stageSetBy: "system", notes: "", review: {}, verified: {}, trial: {}, events: [{ at: item.createdAt, text: `Applied via ${item.source}` }] };
        syncStage(app);
        st.applicants.unshift(app);
      }
      try { localStorage.removeItem(INBOX_KEY); } catch { /* storage blocked */ }
      save(`${inbox.length} new application${inbox.length === 1 ? "" : "s"}`);
    }
    return st;
  }
  const scoreOf = (a) => scoreApplication(a, S().recruitingRules, S().applicants);
  function event(a, text) {
    a.events = [{ at: new Date().toISOString(), text }, ...(a.events || [])].slice(0, 40);
  }
  function syncStage(a) {
    if (a.stageSetBy !== "system") return;
    const next = suggestedStage(scoreApplication(a, S().recruitingRules, S().applicants || []), S().recruitingRules);
    if (next !== a.stage) { event(a, `Auto: ${a.stage} → ${next}`); a.stage = next; }
  }

  // ── list ─────────────────────────────────────────────────────────────────
  const rank = (s) => (s.knockouts.length ? 0 : s.review === null ? 1 : 2);
  function view() {
    const st = ensure();
    const all = st.applicants;
    const count = (s) => all.filter((a) => a.stage === s).length;
    const shown = all
      .filter((a) => (stageFilter === "All" ? true : stageFilter === "Active" ? ACTIVE_STAGES.includes(a.stage) : a.stage === stageFilter))
      .filter((a) => !search || `${a.name} ${a.telegram} ${a.country} ${a.ref}`.toLowerCase().includes(search.toLowerCase()))
      .map((a) => ({ a, s: scoreOf(a) }))
      // Graded first (their score is complete), then rules-only, then screened out.
      .sort((x, y) => rank(y.s) - rank(x.s) || y.s.total - x.s.total);
    const filters = ["Active", "Review", "Shortlist", "Interview", "Training", "Test", "Pool", "Trial", "Hired", "Screened out", "Rejected", "All"];
    const rows = shown.map(({ a, s }) => `<tr>
      <td>${s.knockouts.length ? pill("Screened out", "red") : pill(`${s.tier} · ${s.total}`, TIER_KIND[s.tier])}${isProposedRejection(a) ? '<small class="rec-sub red-text">confirm rejection</small>' : ""}</td>
      <td><button class="text-btn" data-action="applicant" data-id="${e(a.id)}"><span class="entity"><span class="avatar">${e(a.name.split(" ").slice(0, 2).map((x) => x[0]).join("").toUpperCase())}</span><span><strong>${e(a.name)}</strong><small>@${e(a.telegram)} · ${e([a.gender, a.age, a.country].filter(Boolean).join(" · "))}</small></span></span></button></td>
      <td>${e(a.role)}</td>
      <td>${pill(a.stage, STAGE_KIND[a.stage])}${a.stageSetBy === "system" && a.stage !== "Review" ? '<small class="rec-sub">auto</small>' : ""}${a.stage === "Pool" && a.poolCheck?.stale ? '<small class="rec-sub warning">no reply to pool check</small>' : ""}${live() && a.telegramChatId && !a.telegramOptOut ? '<small class="rec-sub">on bot</small>' : ""}</td>
      <td>${e(a.verified?.english || a.english || "—")}</td>
      <td>${e(String(a.verified?.wpm ?? a.wpm ?? "—"))}</td>
      <td>${e(a.shifts.map((x) => SHIFT_SHORT[x]).join(", "))}</td>
      <td>${e(a.source)}</td>
      <td>${s.knockouts.length ? `<span class="red-text">${s.knockouts.length} knockout${s.knockouts.length > 1 ? "s" : ""}</span>` : s.flags.length ? `<span class="warning">${s.flags.length} flag${s.flags.length > 1 ? "s" : ""}</span>` : '<span class="muted">Clean</span>'}</td>
      <td>${button("Open", "applicant", "text-btn", `data-id="${e(a.id)}"`)}</td></tr>`).join("");
    // One bar per group: how many applied (bar length) and what happened to them.
    const table = (title, key) => {
      const list = breakdown(all, key);
      const most = Math.max(1, ...list.map((g) => g.applied));
      const seg = (cls, n, of, label) => (n ? `<i class="${cls}" style="--w:${(n / of) * 100}%" title="${n} ${label}"></i>` : "");
      const rowsHtml = list.map((g) => {
        const sl = g.shortlisted - g.hired, other = Math.max(0, g.applied - g.shortlisted - g.screenedOut);
        return `<div class="mix-row"><div class="mix-name"><strong>${e(g.key)}</strong><small>${g.applied} applied</small></div>
          <div class="mix-track"><div class="mix-bar" style="--len:${(g.applied / most) * 100}%">${seg("hi", g.hired, g.applied, "hired")}${seg("sl", sl, g.applied, "shortlisted or further")}${seg("rv", other, g.applied, "in review or rejected")}${seg("ko", g.screenedOut, g.applied, "screened out")}</div></div>
          <div class="mix-stats"><span><b>${g.shortlistRate}%</b> shortlisted</span><span><b>${g.hired}</b> hired</span><span><b>${g.salesPerHour === null ? "—" : "$" + Number(g.salesPerHour).toFixed(2)}</b> trial $/h${g.trials ? ` (${g.trials})` : ""}</span></div></div>`;
      }).join("");
      return panel(title, key === "gender" ? "Reported only, never scored. Trial $/hour needs about 10 trials per group before a gap means anything." : "Which channels bring people who get shortlisted and hired.",
        list.length ? `<div class="panel-body"><div class="mix-legend"><span><i class="hi"></i>Hired</span><span><i class="sl"></i>Shortlisted+</span><span><i class="rv"></i>Review / rejected</span><span><i class="ko"></i>Screened out</span></div>${rowsHtml}</div>` : empty("No applications yet."));
    };
    return (
      header("Operator Recruiting", "Applicants are screened and scored before anyone reads them. A person grades the written answers and makes every hiring decision.",
        `${button(live() ? "Google Sheet · live" : "Connect Google Sheet", "live-connect", live() ? "secondary" : "subtle")}${live() ? button("Ask the pool", "rec-pool-call") : ""}<label class="sr-only" for="rec-source">Link source</label><select id="rec-source" data-rec="source">${SOURCES.map((s) => `<option ${s === linkSource ? "selected" : ""}>${e(s)}</option>`).join("")}</select>${button("Copy application link", "rec-copy-link")}${button("Screening rules", "rec-rules")}${button("Preview form", "rec-open-form", "primary")}`) +
      (live()
        ? `<div class="banner"><span class="badge-icon">△</span><div><strong>Live: applications come from the RTS Recruiting Google Sheet</strong><p>The application link is the public Google form. Grades, stages, trials and notes save back to the Sheet automatically, and the list refreshes every 2 minutes.</p></div></div>`
        : `<div class="banner"><span class="badge-icon">△</span><div><strong>Prototype: applications stay in this browser</strong><p>The form works end to end here, but submissions are saved only in the browser that submitted them. Connect the Google Sheet to collect real applications.</p></div></div>`) +
      `<div class="metrics">${metric("Applications", all.length, `${all.filter((a) => a.demo).length} demo`, "clients")}${metric("In pipeline", all.filter((a) => ACTIVE_STAGES.includes(a.stage)).length, `${count("Review")} waiting for review`, "pipeline")}${metric("Shortlist", count("Shortlist") + count("Interview"), `${count("Trial")} in paid trial`, "quality")}${metric("Hired", count("Hired"), `${count("Screened out")} screened out`, "pilot")}</div>` +
      funnelOverview(all) +
      `<div class="toolbar"><div class="tabs rec-tabs">${filters.map((f) => `<button data-action="rec-filter" data-id="${e(f)}" class="${f === stageFilter ? "active" : ""}" aria-pressed="${f === stageFilter}">${e(f)}${f !== "Active" && f !== "All" && count(f) ? ` · ${count(f)}` : ""}</button>`).join("")}</div><span class="spacer"></span><input class="input-search" data-rec="search" placeholder="Search name, Telegram, country, ref" value="${e(search)}" aria-label="Search applicants"></div>` +
      panel("Applicants", `${shown.length} shown · graded first, then by score`, shown.length ? `<div class="table-wrap"><table class="rec-table"><thead><tr><th>Score</th><th>Applicant</th><th>Role</th><th>Stage</th><th>English</th><th>WPM</th><th>Shifts</th><th>Source</th><th>Signals</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : empty("<strong>No applicants here</strong>Copy the application link and post it where you recruit.")) +
      `<div class="stack rec-gap">${funnelPanel(all)}<div class="mix-grid">${table("By source", "source")}${table("By gender", "gender")}</div></div>`
    );
  }

  // The whole funnel on one line: how many people reach each step, and where
  // the biggest drop is.
  function funnelOverview(all) {
    const steps = funnelSteps(all);
    let worst = null;
    steps.forEach((s, i) => {
      if (s.fromPrev === null || steps[i - 1].n === 0) return;
      if (!worst || s.fromPrev < worst.step.fromPrev) worst = { step: s, prev: steps[i - 1] };
    });
    if (worst && worst.step.fromPrev >= 100) worst = null;
    const sub = all.length
      ? `${all.length} applied, ${steps[steps.length - 1].n} hired.${worst ? ` Biggest drop: ${worst.prev.label} → ${worst.step.label} (${worst.step.fromPrev}% get through).` : ""}`
      : "No applications yet.";
    return panel("Hiring funnel", sub, `<div class="panel-body"><ol class="funnel">${steps.map((s, i) => `<li class="fstep ${worst && worst.step === s ? "worst" : ""}">
      <span class="fstep-label">${e(s.label)}</span>
      <span class="fstep-n">${s.n}</span>
      <span class="fstep-bar"><b style="--w:${s.ofApplied}%"></b></span>
      <span class="fstep-conv">${i === 0 ? "everyone who applied" : steps[i - 1].n === 0 ? "—" : `${s.fromPrev}% of previous step`}</span>
    </li>`).join("")}</ol><p class="funnel-note">Counted by each applicant's current stage. Rejected and withdrawn applicants count up to “Passed screening”.</p></div>`);
  }

  // Funnel health as cards: the number, its target range and a verdict.
  // Targets are starting points to recalibrate after about 50 decisions.
  function funnelPanel(all) {
    const h = funnelHealth(all, S().recruitingRules);
    const due = all.filter((a) => outcomesDue(a).length);
    const v = h.metrics.scoreValidity;
    const validity = v.n < 10
      ? `Needs 10 trials with sales logged (has ${v.n}) before it can tell whether the score predicts sales.`
      : v.r === null ? "Not enough variation in scores or sales yet."
      : v.r > 0.3 ? `Score vs trial sales per hour: r = ${v.r} across ${v.n} trials. The score predicts sales.`
      : v.r < 0.1 ? `Score vs trial sales per hour: r = ${v.r} across ${v.n} trials. The score isn’t predicting sales; reweight it.`
      : `Score vs trial sales per hour: r = ${v.r} across ${v.n} trials. Weak signal; keep logging trials.`;
    const CHIP = { ok: "On target", low: "Below target", high: "Above target", none: "No data yet" };
    const card = (c) => {
      const scale = c.unit === "h" ? 96 : 100;
      const pos = (x) => Math.max(0, Math.min(100, (x / scale) * 100));
      const lo = c.min ?? 0, hi = c.max ?? scale;
      return `<div class="hcard s-${c.status}">
        <div class="hcard-top"><span class="hcard-label">${e(c.label)}</span><span class="hchip">${CHIP[c.status]}</span></div>
        <div class="hcard-val">${c.value === null ? "—" : `${c.value}<small>${c.unit === "h" ? " h" : "%"}</small>`}${c.early ? '<span class="hearly">small sample</span>' : ""}</div>
        <div class="hgauge" aria-hidden="true"><i style="left:${pos(lo)}%;width:${pos(hi) - pos(lo)}%"></i>${c.value === null ? "" : `<b style="left:${pos(c.value)}%"></b>`}</div>
        <div class="hcard-foot"><span>${e(c.basis)}</span><span>Target ${e(c.target)}</span></div>
        ${c.hint ? `<p class="hcard-hint">${e(c.hint)}</p>` : ""}
      </div>`;
    };
    const summary = `${h.onTarget} on target · ${h.offTarget} off target · ${h.noData} waiting for data. Targets are starting points; recalibrate after about 50 decisions.`;
    return panel("Funnel health", summary,
      `<div class="panel-body"><div class="health-grid">${h.cards.map(card).join("")}</div>
      <div class="jp-ad health-notes"><p><strong>Does the score work?</strong> ${e(validity)}</p>${due.length ? `<p class="warning">Outcomes to log: ${due.map((a) => `<button class="text-btn" data-action="applicant" data-id="${e(a.id)}">${e(a.name)} (${outcomesDue(a).map((d) => d.slice(1) + " days").join(", ")})</button>`).join(" · ")}</p>` : ""}${h.metrics.pool ? `<p>${h.metrics.pool} in the talent pool, ready when RTS needs people.</p>` : ""}</div></div>`);
  }

  // ── detail ───────────────────────────────────────────────────────────────
  function bar(label, value, max, cls = "") {
    return `<div class="rec-bar"><span>${e(label)}</span><div class="progress ${cls}"><span style="width:${Math.min(100, (value / max) * 100)}%"></span></div><small>${value}/${max}</small></div>`;
  }
  function detail(id) {
    const a = S().applicants.find((x) => x.id === id);
    if (!a) return;
    openId = id;
    const s = scoreOf(a);
    const items = rubricItems(a);
    const g = a.review?.grades || {};
    const exp = EXPERIENCE.find((x) => x.id === a.experience)?.label || a.experience;
    const mgmt = MANAGEMENT.find(([k]) => k === a.management)?.[1];
    const sph = salesPerHour(a.trial);
    const notes = s.rules;
    const body = `
      <div class="rec-head">
        <div class="rec-score"><span class="number">${s.total}</span>${pill(...BAND_TEXT[s.band])}<small>Gate 1 score${s.review !== null ? ` · writing graded ${s.review}` : " · writing estimated"}</small></div>
        <div class="rec-who"><strong>@${e(a.telegram)}</strong>${a.discord ? ` · Discord ${e(a.discord)}` : ""}${a.whatsapp ? ` · ${e(a.whatsapp)}` : ""}${a.email ? ` · ${e(a.email)}` : ""}<small>${e([a.role, a.gender, a.age && `${a.age} yrs`, a.country, a.timezone, a.languages].filter(Boolean).join(" · "))}</small><small>${e(a.ref)} · ${pill(a.stage, STAGE_KIND[a.stage])}${a.stageSetBy === "system" ? " auto" : ""}${a.demo ? " · demo record" : ""}</small></div>
      </div>
      ${isProposedRejection(a) ? `<div class="banner"><span class="badge-icon">△</span><div><strong>Rejection proposed by the system: a person decides</strong><p>${e(a.stage === "Screened out" ? "It failed a requirement below." : "Its Gate 1 score is under " + S().recruitingRules.rejectBelow + ".")} Nothing has been sent to the applicant. Confirm to send the decline, or move it to Review.</p>${button("Confirm rejection", "rec-confirm-reject", "primary")} ${button("Move to Review instead", "rec-stage", "secondary", 'data-id="Review"')}</div></div>` : ""}
      ${a.chase?.noShowAt && ["Shortlist", "Interview", "Test"].includes(a.stage) ? `<div class="banner"><span class="badge-icon">△</span><div><strong>No reply 48 h after the invitation and a follow-up</strong><p>Reject with “Didn’t show up or reply” to close it, or keep waiting.</p></div></div>` : ""}
      ${s.floors.length ? `<div class="rec-list warning">${s.floors.map((f) => `<div>! ${e(f)}: held for review</div>`).join("")}</div>` : ""}
      <div class="rec-actions">${(NEXT[a.stage] || []).map((st) => {
        if (st === "Hired" && hireApprovals(a).length < 2) return button(`Hire needs 2 approvals (${hireApprovals(a).length}/2)`, "rec-noop", "secondary", "disabled");
        return button(st === "Rejected" ? "Reject" : `Move to ${st}`, "rec-stage", st === "Rejected" ? "secondary" : "primary", `data-id="${e(st)}"`);
      }).join("")}${Object.keys(MESSAGES).map((k) => button(`Copy ${k.toLowerCase()} message`, "rec-message", "subtle", `data-id="${k}"`)).join("")}</div>
      ${s.knockouts.length ? `<div class="rec-list red-text">${s.knockouts.map((k) => `<div>✕ ${e(k.reason)}</div>`).join("")}</div>` : ""}
      ${s.flags.length ? `<div class="rec-list warning">${s.flags.map((f) => `<div>! ${e(f)}</div>`).join("")}</div>` : ""}

      <h3 class="rec-h">Score breakdown</h3>
      ${Object.entries(s.rules.parts).map(([k, v]) => bar(PART_LABEL[k], v, s.rules.max[k])).join("")}
      ${items.map(([k, label]) => (g[k] !== undefined && g[k] !== "" ? bar(label, Number(g[k]), 10, "rec-review") : "")).join("")}

      ${phase2Panel(a)}
      ${zoomPanel(a)}
      ${["Training", "Test", "Trial", "Hired"].includes(a.stage) ? `<p class="rec-help"><strong>Training path:</strong> ${e(trainingPath(a).label)}</p>` : ""}
      ${a.stage === "Trial" ? hirePanel(a) : ""}

      <h3 class="rec-h">Writing review (optional)</h3>
      <p class="rec-help">0–10 each. Replaces the estimate in Gate 1 “English &amp; writing” (10 of 25 points). Use it for the 60–74 band, or when the AI is switched on to check its grades.</p>
      <form id="rec-review-form" class="form-grid">
        ${items.map(([k, label, hint]) => `<label class="field">${e(label)}<input name="${k}" type="number" min="0" max="10" step="1" inputmode="numeric" value="${e(g[k] ?? "")}" required><small>${e(hint)}</small></label>`).join("")}
        ${field("Reviewer", "reviewer", "text", a.review?.reviewer || "", 'required maxlength="60"')}
        <div class="field full"><button class="primary" type="submit">Save grades</button></div>
      </form>

      <h3 class="rec-h">Proof</h3>
      <p class="rec-help">Open their screenshots and record what they actually show. A claim above the screenshot is flagged, and the screenshot value is what gets scored.</p>
      <form id="rec-proof-form" class="form-grid">
        <label class="field">English (claimed ${e(a.english || "—")})<select name="english"><option value="">Not checked</option>${CEFR.map((l) => `<option ${a.verified?.english === l ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        ${field(`WPM (claimed ${a.wpm ?? "—"})`, "wpm", "number", a.verified?.wpm ?? "", 'min="0" max="250"')}
        ${field(`Accuracy % (claimed ${a.accuracy ?? "—"})`, "accuracy", "number", a.verified?.accuracy ?? "", 'min="0" max="100"')}
        ${field(`Mbps (claimed ${a.mbps ?? "—"})`, "mbps", "number", a.verified?.mbps ?? "", 'min="0"')}
        <label class="check-line field full"><input type="checkbox" name="workstation" ${a.verified?.workstation ? "checked" : ""}><span><strong>Workstation verified</strong><small>Seen on video or on the Zoom: computer, backup internet, quiet place.</small></span></label>
        <div class="field full"><small>${a.files?.length ? `Screenshots: ${a.files.map((f) => `<a class="red-text" href="${e(f.url)}" target="_blank" rel="noreferrer">${e(f.kind)} ↗</a>`).join(" · ")}` : `Screenshots attached: ${a.proofs.length ? e(a.proofs.join(", ")) : "none"}. In prototype mode the files themselves aren’t uploaded.`}${a.videoUrl ? ` · <a class="red-text" href="${e(a.videoUrl)}" target="_blank" rel="noreferrer">Workstation video ↗</a>` : ""}</small><button class="secondary" type="submit">Save proof check</button></div>
      </form>

      <h3 class="rec-h">Availability and experience</h3>
      <p>${e(a.shifts.map((x) => SHIFTS.find((s2) => s2.id === x)?.label).join(" · "))} · ${a.hoursPerWeek ?? "?"} h/week${a.startDate ? ` · from ${e(a.startDate)}` : ""}${a.expectedPay ? ` · expects $${a.expectedPay}/month` : ""}</p>
      <p>${e(label(DEVICES, a.deviceType))}${a.ramGb ? ` · ${a.ramGb} GB RAM` : a.deviceType && a.deviceType !== "Mac" ? " · RAM not given" : ""}</p>
      <p>${e(exp)}${a.platforms ? ` · ${e(a.platforms)}` : ""}${a.largestPageFans ? ` · biggest page ${Number(a.largestPageFans).toLocaleString()} fans` : ""}${a.weeklySales ? ` · claims $${a.weeklySales}/week` : ""}${a.background ? ` · ${e(label(BACKGROUNDS, a.background))}` : ""}${mgmt ? ` · ${e(mgmt)}` : ""}</p>
      <p class="muted">Effort: ${effortChars(a).toLocaleString()} characters written</p>
      ${a.summary ? `<p class="rec-answer">${e(a.summary)}</p>` : ""}

      <h3 class="rec-h">Written answers</h3>
      ${SCENARIOS.map((q) => `<div class="rec-qa"><strong>${e(q.title)}</strong><small>${e(q.prompt)}</small><p class="rec-answer">${e(a.answers.scenarios[q.id] || "—")}</p></div>`).join("")}
      <div class="rec-qa"><strong>Fan notes <span class="muted">· ${notes.notesCaptured.length}/${NOTE_FACTS.length} facts${notes.notesMissed.length ? ` · missed ${e(notes.notesMissed.join(", "))}` : ""}</span></strong><small>${e(NOTES_PROFILE)}</small><p class="rec-answer">${e(a.answers.notes || "—")}</p></div>
      <div class="rec-qa"><strong>Motivation</strong><p class="rec-answer">${e(a.answers.motivation || "—")}</p></div>
      ${TEAM_ROLES.includes(a.role) ? TEAM_QUESTIONS.map((q) => `<div class="rec-qa"><strong>${e(q.prompt)}</strong><p class="rec-answer">${e(a.answers.team?.[q.id] || "—")}</p></div>`).join("") : ""}
      <small>Pasted ${a.signals.pasteCount || 0}× · scenarios took ${Math.round((a.signals.scenarioSeconds || 0) / 60)} min · whole form ${Math.round((a.signals.totalSeconds || 0) / 60)} min</small>

      <h3 class="rec-h">Judgement choices</h3>
      ${JUDGEMENT.map((q) => { const c = q.options.find((o) => o.id === a.answers.judgement[q.id]); return `<div class="rec-qa"><small>${e(q.prompt)}</small><p class="${c?.knockout ? "red-text" : c?.points === 5 ? "positive" : "warning"}">${e(c?.text || "Not answered")} <span class="muted">(${c?.points ?? 0}/5)</span></p></div>`; }).join("")}

      <h3 class="rec-h">Test chat</h3>
      <p class="rec-help">A 20-minute live chat with five scenarios: cold opener, “too expensive”, “send it free”, re-engaging a quiet big spender, and a prohibited request. Pass is ${S().recruitingRules.testPassAt}. Failing the prohibited request fails the test whatever the total.</p>
      ${(() => { const t = testResult(a, S().recruitingRules); return t ? `<p class="${t.passed ? "positive" : "red-text"}">Test ${t.score}/100 · ${t.passed ? "passed" : t.policyFailed ? "failed on the prohibited request" : "below the pass mark"}</p>` : ""; })()}
      <form id="rec-test-form" class="form-grid">
        ${TEST_RUBRIC.map(([k, name, max]) => `<label class="field">${e(name)} (0–${max})<input name="${k}" type="number" min="0" max="${max}" step="1" inputmode="numeric" value="${e(a.test?.grades?.[k] ?? "")}" required></label>`).join("")}
        <div class="field full"><button class="secondary" type="submit">Save test</button></div>
      </form>

      ${a.stage === "Hired" || a.hiredAt ? `<h3 class="rec-h">Outcome after hire</h3>
      <p class="rec-help">Hired ${a.hiredAt ? e(new Date(a.hiredAt).toLocaleDateString()) : ""}. These outcomes are what tell us whether the score picks good operators.</p>
      <form id="rec-outcome-form" class="form-grid">
        ${["d30", "d60", "d90"].map((d) => `<label class="field">${d.slice(1)} days${outcomesDue(a).includes(d) ? ' <span class="warning">due</span>' : ""}<select name="${d}"><option value="">Not yet</option>${OUTCOMES.map(([k, l]) => `<option value="${k}" ${a.outcomes?.[d] === k ? "selected" : ""}>${e(l)}</option>`).join("")}</select></label>`).join("")}
        <div class="field full"><button class="secondary" type="submit">Save outcomes</button></div>
      </form>` : ""}
      ${a.decision?.reason ? `<p class="muted">Rejected: ${e(label(REJECT_REASONS, a.decision.reason))}${a.decision.note ? ` · ${e(a.decision.note)}` : ""}</p>` : ""}

      <h3 class="rec-h">Paid trial</h3>
      <p class="rec-help">5–7 days on a live page. Hire bar: sales per hour at or above ${S().recruitingRules.trialMinPerHour ? `$${S().recruitingRules.trialMinPerHour}` : "the median of past hires"}, and zero critical QC errors (a policy breach, a false promise, a prohibited request handled wrong).</p>
      ${(() => {
        const v = trialVerdict(a, S().applicants, S().recruitingRules);
        if (!v) return "";
        const head = v.meets === true ? '<strong class="positive">Meets the hire bar</strong>' : v.meets === false ? '<strong class="red-text">Below the hire bar</strong>' : '<strong class="warning">Can’t judge yet</strong>';
        return `<div class="rec-list"><div>${head} · $${v.perHour}/hour${v.ppvRate !== null ? ` · PPV unlock ${v.ppvRate}%` : ""}${v.attendance !== null ? ` · attendance ${v.attendance}%` : ""}</div>${v.blockers.map((b) => `<div class="red-text">✕ ${e(b)}</div>`).join("")}${v.warnings.map((w) => `<div class="warning">! ${e(w)}</div>`).join("")}</div>`;
      })()}
      <form id="rec-trial-form" class="form-grid">
        ${field("Hours", "hours", "number", a.trial?.hours ?? "", 'min="0" max="200" step="0.5"')}
        ${field("Sales (USD)", "sales", "number", a.trial?.sales ?? "", 'min="0" step="0.01"')}
        ${field("PPVs sent", "ppvSent", "number", a.trial?.ppvSent ?? "", 'min="0"')}
        ${field("PPVs bought", "ppvBought", "number", a.trial?.ppvBought ?? "", 'min="0"')}
        ${field("Shifts scheduled", "shiftsScheduled", "number", a.trial?.shiftsScheduled ?? "", 'min="0" max="30"')}
        ${field("Shifts attended", "shiftsAttended", "number", a.trial?.shiftsAttended ?? "", 'min="0" max="30"')}
        ${field("Critical QC errors", "criticalQc", "number", a.trial?.criticalQc ?? "", 'min="0" max="99"')}
        ${field("QA score (0–100)", "qa", "number", a.trial?.qa ?? "", 'min="0" max="100"')}
        ${field("Median reply (seconds)", "reply", "number", a.trial?.reply ?? "", 'min="0"')}
        <div class="field full">${sph !== null ? `<strong class="positive">$${sph} per hour</strong>` : ""}<button class="secondary" type="submit">Save trial</button></div>
      </form>

      ${telegramSection(a)}

      <h3 class="rec-h">Notes</h3>
      <form id="rec-notes-form" class="form-grid"><label class="field full"><span class="sr-only">Notes</span><textarea name="notes" rows="3" maxlength="2000">${e(a.notes || "")}</textarea></label><div class="field full"><button class="secondary" type="submit">Save notes</button></div></form>

      <h3 class="rec-h">History</h3>
      ${(a.events || []).map((ev) => `<small class="rec-event">${e(new Date(ev.at).toLocaleString())} · ${e(ev.text)}</small>`).join("") || "<small>No history yet.</small>"}
    `;
    modal(e(a.name), body);
    $("#modal").classList.add("wide");
  }

  // What the hiring bot knows about this applicant, and the interview time it reminds them of.
  function telegramSection(a) {
    if (!live()) return "";
    const bot = ctx.bot?.() || {};
    const status = !bot.connected ? '<span class="muted">The hiring bot isn’t connected yet (TELEGRAM_BOT_TOKEN in Script properties).</span>'
      : a.telegramOptOut ? '<span class="warning">Turned off updates (/stop). Message them by hand.</span>'
      : a.telegramChatId ? `<span class="positive">On the bot${a.telegramUser ? ` as @${e(a.telegramUser)}` : ""}.</span> Stage changes, the booking link and reminders go out automatically.`
      : '<span class="muted">Hasn’t tapped “Get updates on Telegram” yet. Use the copy buttons above to message them.</span>';
    const referrer = a.source === "Referral" && /^ref-OP-/i.test(a.campaign || "") ? a.campaign.slice(4).toUpperCase() : "";
    const ref = referrer ? S().applicants.find((x) => x.ref === referrer) : null;
    const local = a.interviewAt ? new Date(new Date(a.interviewAt).getTime() - new Date(a.interviewAt).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
    return `<h3 class="rec-h">Telegram</h3>
      <p>${status}</p>
      ${referrer ? `<p>Referred by ${ref ? `<button class="text-btn red-text" data-action="applicant" data-id="${e(ref.id)}">${e(ref.name)}</button>` : ""} <span class="muted">(${e(referrer)})</span></p>` : ""}
      ${["Shortlist", "Interview"].includes(a.stage) ? `<form id="rec-interview-form" class="form-grid">
        <label class="field">Interview time (your local time)<input name="interviewAt" type="datetime-local" value="${e(local)}"></label>
        <div class="field"><small>${bot.booking ? "If they book through the booking page, copy the time here." : "Add BOOKING_URL in Script properties to send a booking link."} The bot confirms it and reminds them a day and an hour before.</small><button class="secondary" type="submit">Save interview time</button></div>
      </form>` : ""}
      ${(a.botLog || []).length ? `<details><summary class="muted">Messages the bot sent (${a.botLog.length})</summary>${a.botLog.map((m) => `<small class="rec-event">${e(new Date(m.at).toLocaleString())} · ${e(m.text)}</small>`).join("")}</details>` : ""}`;
  }

  // Hire on demand: offer open spots to the best-matching active pool members.
  function poolCallForm() {
    const pool = S().applicants.filter((a) => a.stage === "Pool");
    const reachable = pool.filter((a) => a.telegramChatId && !a.telegramOptOut && !a.poolCheck?.stale).length;
    modal("Ask the pool", `<form id="rec-pool-form" class="form-grid">
      <p class="field full">${reachable} of ${pool.length} people in the pool are reachable on the bot. The best-scoring matches (up to 3× the spots) get an offer; the first to tap “I’m available” move to Interview and get the booking link. Everyone else is told the spots are filled.</p>
      <label class="field">Spots to fill<input name="count" type="number" min="1" max="50" value="1" required></label>
      <label class="field">Role<select name="role"><option value="">Any</option>${["Operator", ...TEAM_ROLES].map((r) => `<option>${e(r)}</option>`).join("")}</select></label>
      <div class="field full"><small>Shifts (leave empty for any; “Flexible” applicants match every shift)</small>${SHIFTS.filter((x) => x.id !== "FLEXIBLE").map((x) => `<label class="check-line"><input type="checkbox" name="shift_${x.id}"><span><strong>${e(x.label)}</strong><small>${e(x.detail)}</small></span></label>`).join("")}</div>
      <div class="field full"><button class="primary" type="submit" ${reachable ? "" : "disabled"}>Send the offer</button></div>
    </form>`);
  }

  // Gate 2: Phase 2 requirements (ID + NDA, responsiveness, checks).
  function phase2Panel(a) {
    if (!["Shortlist", "Interview"].includes(a.stage)) return "";
    const p = phase2Status(a);
    return `<h3 class="rec-h">Phase 2 · requirements</h3>
      <div class="rec-list">${p.items.map((i) => `<div class="${i.done ? "positive" : "muted"}">${i.done ? "✓" : "○"} ${e(i.label)}</div>`).join("")}</div>
      <p class="rec-help">${a.phase2?.responseHours !== undefined && a.phase2?.responseHours !== null ? `First reply ${a.phase2.responseHours} h after being shortlisted. ` : ""}${a.docs?.idUrl ? `ID: ${e(a.docs.idType)}, <a class="red-text" href="${e(a.docs.idUrl)}" target="_blank" rel="noreferrer">restricted file ↗</a> (opens only for the RTS account) · NDA signed “${e(a.docs.ndaSignature)}” ${e(new Date(a.docs.ndaAgreedAt).toLocaleDateString())}` : "The bot sends the restricted ID + NDA form automatically. Zoom times unlock when it’s done."}</p>`;
  }

  // Gate 3: the 45-minute Zoom scorecard.
  function zoomPanel(a) {
    if (!["Interview", "Training", "Pool"].includes(a.stage) && !a.zoom) return "";
    const z = zoomResult(a, S().recruitingRules);
    const g = a.zoom?.grades || {};
    const flags = a.zoom?.flags || [];
    const bandText = { approve: ["Approve → Training", "positive"], conditional: ["Conditional → Training with conditions", "warning"], reserve: ["Reserve / reject", "red-text"] };
    return `<h3 class="rec-h">Zoom interview · Gate 3</h3>
      <p class="rec-help">${e(ZOOM_RUN_SHEET)}. Score what you observe; nervousness is not a red flag. 80+ approve, 65–79 conditional, else reserve. Fraud or falsified results: reject at any stage.</p>
      ${z ? `<p class="${bandText[z.band][1]}"><strong>${z.score}/100 · ${bandText[z.band][0]}</strong></p>` : ""}
      <form id="rec-zoom-form" class="form-grid">
        ${ZOOM_RUBRIC.map(([k, name, max]) => `<label class="field">${e(name)} (0–${max})<input name="${k}" type="number" min="0" max="${max}" step="1" inputmode="numeric" value="${e(g[k] ?? "")}" required></label>`).join("")}
        <div class="field full"><small>Green flags</small>${ZOOM_FLAGS.green.map((f) => `<label class="check-line"><input type="checkbox" name="flag:${e(f)}" ${flags.includes(f) ? "checked" : ""}><span><strong class="positive">✓ ${e(f)}</strong></span></label>`).join("")}</div>
        <div class="field full"><small>Red flags</small>${ZOOM_FLAGS.red.map((f) => `<label class="check-line"><input type="checkbox" name="flag:${e(f)}" ${flags.includes(f) ? "checked" : ""}><span><strong class="red-text">✕ ${e(f)}</strong></span></label>`).join("")}</div>
        ${field("Interviewer", "by", "text", a.zoom?.by || "", 'required maxlength="60"')}
        <label class="field full">Notes<textarea name="notes" rows="2" maxlength="1000">${e(a.zoom?.notes || "")}</textarea></label>
        <div class="field full"><button class="secondary" type="submit">Save Zoom scorecard</button></div>
      </form>`;
  }

  // Gate 4 ends with both partners approving.
  function hirePanel(a) {
    const approvals = a.hireApprovals || [];
    return `<h3 class="rec-h">Hire approval · Gate 4</h3>
      <p class="rec-help">Final test and supervised trial done? Both partners approve before the hire. ${approvals.length ? `Approved by ${e(approvals.map((x) => x.by).join(" and "))}.` : "No approvals yet."}</p>
      <form id="rec-approve-form" class="form-grid">${field("Your name", "by", "text", "", 'required maxlength="60"')}<div class="field"><button class="secondary" type="submit">Approve this hire</button></div></form>`;
  }

  function moveTo(a, stage, extra = {}) {
    const now = new Date().toISOString();
    event(a, `${a.stage} → ${stage}${extra.reason ? ` (${label(REJECT_REASONS, extra.reason)})` : ""}`);
    a.stage = stage; a.stageSetBy = "person";
    a.firstActionAt ??= now;
    if (stage === "Hired") a.hiredAt ??= now;
    if (["Rejected", "Hired", "Withdrawn", "Pool"].includes(stage)) a.decision = { stage, at: now, ...extra };
    log(`Recruiting: ${a.name} moved to ${stage}`); save(`Moved to ${stage}`); render(); detail(a.id);
  }

  // Every rejection records why, so rejection reasons can be counted later.
  function rejectForm(a, preset = "") {
    modal(`Reject ${e(a.name)}`, `<form id="rec-reject-form" class="form-grid">
      <label class="field full">Reason<select name="reason" required><option value="">Select…</option>${REJECT_REASONS.map(([k, l]) => `<option value="${k}" ${k === preset ? "selected" : ""}>${e(l)}</option>`).join("")}</select></label>
      <label class="field full">Note (optional)<textarea name="note" rows="2" maxlength="300"></textarea></label>
      <div class="field full"><button class="primary" type="submit">Reject</button></div></form>`);
  }

  function rulesForm() {
    const r = S().recruitingRules;
    modal("Screening rules", `<form id="rec-rules-form" class="form-grid">
      <p class="field full">Mission Plan standards. Failing one proposes Screened out; a person confirms every rejection. Changes re-sort every application the system is still managing.</p>
      ${field("Minimum age (18 or over)", "minAge", "number", r.minAge, 'min="18" max="99" required')}
      <label class="field">Minimum English<select name="minEnglish">${CEFR.map((l) => `<option ${l === r.minEnglish ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      ${field("Minimum typing (WPM)", "minWpm", "number", r.minWpm, 'min="0" max="200" required')}
      ${field("Minimum typing accuracy (%)", "minAccuracy", "number", r.minAccuracy, 'min="0" max="100" required')}
      ${field("Minimum internet (Mbps)", "minMbps", "number", r.minMbps, 'min="0" required')}
      ${field("Minimum RAM (GB)", "minRamGb", "number", r.minRamGb, 'min="0" required')}
      ${field("Minimum hours a week (0 = off)", "minHours", "number", r.minHours, 'min="0" max="100" required')}
      ${field("Pay band mid, USD/month (0 = not set)", "payBandMid", "number", r.payBandMid, 'min="0" required')}
      ${field("Pay band max, USD/month (0 = not set)", "payBandMax", "number", r.payBandMax, 'min="0" required')}
      ${field("Test chat pass mark", "testPassAt", "number", r.testPassAt, 'min="0" max="100" required')}
      ${field("Trial hire bar ($ sales per hour, 0 = median of past hires)", "trialMinPerHour", "number", r.trialMinPerHour, 'min="0" step="0.5" required')}
      ${field("Gate 1 pass (shortlist) at", "shortlistAt", "number", r.shortlistAt, 'min="0" max="100" required')}
      ${field("Propose rejection below (a person confirms)", "rejectBelow", "number", r.rejectBelow, 'min="0" max="100" required')}
      ${field("Zoom approve at", "zoomApproveAt", "number", r.zoomApproveAt, 'min="0" max="100" required')}
      ${field("Zoom conditional at", "zoomConditionalAt", "number", r.zoomConditionalAt, 'min="0" max="100" required')}
      <label class="check-line field full"><input type="checkbox" name="requireBackupInternet" ${r.requireBackupInternet ? "checked" : ""}><span><strong>Require backup internet</strong></span></label>
      <label class="check-line field full"><input type="checkbox" name="requireEnglishProof" ${r.requireEnglishProof ? "checked" : ""}><span><strong>Require an English test screenshot</strong></span></label>
      <label class="check-line field full"><input type="checkbox" name="open" ${r.open ? "checked" : ""}><span><strong>Accepting applications</strong><small>When off, the form shows that applications are closed.</small></span></label>
      <div class="field full"><small>Priority shift (earns availability points)</small>${SHIFTS.map((sh) => `<label class="check-line"><input type="checkbox" name="priority_${sh.id}" ${r.priorityShifts.includes(sh.id) ? "checked" : ""}><span><strong>${e(sh.label)}</strong><small>${e(sh.detail)}</small></span></label>`).join("")}</div>
      <div class="field full"><button class="primary" type="submit">Save rules</button></div></form>`);
  }

  function copy(text, done) {
    const fallback = () => { modal("Copy", `<label class="field full">Select and copy<textarea rows="4" readonly>${e(text)}</textarea></label>`); $("#modal textarea")?.select(); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toast(done), fallback);
    else fallback();
  }
  const formLink = () => {
    const liveUrl = ctx.formUrl?.();
    const url = liveUrl ? new URL(liveUrl) : new URL("apply.html", location.href);
    url.searchParams.set("src", linkSource);
    return url.href;
  };

  // ── handlers (return true when handled) ─────────────────────────────────
  function onClick(action, id) {
    if (action === "applicant") { detail(id); return true; }
    if (action === "rec-filter") { stageFilter = id; render(); return true; }
    if (action === "rec-rules") { rulesForm(); return true; }
    if (action === "rec-pool-call") { poolCallForm(); return true; }
    if (action === "rec-copy-link") { copy(formLink(), "Application link copied"); return true; }
    if (action === "rec-open-form") { window.open(formLink(), "_blank", "noopener"); return true; }
    const a = S().applicants?.find((x) => x.id === openId);
    if (action === "rec-confirm-reject" && a) { rejectForm(a, a.stage === "Screened out" ? "KNOCKOUT" : "LOW_SCORE"); return true; }
    if (action === "rec-noop") return true;
    if (action === "rec-stage" && a) {
      if (id === "Rejected") { rejectForm(a); return true; }
      moveTo(a, id);
      return true;
    }
    if (action === "rec-message" && a) { copy(MESSAGES[id](a), `${id} message copied`); return true; }
    return false;
  }
  function onInput(el) {
    if (el.dataset.rec === "search") {
      search = el.value; render();
      const box = $('[data-rec="search"]'); box?.focus(); box?.setSelectionRange(search.length, search.length);
      return true;
    }
    return false;
  }
  function onChange(el) {
    if (el.dataset.rec === "source") { linkSource = el.value; return true; }
    return false;
  }
  function onSubmit(form, data) {
    const st = S();
    if (form.id === "rec-rules-form") {
      st.recruitingRules = mergeRules({
        ...st.recruitingRules,
        minAge: Number(data.minAge), minEnglish: data.minEnglish, minWpm: Number(data.minWpm), minAccuracy: Number(data.minAccuracy), minMbps: Number(data.minMbps),
        zoomApproveAt: Number(data.zoomApproveAt), zoomConditionalAt: Number(data.zoomConditionalAt), requireBackupInternet: Boolean(data.requireBackupInternet),
        minRamGb: Number(data.minRamGb), minHours: Number(data.minHours), payBandMid: Number(data.payBandMid), payBandMax: Number(data.payBandMax), testPassAt: Number(data.testPassAt), trialMinPerHour: Number(data.trialMinPerHour),
        shortlistAt: Number(data.shortlistAt), rejectBelow: Number(data.rejectBelow),
        requireEnglishProof: Boolean(data.requireEnglishProof), open: Boolean(data.open),
        priorityShifts: SHIFTS.filter((sh) => data[`priority_${sh.id}`]).map((sh) => sh.id),
      });
      st.applicants.forEach(syncStage);
      try { localStorage.setItem(`${INBOX_KEY}:open`, st.recruitingRules.open ? "1" : "0"); } catch { /* storage blocked */ }
      log("Recruiting: screening rules updated"); save("Screening rules saved"); $("#modal").close(); render();
      return true;
    }
    if (form.id === "rec-pool-form") {
      const input = { count: Number(data.count) || 1, role: data.role || "", shifts: SHIFTS.filter((x) => data[`shift_${x.id}`]).map((x) => x.id) };
      $("#modal").close();
      toast("Sending the offer…");
      Promise.resolve(ctx.poolCall?.(input)).then((res) => {
        if (!res) return;
        toast(res.call.invited ? `Offer sent to ${res.call.invited} ${res.call.invited === 1 ? "person" : "people"}. You’ll get a Telegram alert as spots fill.` : "Nobody in the pool matches those shifts and is on the bot.");
      }).catch((err) => toast(`Not sent: ${err.message}`));
      return true;
    }
    const a = st.applicants?.find((x) => x.id === openId);
    if (!a || !form.id.startsWith("rec-")) return false;
    if (form.id === "rec-interview-form") {
      const t = data.interviewAt ? new Date(data.interviewAt) : null;
      if (t && (Number.isNaN(t.getTime()) || t.getTime() < Date.now())) { toast("Pick a time in the future."); return true; }
      a.interviewAt = t ? t.toISOString() : "";
      event(a, t ? `Interview set for ${t.toLocaleString()}` : "Interview time cleared");
      save(t ? "Interview time saved. The bot will confirm it." : "Interview time cleared");
    }
    if (form.id === "rec-reject-form") {
      if (!REJECT_REASONS.some(([k]) => k === data.reason)) { toast("Choose a reason."); return true; }
      $("#modal").close();
      moveTo(a, "Rejected", { reason: data.reason, note: String(data.note || "").trim().slice(0, 300) });
      return true;
    }
    if (form.id === "rec-zoom-form") {
      const grades = Object.fromEntries(ZOOM_RUBRIC.map(([k, , max]) => [k, Math.max(0, Math.min(max, Math.round(Number(data[k]))))]));
      if (Object.values(grades).some((v) => !Number.isFinite(v))) { toast("Score every part of the interview."); return true; }
      const flags = [...ZOOM_FLAGS.green, ...ZOOM_FLAGS.red].filter((f) => data[`flag:${f}`]);
      a.zoom = { grades, flags, by: String(data.by || "").trim().slice(0, 60), notes: String(data.notes || "").slice(0, 1000), at: new Date().toISOString() };
      const z = zoomResult(a, st.recruitingRules);
      event(a, `Zoom: ${z.score}/100 (${z.band}) by ${a.zoom.by}`);
      save(`Zoom scorecard saved: ${z.band}`);
    }
    if (form.id === "rec-approve-form") {
      const by = String(data.by || "").trim().slice(0, 60);
      if (!by) { toast("Enter your name."); return true; }
      a.hireApprovals = [...(a.hireApprovals || []).filter((x) => x.by.toLowerCase() !== by.toLowerCase()), { by, at: new Date().toISOString() }];
      event(a, `Hire approved by ${by}`);
      save(hireApprovals(a).length >= 2 ? "Both approvals in: you can move to Hired" : "Approval saved: one more partner needed");
    }
    if (form.id === "rec-test-form") {
      const grades = Object.fromEntries(TEST_RUBRIC.map(([k, , max]) => [k, Math.max(0, Math.min(max, Math.round(Number(data[k]))))]));
      if (Object.values(grades).some((v) => !Number.isFinite(v))) { toast("Score every part of the test."); return true; }
      a.test = { grades, at: new Date().toISOString() };
      a.firstActionAt ??= a.test.at;
      const t = testResult(a, st.recruitingRules);
      event(a, `Test chat: ${t.score}/100 (${t.passed ? "passed" : "failed"})`);
      save(t.passed ? "Test passed" : "Test saved: not passed");
    }
    if (form.id === "rec-outcome-form") {
      a.outcomes = Object.fromEntries(["d30", "d60", "d90"].map((d) => [d, OUTCOMES.some(([k]) => k === data[d]) ? data[d] : ""]));
      event(a, "Outcomes updated");
      save("Outcomes saved");
    }
    if (form.id === "rec-review-form") {
      const grades = Object.fromEntries(rubricItems(a).map(([k]) => [k, Math.max(0, Math.min(10, Math.round(Number(data[k]))))]));
      if (Object.values(grades).some((v) => !Number.isFinite(v))) { toast("Enter a grade from 0 to 10 for every item."); return true; }
      a.review = { grades, reviewer: String(data.reviewer || "").trim().slice(0, 60), at: new Date().toISOString() };
      a.firstActionAt ??= a.review.at;
      event(a, `Graded by ${a.review.reviewer}: ${scoreOf(a).review}/100`);
      syncStage(a);
      log(`Recruiting: graded ${a.name}`); save("Grades saved");
    }
    if (form.id === "rec-proof-form") {
      const n = (v) => (v === "" || v === undefined ? undefined : Number(v));
      a.verified = { english: data.english || undefined, wpm: n(data.wpm), accuracy: n(data.accuracy), mbps: n(data.mbps), workstation: Boolean(data.workstation) };
      event(a, "Proof screenshots checked");
      syncStage(a);
      save("Proof check saved");
    }
    if (form.id === "rec-trial-form") {
      const opt = (k) => (data[k] === "" || data[k] === undefined ? undefined : Math.max(0, Number(data[k]) || 0));
      a.trial = {
        hours: Number(data.hours) || 0, sales: Number(data.sales) || 0, qa: opt("qa"), reply: opt("reply"),
        ppvSent: opt("ppvSent"), ppvBought: opt("ppvBought"), shiftsScheduled: opt("shiftsScheduled"), shiftsAttended: opt("shiftsAttended"), criticalQc: opt("criticalQc"),
      };
      const v = trialVerdict(a, st.applicants, st.recruitingRules);
      event(a, `Trial: ${a.trial.hours}h, $${a.trial.sales}${v ? ` ($${v.perHour}/h${v.meets === true ? ", meets the hire bar" : v.meets === false ? ", below the hire bar" : ""})` : ""}`);
      save("Trial saved");
    }
    if (form.id === "rec-notes-form") { a.notes = String(data.notes || "").slice(0, 2000); save("Notes saved"); }
    render(); detail(a.id);
    return true;
  }

  return { view, onClick, onInput, onChange, onSubmit, ensure, search: () => (S().applicants || []).map((a) => ({ id: a.id, label: a.name, type: "Applicant" })) };
}

export { STAGES };
