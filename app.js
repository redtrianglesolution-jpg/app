import {
  STAGES,
  escapeHTML as e,
  economics,
  coverage,
  totals,
  cashFlow,
  nextMonthlyDue,
} from "./core.js";
import { rankClients, daysSince } from "./clients-core.js";
import { createRecruiting } from "./recruiting-view.js";
import { createJobs } from "./jobs-view.js";
import { createSync } from "./sync.js";
import { createDataSync } from "./data-sync.js";
import { createAlerts } from "./alerts-view.js";
import { createDocs } from "./docs-view.js";
import { createAccount } from "./account-view.js";
import { homePage, roleLabel } from "./access-core.js";
import { billDraft, billSummary, looksLogged } from "./billing-inbox.js";
import { clientMargin, dueNext, emptyKit, expensesCsv, groupTemplates, monthlySpend, move, needsReview } from "./finance-kit.js";
const KEY = "rts-inhouse-prototype-v1";
const icons = {
  overview:
    '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  clients:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  pipeline:
    '<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="10" rx="1"/><rect x="17" y="4" width="4" height="13" rx="1"/>',
  coverage:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18m-13 4h2m4 0h2"/>',
  calendar:
    '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zm0 9h6m-6 4h4"/>',
  quality: '<path d="m12 3 8 4v5c0 5-8 9-8 9s-8-4-8-9V7zm-4 9 3 3 5-6"/>',
  finance: '<path d="M3 3v18h18M7 15l4-5 4 3 5-8"/>',
  pilot:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  "job-posts":
    '<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
  recruiting:
    '<circle cx="10" cy="8" r="4"/><path d="M3 21v-1a6 6 0 0 1 9.5-4.9M16 15l2 2 4-4"/>',
  settings:
    '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
  alerts:
    '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zm13-3a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14"/>',
  documents:
    '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14a6.5 6.5 0 0 1 3 6"/>',
  "shadow-management": '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  "shadow-training": '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
};
const icon = (n) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${icons[n] || icons.overview}</svg>`;
const nav = [
  ["overview", "Overview"],
  ["clients", "Client Records"],
  ["coverage", "Shift coverage"],
  ["calendar", "Calendar"],
  ["alerts", "Team Alerts"],
  ["documents", "Documents"],
  ["finance", "Finance"],
  ["team", "Team Management"],
  ["recruiting", "Operator Recruiting"],
  ["job-posts", "Job Posts"],
  ["shadow-management", "Shadow Management"],
  ["shadow-training", "Shadow Training"],
  ["settings", "Settings"],
];
const uid = () =>
  globalThis.crypto?.randomUUID?.() ||
  Date.now().toString(36) + Math.random().toString(36).slice(2);
function seed() {
  return {
    version: 1,
    clients: [
      {
        id: "c1",
        monthlyValue: 6000,
        onboardedAt: "2026-09-14",
        name: "Meridian Agency",
        type: "Agency",
        owner: "Partner contact",
        stage: "Paying",
        creators: 2,
        checks: [true, true, true, true],
        note: "Fictional pilot agency. Weekly operational review.",
      },
      {
        id: "c2",
        monthlyValue: 3500,
        onboardedAt: "2026-11-03",
        name: "Studio North",
        type: "Agency",
        owner: "Partner contact",
        stage: "Signed",
        creators: 1,
        checks: [true, true, false, false],
        note: "Fictional client. Confirm service hours and relief before launch.",
      },
      {
        id: "c3",
        monthlyValue: 1200,
        onboardedAt: "2026-11-20",
        name: "Creator Amber",
        type: "Creator",
        owner: "Pilot contact",
        stage: "Proposal",
        creators: 1,
        checks: [true, false, false, false],
        note: "Fictional creator. Dossier and fee definitions pending.",
      },
      {
        id: "c4",
        monthlyValue: 8000,
        onboardedAt: "2026-11-27",
        name: "Atlas Collective",
        type: "Agency",
        owner: "Partner contact",
        stage: "Qualified",
        creators: 3,
        checks: [false, false, false, false],
        note: "Fictional prospect. Validate workload before capacity commitment.",
      },
      {
        id: "c5",
        monthlyValue: 2500,
        onboardedAt: "2026-12-01",
        name: "Eastline Studio",
        type: "Agency",
        owner: "Partner contact",
        stage: "Introduction",
        creators: 2,
        checks: [false, false, false, false],
        note: "Fictional introduction. Qualification not completed.",
      },
    ],
    tasks: [
      {
        id: "t1",
        title: "Confirm Sunday relief coverage",
        owner: "Operations lead",
        due: "Before pilot launch",
        priority: "High",
        done: false,
      },
      {
        id: "t2",
        title: "Approve Studio North creator dossier",
        owner: "Client lead",
        due: "Before account access",
        priority: "High",
        done: false,
      },
      {
        id: "t3",
        title: "Prepare first weekly client report",
        owner: "Operations lead",
        due: "At pilot week close",
        priority: "Normal",
        done: false,
      },
      {
        id: "t4",
        title: "Document handover completion evidence",
        owner: "Shift lead",
        due: "Before next shift",
        priority: "Normal",
        done: true,
      },
    ],
    qa: [
      {
        id: "q1",
        title: "Fulfilment deadline missing from handover",
        client: "Meridian Agency",
        severity: "High",
        owner: "QA reviewer",
        note: "Add an accountable owner and agreed deadline before closing the handover.",
        status: "Open",
      },
      {
        id: "q2",
        title: "Creator boundary acknowledgement needed",
        client: "Studio North",
        severity: "High",
        owner: "Operations lead",
        note: "Operator acknowledgement is required before account access.",
        status: "Open",
      },
      {
        id: "q3",
        title: "Weekly review completed",
        client: "Meridian Agency",
        severity: "Normal",
        owner: "QA reviewer",
        note: "Demo review. Required handover fields verified.",
        status: "Resolved",
      },
    ],
    pilot: [
      {
        id: "p1",
        title: "Creator authorization documented",
        owner: "Client lead",
        done: true,
      },
      {
        id: "p2",
        title: "Eligible sales and billing terms agreed",
        owner: "Partners",
        done: false,
      },
      {
        id: "p3",
        title: "Operators certified against approved dossier",
        owner: "Operations lead",
        done: true,
      },
      {
        id: "p4",
        title: "Relief, breaks and escalation coverage agreed",
        owner: "Operations lead",
        done: false,
      },
      {
        id: "p5",
        title: "Access, retention and offboarding approved",
        owner: "Partners",
        done: false,
      },
      {
        id: "p6",
        title: "Pilot success criteria and review date agreed",
        owner: "Partners",
        done: false,
      },
    ],
    shifts: [
      {
        id: "s1",
        operator: "Demo operator A",
        days: 6,
        hoursPerDay: 8,
        hours: 48,
      },
      {
        id: "s2",
        operator: "Demo operator B",
        days: 6,
        hoursPerDay: 8,
        hours: 48,
      },
      { id: "s3", operator: "Demo lead", days: 6, hoursPerDay: 8, hours: 48 },
    ],
    cashTransactions: [],
    recurringExpenses: [],
    ledger: [{ id: "l1", sales: 48000, fees: 12000, cost: 7200, cash: 8500 }],
    scenario: { sales: "", rate: "", labour: "", delivery: "" },
    activity: [],
    ...seedStaffing(),
  };
}
let state;
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  state = saved?.version === 1 && Array.isArray(saved.clients) ? saved : seed();
} catch {
  state = seed();
}
const staffingDefaults = seedStaffing();
state.cashTransactions ??= [];
// Older saved workspaces: give the demo clients their value and onboarding date.
{
  const demo = Object.fromEntries(seed().clients.map((c) => [c.id, c]));
  for (const c of state.clients) {
    c.monthlyValue ??= demo[c.id]?.monthlyValue ?? 0;
    c.onboardedAt ??= demo[c.id]?.onboardedAt ?? "";
  }
}
state.recurringExpenses ??= [];
let expenseFilter = "all";
state.team ??= staffingDefaults.team;
state.shadowSessions ??= staffingDefaults.shadowSessions;
let route = "overview",
  query = "",
  filter = "All",
  chartMode = "week",
  toastTimer;
let clientView = "directory";
let clientRank = "worth"; // worth | newest
let calendarDate = todayInBangkok();
let calendarMonth = calendarDate.slice(0, 7);
const $ = (s) => document.querySelector(s),
  money = (v) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(v),
  pill = (s, kind = "") => `<span class="pill ${kind}">${e(s)}</span>`,
  stagePill = (s) =>
    pill(s, s === "Paying" ? "green" : s === "Signed" ? "amber" : ""),
  initials = (n) =>
    e(
      n
        .split(" ")
        .slice(0, 2)
        .map((x) => x[0])
        .join(""),
    );
// Set once the Google Sheet connection exists (below the views).
let sync;
// Set once the RTS data server connection exists (below the views).
let dataSync;
function persistLocal() {
  // While connected, applicant records live in the Google Sheet, not here.
  const local = sync?.isLive() ? { ...state, applicants: [] } : state;
  localStorage.setItem(KEY, JSON.stringify(local));
}
function save(message) {
  try {
    persistLocal();
    sync?.schedule();
    dataSync?.schedule();
    if (message) toast(message);
  } catch {
    toast("Storage unavailable. Export your changes before leaving.");
  }
}
function toast(msg) {
  $(".toast").textContent = msg;
  $(".toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $(".toast").classList.remove("visible"), 3500);
}
function log(text) {
  state.activity.unshift({ text, at: new Date().toISOString() });
  state.activity = state.activity.slice(0, 30);
}
function go(id) {
  location.hash = id;
}
function button(text, action, cls = "secondary", extra = "") {
  return `<button class="${cls}" data-action="${action}" ${extra}>${text}</button>`;
}
function header(title, desc, action = "") {
  return `<div class="page-head"><div><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ""}</div><div class="head-actions">${action}</div></div>`;
}
function metric(label, value, note, ico = "finance") {
  return `<div class="metric"><div class="metric-label">${label}${icon(ico)}</div><div class="number">${value}</div><div class="metric-note">${note}</div></div>`;
}
function panel(title, sub, body, action = "") {
  return `<section class="panel"><div class="panel-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${action}</div>${body}</section>`;
}
function empty(text) {
  return `<div class="empty">${text}</div>`;
}
function checkItem(t, kind) {
  return `<label class="check-line ${t.done ? "done" : ""}"><input type="checkbox" data-check="${kind}" data-id="${e(t.id)}" ${t.done ? "checked" : ""}><span><strong>${e(t.title)}</strong><small>${e(t.owner)}${t.due ? " · " + e(t.due) : ""}</small></span>${t.priority === "High" ? pill("Priority", "red") : ""}</label>`;
}
const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
function clientFace(c, cls = "") {
  return PHOTO_RE.test(c.photo || "")
    ? `<span class="race-face ${cls}"><img src="${c.photo}" alt="" loading="lazy"></span>`
    : `<span class="race-face ${cls}">${initials(c.name)}</span>`;
}
const shortDate = (d) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: d.slice(0, 4) === todayInBangkok().slice(0, 4) ? undefined : "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
function ago(days) {
  if (days === null) return "Not set";
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 60) return `${days} days ago`;
  return `${Math.round(days / 30)} months ago`;
}
function rankToggle() {
  return `<div class="tabs race-sort" aria-label="Rank clients by">${[["worth", "Worth"], ["newest", "Newest"]]
    .map(([id, label]) => button(label, "client-rank", clientRank === id ? "active" : "", `data-id="${id}" aria-pressed="${clientRank === id}"`))
    .join("")}</div>`;
}
// The client leaderboard: a timing tower ranked by monthly value or by how
// recently each client was onboarded.
function clientBoard(clients, limit = Infinity) {
  const today = todayInBangkok();
  const rows = rankClients(clients, clientRank).slice(0, limit);
  if (!rows.length) return "";
  return `<div class="race ${clientRank === "newest" ? "by-newest" : "by-worth"}" role="table" aria-label="Clients ranked by ${clientRank === "newest" ? "newest onboarding" : "monthly value"}">
    <div class="race-head" role="row"><span role="columnheader">Pos</span><span role="columnheader">Client</span><span role="columnheader">Stage</span><span role="columnheader">Monthly value</span><span role="columnheader">Onboarded</span><span role="columnheader">Setup</span><span></span></div>
    ${rows
      .map(({ client: c, rank, value, share, relative }) => {
        const days = daysSince(c.onboardedAt, today);
        const fresh = days !== null && days >= 0 && days <= 14;
        const done = c.checks.filter(Boolean).length;
        return `<div class="race-row ${rank <= 3 ? `p${rank}` : ""}" role="row" style="--i:${rank - 1}">
        <span class="race-pos" role="cell" aria-label="Position ${rank}"><small>P</small>${rank}</span>
        <button class="race-who" role="cell" data-action="client" data-id="${e(c.id)}">${clientFace(c)}<span><strong>${e(c.name)}</strong><small>${e(c.type)} · ${c.creators} creator${c.creators !== 1 ? "s" : ""} · ${e(c.owner)}</small></span></button>
        <span class="race-stage" role="cell">${stagePill(c.stage)}</span>
        <span class="race-worth" role="cell"><span class="race-amount"><strong>${money(value)}</strong><small>/mo${value ? ` · ${Math.round(share * 100)}%` : ""}</small></span><i class="race-bar" aria-hidden="true"><b style="--w:${(relative * 100).toFixed(1)}%"></b></i></span>
        <span class="race-since" role="cell"><strong>${c.onboardedAt ? shortDate(c.onboardedAt) : "—"}</strong><small>${fresh ? '<em class="race-new">New</em> ' : ""}${ago(days)}</small></span>
        <span class="race-steps" role="cell" aria-label="Onboarding ${done} of 4">${c.checks.map((x) => `<i class="${x ? "on" : ""}"></i>`).join("")}<small>${done}/4</small></span>
        <span role="cell">${button("Open", "client", "text-btn", `data-id="${e(c.id)}"`)}</span>
      </div>`;
      })
      .join("")}
  </div>`;
}
function overview() {
  const ledger = totals(state.ledger);
  const { moneyIn } = cashFlow(state.ledger, state.cashTransactions);
  const paying = state.clients.filter(
    (client) => client.stage === "Paying",
  ).length;
  const openTasks = state.tasks.filter((task) => !task.done);
  const pendingReviews = state.shadowSessions.filter(
    (session) => session.observation && !session.outcome,
  ).length;
  const actions = [
    [
      pendingReviews,
      "shadow sessions awaiting review",
      "Review sessions",
      "shadow-training",
    ],
    [openTasks.length, "open tasks", "Open calendar", "calendar"],
  ].filter(([count]) => count > 0);

  return (
    header("Overview", "", button("＋ Add client", "new-client", "primary")) +
    `<div class="metrics">${metric("RTS fee revenue", money(ledger.fees), "USD")}${metric("Money in", money(moneyIn), "USD")}${metric("Contribution profit", money(ledger.fees - ledger.cost), "Before overhead and tax")}${metric("Paying clients", String(paying), `${state.clients.length - paying} at earlier stages`, "clients")}</div>
    <div class="grid-main">${panel("Client ranking", clientRank === "newest" ? "Newest onboarded first" : "Highest monthly value first", clientBoard(state.clients, 5) || empty("No clients yet."), `<div class="race-actions">${rankToggle()}${button("View all", "clients", "text-btn")}</div>`)}
    ${panel(
      "Action required",
      "",
      actions.length
        ? `<div class="panel-body">${actions.map(([count, label, cta, destination]) => `<div class="attention-item"><div><strong>${count} ${label}</strong></div>${button(cta, destination, "text-btn")}</div>`).join("")}</div>`
        : empty("No open tasks or training reviews."),
    )}</div>
    ${panel(
      "Open tasks",
      "",
      openTasks.length
        ? `<div class="panel-body">${openTasks
            .slice(0, 3)
            .map((task) => checkItem(task, "tasks"))
            .join("")}</div>`
        : empty("No open tasks."),
      button("Open calendar", "calendar", "text-btn"),
    )}`
  );
}
function coveragePanel(cov) {
  return panel(
    "Weekly shift coverage",
    "One position · planned hours",
    `<div class="panel-body"><div class="chart-summary"><strong>${cov.planned}<span class="muted" style="font-size:14px"> / ${cov.required} hrs</span></strong>${pill(cov.gap ? cov.gap + "h gap" : "No gross hours gap", cov.gap ? "red" : "")}</div>${coverageChart()}<div class="legend"><span><i></i>Planned coverage</span><span><i class="dim"></i>Required coverage</span></div></div>`,
    `<div class="tabs"><button data-action="chart-week" class="${chartMode === "week" ? "active" : ""}">Week</button><button data-action="chart-team" class="${chartMode === "team" ? "active" : ""}">Team</button></div>`,
  );
}
function coverageChart() {
  if (chartMode === "team") {
    return `<div class="stack" style="padding:8px 0 15px">${state.shifts.map((s) => `<div><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:8px"><span>${e(s.operator)}</span><span>${s.hours}h</span></div><div class="progress"><span style="width:${Math.min(100, (s.hours / 168) * 100)}%"></span></div></div>`).join("")}</div>`;
  }
  const byDay = Array.from({ length: 7 }, (_, i) =>
    state.shifts.reduce((v, s) => v + (i < s.days ? s.hoursPerDay : 0), 0),
  );
  return `<div class="chart" role="img" aria-label="Planned hours Monday to Sunday: ${byDay.join(", ")}. Required: 24 hours per day."><div class="axis"><span>24h</span><span>18h</span><span>12h</span><span>6h</span><span>0</span></div><div class="chart-grid">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => `<div class="bar-group"><div class="bar" style="height:100%"></div><div class="bar actual" style="height:${Math.min(100, (byDay[i] / 24) * 100)}%"></div><span>${d}</span></div>`).join("")}</div></div>`;
}
function clients() {
  const controls = `<div class="tabs client-views" aria-label="Client views">${[
    "Directory",
    "Stages",
  ]
    .map((label, index) =>
      button(
        label,
        "client-view",
        clientView === (index ? "stages" : "directory") ? "active" : "",
        `data-id="${index ? "stages" : "directory"}" aria-pressed="${clientView === (index ? "stages" : "directory")}"`,
      ),
    )
    .join("")}</div>`;
  const heading =
    header(
      "Client Records",
      "",
      button("＋ Add client", "new-client", "primary"),
    ) + controls;
  if (clientView === "stages") return heading + stageBoard();
  const rows = state.clients.filter(
    (c) =>
      (filter === "All" || c.stage === filter) &&
      [c.name, c.owner, c.type]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    heading +
    `<div class="toolbar"><input class="input-search" id="list-search" aria-label="Search clients" placeholder="Search clients, owners, agencies…" value="${e(query)}"><select id="stage-filter" aria-label="Filter by stage">${["All", ...STAGES].map((s) => `<option ${s === filter ? "selected" : ""}>${s}</option>`).join("")}</select>${rankToggle()}<span class="spacer"></span><small>${rows.length} relationships · ${money(rows.reduce((sum, c) => sum + (Number(c.monthlyValue) || 0), 0))}/mo</small></div>` +
    panel(
      "Client ranking",
      clientRank === "newest" ? "Newest onboarded first" : "Highest monthly value first",
      rows.length ? clientBoard(rows) : empty("No clients match your filters."),
    )
  );
}
function stageBoard() {
  return `<div class="board">${STAGES.map((stage) => {
    const list = state.clients.filter((c) => c.stage === stage);
    return `<section class="board-col"><div class="col-head"><strong>${stage}</strong><span class="muted">${list.length}</span></div>${list.map((c) => `<article class="deal"><button class="text-btn" data-action="client" data-id="${e(c.id)}"><h3>${e(c.name)}</h3></button><p>${e(c.type)} · ${c.creators} creator${c.creators !== 1 ? "s" : ""}</p><select aria-label="Stage for ${e(c.name)}" data-stage="${e(c.id)}">${STAGES.map((s) => `<option ${s === stage ? "selected" : ""}>${s}</option>`).join("")}</select><div class="deal-footer"><span>${e(c.owner)}</span><span class="avatar small">${initials(c.name)}</span></div></article>`).join("") || '<div class="empty">No records</div>'}</section>`;
  }).join(
    "",
  )}</div><div class="note">Before marking Signed or Paying, verify the signed agreement or payment.</div>`;
}
function shifts() {
  const cov = coverage(state.shifts);
  return (
    header(
      "Shift coverage",
      "Assign weekly hours and identify gaps.",
      button("＋ Add shift plan", "new-shift", "primary"),
    ) +
    `<div class="metrics">${metric("Required hours", "168<span> hrs / week</span>", "One position · 24/7 target", "coverage")}${metric("Planned hours", cov.planned + "<span> hrs</span>", "Scheduled hours", "coverage")}${metric("Unfilled coverage", cov.gap + "<span> hrs</span>", "Before breaks and absences", "coverage")}${metric("Planned operators", state.shifts.length, "", "clients")}</div>` +
    `<div class="coverage-chart-panel">${coveragePanel(cov)}</div>` +
    panel(
      "Weekly coverage plan",
      "Plans start Monday and show hours per day.",
      `<div class="table-wrap"><table><thead><tr><th>Operator</th>${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<th>${d}</th>`).join("")}<th>Weekly</th><th></th></tr></thead><tbody>${state.shifts.map((s) => `<tr><td><strong>${e(s.operator)}</strong></td>${Array.from({ length: 7 }, (_, i) => `<td>${i < s.days ? `<span class="slot">${s.hoursPerDay} planned hours<small>Time allocation pending</small></span>` : '<span class="slot gap">Not assigned</span>'}</td>`).join("")}<td>${s.hours}h</td><td>${button("Remove", "remove-shift", "text-btn", `data-id="${e(s.id)}"`)}</td></tr>`).join("")}</tbody></table></div>`,
    ) +
    `<div class="note" style="margin-top:20px">Verify shift times, overlaps, breaks and relief before committing coverage.</div>`
  );
}
const calendarHeading = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const calendarDay = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});
function todayInBangkok() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
function monthDate(year, month, day = 1) {
  return new Date(Date.UTC(year, month - 1, day));
}
function calendar() {
  const [year, month] = calendarMonth.split("-").map(Number);
  const first = monthDate(year, month);
  const offset = (first.getUTCDay() + 6) % 7;
  const days = monthDate(year, month + 1, 0).getUTCDate();
  const cells = Math.ceil((offset + days) / 7) * 7;
  const today = todayInBangkok();
  const tasksByDay = new Map();
  for (const task of state.tasks) {
    const key = task.dueDate || "";
    const tasks = tasksByDay.get(key) || [];
    tasks.push(task);
    tasksByDay.set(key, tasks);
  }
  const dayCells = Array.from({ length: cells }, (_, index) => {
    const date = monthDate(year, month, index - offset + 1);
    const key = date.toISOString().slice(0, 10);
    const tasks = tasksByDay.get(key) ?? [];
    const open = tasks.filter((task) => !task.done).length;
    const label = `${calendarDay.format(date)}${tasks.length ? `, ${open} open, ${tasks.length - open} complete` : ""}`;
    return `<button class="calendar-day ${key.slice(0, 7) !== calendarMonth ? "outside" : ""}" data-action="calendar-day" data-id="${key}"
      aria-label="${e(label)}" aria-pressed="${key === calendarDate}" ${key === today ? 'aria-current="date"' : ""}>
      <span class="calendar-number">${date.getUTCDate()}</span>
      ${tasks
        .slice(0, 2)
        .map(
          (task) =>
            `<span class="calendar-chip ${task.done ? "done" : ""} ${task.priority === "High" ? "high" : ""}">${e(task.title)}</span>`,
        )
        .join("")}
      ${tasks.length > 2 ? `<small>+${tasks.length - 2} more</small>` : ""}
      ${tasks.length ? `<span class="calendar-count">${tasks.length}</span>` : ""}
    </button>`;
  }).join("");
  const monthControls = `<div class="calendar-nav">
    ${button("‹", "calendar-prev", "secondary", 'aria-label="Previous month"')}
    ${button("Today", "calendar-today")}
    ${button("›", "calendar-next", "secondary", 'aria-label="Next month"')}
  </div>`;

  return (
    header(
      "Calendar",
      "Tasks and handovers · Bangkok time",
      button("＋ Add task", "new-task", "primary"),
    ) +
    `<div class="calendar-layout">
      ${panel(
        calendarHeading.format(first),
        "",
        `<div class="calendar-grid">
        ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => `<span class="calendar-weekday">${day}</span>`).join("")}
        ${dayCells}
      </div>`,
        monthControls,
      )}
      <div class="calendar-agenda">
        ${taskAgenda(calendarDay.format(new Date(calendarDate + "T00:00:00Z")), tasksByDay.get(calendarDate) ?? [], "No tasks for this date.", button("Add task", "new-task", "text-btn", `data-id="${calendarDate}"`))}
        ${taskAgenda("Unscheduled", tasksByDay.get("") ?? [], "No unscheduled tasks.")}
      </div>
    </div>`
  );
}
function taskAgenda(title, tasks, emptyMessage, action = "") {
  return panel(
    title,
    "",
    tasks.length
      ? `<div class="panel-body">${tasks.map((task) => `<div class="agenda-task">${checkItem(task, "tasks")}${recordButton("Edit", "edit-task", task.id)}</div>`).join("")}</div>`
      : empty(emptyMessage),
    action,
  );
}
function changeCalendar(action, id) {
  if (action === "calendar-day") calendarDate = id;
  else if (action === "calendar-today") calendarDate = todayInBangkok();
  else {
    const [year, month] = calendarMonth.split("-").map(Number);
    calendarDate = monthDate(
      year,
      month + (action === "calendar-prev" ? -1 : 1),
    )
      .toISOString()
      .slice(0, 10);
  }
  calendarMonth = calendarDate.slice(0, 7);
  render();
  const selector =
    action === "calendar-day"
      ? '[data-action="calendar-day"][aria-pressed="true"]'
      : `[data-action="${action}"]`;
  $(selector)?.focus();
}
function finance() {
  const { moneyIn, moneyOut, net } = cashFlow(
    state.ledger,
    state.cashTransactions,
  );
  const entries = [
    ...state.cashTransactions,
    ...state.ledger
      .filter((entry) => entry.cash > 0)
      .map((entry) => ({
        id: entry.id,
        direction: "in",
        description: entry.period || "Demo pilot",
        amountCents: Math.round(entry.cash * 100),
        date: "",
        ledger: true,
      })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    header(
      "Finance",
      "All recorded payments · USD",
      button("Log income", "log-income") +
        button("Log expense", "expenses", "primary"),
    ) +
    `<div class="metrics cash-metrics">
      ${metric("Money in", money(moneyIn), "Cash received")}
      ${metric("Money out", money(moneyOut), "Expenses paid")}
      ${metric("Net cash", money(net), "Money in minus money out")}
    </div>` +
    panel(
      "Activity",
      "",
      entries.length
        ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Type</th><th>Amount</th><th></th></tr></thead><tbody>
        ${entries
          .map(
            (
              entry,
            ) => `<tr><td>${e(entry.date || "—")}</td><td><strong>${e(entry.description)}</strong>${entry.ledger ? "<br><small>Income ledger</small>" : ""}</td>
        <td>${pill(entry.direction === "in" ? "Income" : "Expense", entry.direction === "in" ? "green" : "")}${entry.direction === "out" && entry.category ? `<br><small>${expenseLabel(entry.category)}</small>` : ""}</td>
        <td>${money(((entry.direction === "out" ? -1 : 1) * entry.amountCents) / 100)}</td>
        <td>${recordButton("Edit", entry.ledger ? "finance-entry" : "edit-cash", entry.id)}</td></tr>`,
          )
          .join("")}
      </tbody></table></div>`
        : empty("No payments recorded."),
    ) +
    `<details class="finance-details"><summary>Income ledger and estimates</summary>${financeDetails()}</details>`
  );
}
const expenseCategories = [
  ["commission", "Chatter commissions", "Sales-based payouts"],
  ["salary", "Fixed salaries", "Base pay and shift pay"],
  ["software", "Software & bills", "CRM, subscriptions, and services"],
  ["bonus", "Bonuses & incentives", "Performance and one-off bonuses"],
  ["training", "Hiring & training", "Recruiting and onboarding"],
  ["other", "Other expenses", "Bank fees, supplies, and other costs"],
];
const expenseLabel = (id) =>
  expenseCategories.find(([key]) => key === id)?.[1] || "Uncategorized";
const isExpenseCategory = (id) => expenseCategories.some(([key]) => key === id);
const centsTotal = (entries) =>
  entries.reduce((sum, entry) => sum + entry.amountCents, 0);
const displayDate = (date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date + "T00:00:00Z"));

let scheduleTab = "due"; // due | spend | review | email
// Bills found in the RTS Gmail (apps-script/billing.js), loaded on demand.
let billing = { items: [], on: false, lastScan: "", loaded: false, loading: false, error: "" };
let billingFrom = ""; // the email the Log expense form was filled from
async function loadBilling(action = "billingInbox") {
  if (!sync?.isLive() || billing.loading) return;
  billing.loading = true;
  if (action === "billingScan") render();
  try {
    const body = await sync.api(action, action === "billingScan" ? { days: 60 } : {});
    billing = { ...billing, items: body.items || [], on: Boolean(body.on), lastScan: body.lastScan || "", error: "" };
    if (action === "billingScan") toast(body.added ? `${body.added} new bill email${body.added === 1 ? "" : "s"} found` : "No new bill emails");
  } catch (err) {
    billing.error = err.message;
  }
  billing.loading = false;
  billing.loaded = true;
  if (location.hash === "#expenses") render();
}
const BILL_KIND = { invoice: ["Invoice", "amber"], receipt: ["Receipt", ""], renewal: ["Renewal", ""], failed: ["Payment failed", "red"] };
const billMoney = (it) => (it.amountCents ? (it.currency === "USD" ? money(it.amountCents / 100) : `${(it.amountCents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })} ${e(it.currency)}`) : "—");
function billingTab(paid) {
  if (!sync?.isLive()) return `<p class="kit-empty">Sign in online to see bills from the RTS Gmail.</p>`;
  if (!billing.loaded) { loadBilling(); return `<p class="kit-empty">Checking the RTS Gmail…</p>`; }
  if (billing.error) return `<p class="kit-empty">Couldn't read the billing inbox: ${e(billing.error)}</p>`;
  if (!billing.on) return `<p class="kit-empty">Gmail isn't connected yet. In the Apps Script editor, run <strong>authorizeBilling</strong> once and click Allow.</p>`;
  const open = billing.items.filter((it) => it.status === "new");
  const done = billing.items.filter((it) => it.status !== "new");
  const row = (it) => {
    const dup = it.status === "new" && looksLogged(it, paid);
    const [kind, tone] = BILL_KIND[it.kind] || BILL_KIND.receipt;
    const actions = it.status === "new"
      ? `${button("Add", "use-bill-email", "text-btn", `data-id="${e(it.id)}"`)}${button("Ignore", "ignore-bill-email", "subtle", `data-id="${e(it.id)}"`)}`
      : `${pill(it.status === "added" ? "Added" : "Ignored")}${button("Undo", "reopen-bill-email", "subtle", `data-id="${e(it.id)}"`)}`;
    return `<div class="kit-row bill-row"><div><strong>${e(it.vendor || "Unknown")}</strong><small>${displayDate(String(it.date).slice(0, 10))} · ${e(it.subject)}${dup ? ` · <b class="bill-dup">looks logged already (${e(dup.description)})</b>` : ""}</small></div><div class="kit-amount">${billMoney(it)}</div>${pill(kind, tone)}<div class="expense-row-actions">${actions}<a class="text-btn bill-open" href="${e(it.link)}" target="_blank" rel="noopener noreferrer">Open</a></div></div>`;
  };
  const sum = billSummary(billing.items);
  const top = sum.vendors.slice(0, 6).map((v) => `<span class="bill-chip">${e(v.vendor)} · ${v.currency === "USD" ? money(v.cents / 100) : `${(v.cents / 100).toFixed(2)} ${e(v.currency)}`} <small>×${v.count}</small></span>`).join("");
  return `<div class="bill-head"><small class="muted">${billing.lastScan ? `Last checked ${e(new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(new Date(billing.lastScan)))}` : "Not checked yet"} · checks every 6 hours · read only</small>${button(billing.loading ? "Checking…" : "Check now", "scan-billing", "secondary", billing.loading ? "disabled" : "")}</div>
    ${sum.failed.length ? `<p class="bill-alert">${sum.failed.length} failed payment${sum.failed.length === 1 ? "" : "s"}: ${sum.failed.slice(0, 3).map((f) => e(f.vendor)).join(", ")}. Check the card on those accounts.</p>` : ""}
    ${top ? `<div class="bill-chips">${top}</div>` : ""}
    ${open.length ? `<div class="kit-list">${open.slice(0, 60).map(row).join("")}</div>` : `<p class="kit-empty">No new bill emails. Everything found is added or ignored.</p>`}
    ${done.length ? `<details class="kit-details"><summary>Done (${done.length})</summary><div class="kit-list">${done.slice(0, 100).map(row).join("")}</div></details>` : ""}`;
}
const closedGroups = new Set(); // quick-log groups this person folded
let expenseDraft = null; // the inline Log expense form, kept across re-renders
const clientName = (id) => state.clients.find((c) => c.id === id)?.name || "Removed client";
function expenses() {
  const today = todayInBangkok();
  const month = today.slice(0, 7);
  const kit = (state.financeKit ??= emptyKit());
  const paid = state.cashTransactions.filter((entry) => entry.direction === "out");
  const thisMonth = paid.filter((entry) => entry.date.startsWith(month));
  const scheduled = [...state.recurringExpenses].sort((a, b) => a.nextDue.localeCompare(b.nextDue));
  const due = dueNext(scheduled, today, 30);
  const overdue = due.filter((b) => b.status === "Overdue");
  const review = needsReview(paid, isExpenseCategory);
  const history = paid
    .filter((entry) => expenseFilter === "all" || (entry.category || "uncategorized") === expenseFilter)
    .sort((a, b) => b.date.localeCompare(a.date));
  const draft = expenseDraft || { date: today, category: isExpenseCategory(expenseFilter) ? expenseFilter : "software", clientId: "" };

  const newBills = billing.items.filter((it) => it.status === "new").length;
  const tabs = [["due", "Due next"], ["spend", "Monthly spend"], ["review", `Needs review (${review.length})`], ["email", `From email${newBills ? ` (${newBills})` : ""}`]]
    .map(([id, label]) => `<button type="button" class="seg ${scheduleTab === id ? "on" : ""}" data-action="schedule-tab" data-id="${id}" aria-pressed="${scheduleTab === id}">${label}</button>`)
    .join("");
  let tabBody;
  if (scheduleTab === "email") {
    tabBody = billingTab(paid);
  } else if (scheduleTab === "spend") {
    const months = monthlySpend(paid, today, 6);
    const top = Math.max(1, ...months.map((m) => m.totalCents));
    tabBody = `<div class="spend-months">${months
      .map((m) => `<div class="spend-row"><span class="spend-month">${e(new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(m.month + "-01T00:00:00Z")))}</span><i class="spend-bar"><b style="--w:${((m.totalCents / top) * 100).toFixed(1)}%"></b></i><strong>${money(m.totalCents / 100)}</strong><small>${m.categories.slice(0, 2).map((c) => e(expenseLabel(c.category))).join(" · ") || "No expenses"}</small></div>`)
      .join("")}</div>`;
  } else if (scheduleTab === "review") {
    tabBody = review.length
      ? `<div class="kit-list">${review
          .slice(0, 50)
          .map(({ entry, missing }) => `<div class="kit-row"><div><strong>${e(entry.description)}</strong><small>${displayDate(entry.date)} · ${money(entry.amountCents / 100)} · missing ${missing.join(" and ")}</small></div><div class="expense-row-actions">${recordButton("Fix", "edit-cash", entry.id)}${button("Looks fine", "expense-reviewed", "subtle", `data-id="${e(entry.id)}"`)}</div></div>`)
          .join("")}</div>${review.length > 50 ? `<p class="muted kit-more">Showing 50 of ${review.length}.</p>` : ""}`
      : `<p class="kit-empty">Every expense has a category and a vendor.</p>`;
  } else {
    tabBody = due.length
      ? `<div class="kit-list">${due
          .map((b) => `<div class="kit-row"><div><strong>${e(b.description)}</strong><small>${displayDate(b.nextDue)} · ${expenseLabel(b.category)}</small></div><div class="kit-amount">${money(b.amountCents / 100)}</div>${pill(b.status, b.status === "Overdue" ? "red" : b.status === "Due today" ? "amber" : "")}<div class="expense-row-actions">${recordButton("Record payment", "pay-bill", b.id)}</div></div>`)
          .join("")}</div>`
      : `<p class="kit-empty">No outstanding payments in the next 30 days.</p>`;
  }
  const manage = scheduled.length
    ? `<div class="table-wrap"><table><thead><tr><th>Bill</th><th>Category</th><th>Next due</th><th>Monthly amount</th><th>Status</th><th></th></tr></thead><tbody>${scheduled
        .map((bill) => {
          const status = bill.paused ? "Paused" : bill.nextDue < today ? "Overdue" : bill.nextDue === today ? "Due today" : "Upcoming";
          return `<tr><td><strong>${e(bill.description)}</strong></td><td>${expenseLabel(bill.category)}</td><td>${displayDate(bill.nextDue)}</td><td>${money(bill.amountCents / 100)}</td><td>${pill(status, status === "Overdue" ? "red" : status === "Due today" ? "amber" : "")}</td><td>${recordButton("Edit", "edit-bill", bill.id)}</td></tr>`;
        })
        .join("")}</tbody></table></div>`
    : `<p class="kit-empty">No monthly bills yet. Use “Schedule payment” for rent, software and other fixed costs.</p>`;
  const schedule = panel(
    "Payment schedule",
    "Dates in Bangkok time",
    `<div class="panel-body kit-body"><div class="seg-row" role="group" aria-label="Payment schedule view">${tabs}</div>${tabBody}
      <details class="kit-details"><summary>Manage schedules (${scheduled.length})</summary>${manage}</details>
      <details class="kit-details"><summary>Billing email${kit.billingEmail ? ` · ${e(kit.billingEmail)}` : ""}</summary>
        <form id="billing-email-form" class="kit-inline"><label class="field">Where bills and receipts are sent<input name="email" type="email" maxlength="160" value="${e(kit.billingEmail || "")}" placeholder="billing@…" autocomplete="email"></label><button class="secondary" type="submit">Save</button></form>
      </details></div>`,
    button("＋ Schedule payment", "edit-bill", "primary"),
  );

  const groups = groupTemplates(kit);
  const quick = panel(
    "Quick log",
    "Choose a template to fill your expense.",
    `<div class="panel-body kit-body">${
      groups.length
        ? groups
            .map(
              (g) => `<details class="kit-group" ${closedGroups.has(g.id) ? "" : "open"} data-group="${e(g.id)}"><summary><span>${e(g.name)}</span><span class="kit-count">${g.templates.length}</span></summary>${
                g.templates.length
                  ? g.templates
                      .map((t) => `<div class="kit-row kit-template"><div><strong>${e(t.description)}</strong>${t.vendor || t.clientId ? `<small>${[t.vendor, t.clientId ? clientName(t.clientId) : ""].filter(Boolean).map(e).join(" · ")}</small>` : ""}</div><div class="kit-amount">${t.amountCents ? money(t.amountCents / 100) : "—"}</div>${button("Use", "use-template", "text-btn", `data-id="${e(t.id)}"`)}</div>`)
                      .join("")
                  : `<p class="kit-empty">No templates in this group yet.</p>`
              }</details>`,
            )
            .join("")
        : `<p class="kit-empty">Save the payments you log often (chatter pay, software, ads) as templates, then log them in one tap.</p>`
    }</div>`,
    `<div class="head-actions">${kit.templates.length || kit.groups.length ? button("Organize", "organize-templates", "secondary") : ""}${button("＋ Add template", "edit-template", "secondary")}</div>`,
  );

  const clientOptions = [["", "Agency-wide"], ...state.clients.map((c) => [c.id, c.name])];
  const logForm = `<section class="panel log-panel"><form id="quick-expense" class="log-grid" autocomplete="off">
    <h2 class="log-title">Log expense</h2>
    <label class="field log-desc">Description<input name="description" required maxlength="120" value="${e(draft.description || "")}"></label>
    <label class="field"><span>Vendor <span class="hint">(helps close)</span></span><input name="vendor" maxlength="80" placeholder="e.g. Google Workspace" value="${e(draft.vendor || "")}"></label>
    <label class="field">Amount ($)<input name="amount" type="number" required min="0.01" max="999999999.99" step="0.01" inputmode="decimal" placeholder="0.00" value="${e(draft.amount || "")}"></label>
    <label class="field"><span>Client <span class="hint">(margin)</span></span><select name="clientId">${clientOptions.map(([id, name]) => `<option value="${e(id)}" ${draft.clientId === id ? "selected" : ""}>${e(name)}</option>`).join("")}</select></label>
    <label class="field">Category<select name="category">${expenseCategories.map(([id, label]) => `<option value="${id}" ${draft.category === id ? "selected" : ""}>${label}</option>`).join("")}</select></label>
    <label class="field">Date<input name="date" type="date" required max="${today}" value="${e(draft.date || today)}"></label>
    <button class="primary log-btn" type="submit">Log</button>
    <label class="check-line log-tax"><input type="checkbox" name="taxDeductible" ${draft.taxDeductible ? "checked" : ""}><span>Tax deductible</span></label>
  </form></section>`;

  const list = `<section class="panel"><div class="panel-head"><div><h2>Expenses</h2><p>${expenseFilter === "all" ? "All recorded dates" : e(expenseLabel(expenseFilter))}</p></div><div class="head-actions"><select id="expense-filter" aria-label="Filter expenses">${[["all", "All categories"], ...expenseCategories, ["uncategorized", "Uncategorized"]].map(([key, label]) => `<option value="${key}" ${expenseFilter === key ? "selected" : ""}>${label}</option>`).join("")}</select>${button("Export Excel", "export-expenses", "secondary")}</div></div>${
    history.length
      ? `<div class="kit-list exp-list">${history
          .map((entry) => `<div class="kit-row exp-row"><button type="button" class="exp-main" data-action="edit-cash" data-id="${e(entry.id)}"><strong>${e(entry.description)}</strong><small>${[expenseLabel(entry.category), displayDate(entry.date), entry.vendor, entry.clientId ? clientName(entry.clientId) : "", entry.billId ? "Recurring" : "", entry.taxDeductible ? "Tax deductible" : ""].filter(Boolean).map(e).join(" · ")}</small></button><span class="exp-amount">${money(entry.amountCents / 100)}</span><button type="button" class="icon-btn exp-del" data-action="delete-expense" data-id="${e(entry.id)}" aria-label="Delete ${e(entry.description)}">×</button></div>`)
          .join("")}</div>`
      : empty("No expenses match this view.")
  }</section>`;

  return (
    header(
      "Expenses",
      "Payments and monthly commitments · USD",
      button("＋ Log expense in a form", "log-expense", "secondary"),
    ) +
    `<a class="expense-back" href="#finance">‹ Finance</a>
    <div class="metrics cash-metrics">${metric("Paid this month", money(centsTotal(thisMonth) / 100), "Logged payments")}${metric("Monthly commitments", money(centsTotal(scheduled.filter((bill) => !bill.paused)) / 100), "Active recurring amounts")}${metric("Overdue bills", String(overdue.length), overdue.length ? money(centsTotal(overdue) / 100) + " due" : "No overdue bills")}</div>` +
    `<div class="exp-stack">${schedule}${quick}${logForm}${list}</div>`
  );
}
function templateForm(id) {
  const kit = (state.financeKit ??= emptyKit());
  const t = kit.templates.find((x) => x.id === id);
  const groups = kit.groups;
  modal(
    t ? "Edit template" : "Add template",
    `<form id="template-form" data-id="${e(id)}" class="form-grid">
      <label class="field full">Group<select name="groupId">${groups.map((g) => `<option value="${e(g.id)}" ${t?.groupId === g.id ? "selected" : ""}>${e(g.name)}</option>`).join("")}<option value="__new" ${groups.length ? "" : "selected"}>＋ New group…</option></select></label>
      <label class="field full">New group name<input name="newGroup" maxlength="40" placeholder="e.g. Team pay, Software"><small>Only used with “New group”.</small></label>
      <div class="field full">${field("Description", "description", "text", t?.description, 'required maxlength="120"')}</div>
      ${field("Vendor", "vendor", "text", t?.vendor, 'maxlength="80"')}
      ${field("Amount (USD, optional)", "amount", "number", t?.amountCents ? (t.amountCents / 100).toFixed(2) : "", 'min="0" max="999999999.99" step="0.01"')}
      ${selectField("Category", "category", expenseCategories, t?.category || "software")}
      ${selectField("Client (margin)", "clientId", [["", "Agency-wide"], ...state.clients.map((c) => [c.id, c.name])], t?.clientId || "")}
      ${formButton(t ? "Save template" : "Add template")}</form>`,
    t ? button("Delete template", "delete-template", "subtle", `data-id="${e(t.id)}"`) : "",
  );
}
function organizeTemplates() {
  const kit = (state.financeKit ??= emptyKit());
  const groups = groupTemplates(kit);
  modal(
    "Organize templates",
    `<div class="organize">${groups
      .map(
        (g) => `<div class="org-group"><div class="org-head">${g.id ? `<input class="org-name" data-group-name="${e(g.id)}" value="${e(g.name)}" maxlength="40" aria-label="Group name">` : `<strong>${e(g.name)}</strong>`}${g.id ? `${button("↑", "group-up", "icon-btn", `data-id="${e(g.id)}" aria-label="Move group up"`)}${button("↓", "group-down", "icon-btn", `data-id="${e(g.id)}" aria-label="Move group down"`)}${button("Delete group", "delete-group", "subtle", `data-id="${e(g.id)}"`)}` : ""}</div>${g.templates
          .map((t) => `<div class="org-row"><span>${e(t.description)}</span>${button("↑", "template-up", "icon-btn", `data-id="${e(t.id)}" aria-label="Move up"`)}${button("↓", "template-down", "icon-btn", `data-id="${e(t.id)}" aria-label="Move down"`)}${button("Edit", "edit-template", "text-btn", `data-id="${e(t.id)}"`)}</div>`)
          .join("")}</div>`,
      )
      .join("") || empty("No templates yet.")}<p class="muted">Deleting a group keeps its templates under “Other”.</p></div>`,
  );
}
function billForm(id) {
  const bill = state.recurringExpenses.find((item) => item.id === id);
  modal(
    bill ? "Edit monthly bill" : "Set up monthly bill",
    `<form id="bill-form" data-id="${e(id)}" class="form-grid">
    <div class="field full">${field("Bill name", "description", "text", bill?.description, 'required maxlength="120"')}</div>
    ${selectField("Category", "category", expenseCategories, bill?.category || "software")}
    ${field("Monthly amount (USD)", "amount", "number", bill ? (bill.amountCents / 100).toFixed(2) : "", 'required min="0.01" max="999999999.99" step="0.01"')}
    ${field("Next due date", "nextDue", "date", bill?.nextDue || todayInBangkok(), 'required max="9999-12-31"')}
    ${selectField(
      "Status",
      "status",
      [
        ["active", "Active"],
        ["paused", "Paused"],
      ],
      bill?.paused ? "paused" : "active",
    )}
    <p class="field full">The next due date advances by one month when you record a payment.</p>
    ${formButton("Save bill")}</form>`,
  );
}
function financeDetails() {
  const s = state.scenario;
  let out;
  try {
    out = economics(s);
  } catch {}
  return (
    financeLedger() +
    `<div class="two-col">${panel(
      "Unit economics",
      "Enter sales, fee rate and costs.",
      `<form id="scenario" class="panel-body"><div class="form-grid">${[
        ["sales", "Eligible collected client sales", "USD"],
        ["rate", "RTS fee rate", "% · assumption only"],
        ["labour", "Direct labour cost", "USD · same period"],
        ["delivery", "Other direct delivery costs", "USD · same period"],
      ]
        .map(
          ([n, label, unit]) =>
            `<label class="field">${label}<input required name="${n}" type="number" min="0" ${n === "rate" ? 'max="100"' : ""} step="0.01" placeholder="Enter amount" value="${e(s[n])}"><small>${unit}</small></label>`,
        )
        .join(
          "",
        )}</div><div class="note" style="margin:20px 0">Use one currency and period. Enter already eligible, collected sales after agreed exclusions and reversals. Labour must include commissions, leader pay, relief, standby and bonuses as applicable.</div><button class="primary" type="submit">Calculate scenario</button></form>`,
    )}${panel("Scenario result", "Estimates from entered figures", `<div class="panel-body" id="scenario-result">${resultHTML(out)}</div>`)}</div>`
  );
}
function resultHTML(o) {
  return o
    ? `<div class="finance-line"><span>Eligible collected sales</span><strong>${money(o.sales)}</strong></div><div class="finance-line"><span>RTS fee revenue</span><strong>${money(o.revenue)}</strong></div><div class="finance-line"><span>Direct delivery costs</span><strong>${money(o.cost)}</strong></div><div class="finance-line total"><span>Contribution profit</span><strong style="${o.contribution < 0 ? "color:#ff898d" : ""}">${money(o.contribution)}</strong></div><div class="finance-line"><span>Contribution margin</span><strong>${o.margin === null ? "Not defined" : o.margin.toFixed(1) + "%"}</strong></div><p style="font-size:12px;margin-top:20px">Contribution excludes overhead, taxes and financing.</p>`
    : empty("Enter all four inputs and select Calculate scenario.");
}
function settings() {
  return account.settingsView();
}
// Records that live only in this browser (clients, finance, team, documents).
function localDataPanel() {
  if (dataSync?.enabled()) {
    const st = dataSync.status();
    const up = dataSync.uploadable();
    const note =
      st === "live"
        ? '<span class="positive">Saved online.</span> Clients, finance, team, calendar and documents are on the RTS data server; everyone signed in sees the same records, as far as their role allows.'
        : st === "error"
          ? `<span class="red-text">Not connected to the RTS data server: ${e(dataSync.error())}</span> Changes are kept in this browser and sent once it's back.`
          : "Connecting to the RTS data server…";
    const upload = up.length
      ? `<p>This browser still has records from before the workspace went online (${up.map((k) => e(sectionLabel(k))).join(", ")}). The server has none yet for these.</p><div>${button("Move them online", "upload-local", "primary")}</div>`
      : "";
    return panel(
      "Your data",
      "",
      `<div class="panel-body stack"><p>${note}</p>${upload}<div>${button("Export records", "export")}</div></div>`,
    );
  }
  return panel(
    "Data in this browser",
    "",
    `<div class="panel-body stack"><p>Clients, finance, team and documents are saved in this browser only, not in the backend. Use fictional records only.</p><div>${button("Export records", "export")} ${button("Reset demo data", "reset", "subtle")}</div></div>`,
  );
}
const SECTION_LABELS = { clients: "clients", tasks: "calendar tasks", shifts: "coverage plans", team: "team", shadowSessions: "shadow sessions", activity: "activity", ledger: "ledger", cashTransactions: "money in and out", recurringExpenses: "recurring bills", scenario: "finance scenario", docs: "documents" };
const sectionLabel = (k) => SECTION_LABELS[k] || k;
const memberRoles = [
  "Operator",
  "Team lead",
  "Trainer",
  "QA reviewer",
  "Operations lead",
];
const memberStatuses = ["Training", "Active", "Inactive"];

function seedStaffing() {
  return {
    team: [
      {
        id: "member-a",
        name: "Demo operator A",
        role: "Operator",
        status: "Training",
      },
      {
        id: "member-b",
        name: "Demo operator B",
        role: "Operator",
        status: "Active",
      },
      {
        id: "member-lead",
        name: "Demo lead",
        role: "Team lead",
        status: "Active",
      },
    ],
    shadowSessions: [],
  };
}
function rosterName(id) {
  return state.team.find((member) => member.id === id)?.name ?? "Unassigned";
}
function recordButton(label, action, id) {
  return button(label, action, "secondary", `data-id="${e(id)}"`);
}
function selectField(label, name, choices, value = "") {
  const options = choices
    .map(
      ([key, title]) =>
        `<option value="${e(key)}" ${key === value ? "selected" : ""}>${e(title)}</option>`,
    )
    .join("");
  return `<label class="field">${label}<select name="${name}" required><option value="" disabled ${value ? "" : "selected"}>Select</option>${options}</select></label>`;
}
function textArea(label, name, value = "") {
  return `<label class="field full">${label}<textarea name="${name}" maxlength="600" rows="3" required>${e(value)}</textarea></label>`;
}
function formButton(label) {
  return `<div class="field full"><button class="primary" type="submit">${label}</button></div>`;
}
function finishRecord(message) {
  log(message);
  save(message);
  $("#modal").close();
  render();
}
function team() {
  return (
    header(
      "Team Management",
      "Set roles and availability for training assignments.",
      button("Add member", "edit-member", "primary"),
    ) +
    panel(
      "Roster",
      `${state.team.length} members`,
      `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>${state.team.map((member) => `<tr><td><strong>${e(member.name)}</strong></td><td>${e(member.role)}</td><td>${pill(member.status, member.status === "Active" ? "green" : "")}</td><td>${recordButton("Edit member", "edit-member", member.id)}</td></tr>`).join("")}</tbody></table></div>`,
    )
  );
}
function memberForm(id) {
  const member = state.team.find((item) => item.id === id);
  modal(
    member ? "Edit member" : "Add member",
    `<form id="member-form" data-id="${e(id)}" class="form-grid">
    ${field("Name or alias", "name", "text", member?.name, 'required maxlength="60"')}
    ${selectField(
      "Role",
      "role",
      memberRoles.map((role) => [role, role]),
      member?.role,
    )}
    ${selectField(
      "Status",
      "status",
      memberStatuses.map((status) => [status, status]),
      member?.status ?? "Training",
    )}
    ${formButton("Save member")}</form>`,
  );
}
function isTrainer(member) {
  return (
    member.status === "Active" &&
    ["Trainer", "Team lead", "Operations lead"].includes(member.role)
  );
}
function shadowStatus(session) {
  if (session.outcome) return session.outcome;
  return session.observation ? "Awaiting review" : "Scheduled";
}
function shadowManagement() {
  const sessions = [...state.shadowSessions].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  return (
    header(
      "Shadow Management",
      "Assign trainees, trainers and session dates.",
      button("Schedule session", "assign-shadow", "primary"),
    ) +
    panel(
      "Training schedule",
      "Dates use Bangkok time.",
      sessions.length
        ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Trainee</th><th>Trainer</th><th>Focus</th><th>Status</th><th></th></tr></thead><tbody>${sessions.map((session) => `<tr><td>${e(session.date)}</td><td>${e(rosterName(session.trainee))}</td><td>${e(rosterName(session.trainer))}</td><td>${e(session.focus)}</td><td>${pill(shadowStatus(session))}</td><td>${session.observation ? "" : recordButton("Edit session", "assign-shadow", session.id)}</td></tr>`).join("")}</tbody></table></div>`
        : empty("No sessions scheduled."),
    )
  );
}
function shadowForm(id) {
  const session = state.shadowSessions.find((item) => item.id === id);
  if (session?.observation) return;
  const choices = (list) => list.map((member) => [member.id, member.name]);
  const trainees = state.team.filter((member) => member.status !== "Inactive");
  const trainers = state.team.filter(isTrainer);
  if (
    !trainers.some((trainer) =>
      trainees.some((trainee) => trainee.id !== trainer.id),
    )
  ) {
    return modal(
      "Schedule session",
      "<p>Add an active trainer or team lead and a separate trainee in Team Management.</p>",
    );
  }
  modal(
    session ? "Edit session" : "Schedule session",
    `<form id="shadow-form" data-id="${e(id)}" class="form-grid">
    ${selectField("Trainee", "trainee", choices(trainees), session?.trainee)}
    ${selectField("Trainer", "trainer", choices(trainers), session?.trainer)}
    ${field("Session date (Bangkok)", "date", "date", session?.date, "required")}
    ${field("Training focus", "focus", "text", session?.focus, 'required maxlength="120"')}
    ${formButton("Save session")}</form>`,
  );
}
function shadowTraining() {
  return (
    header(
      "Shadow Training",
      "Record observations. Review the evidence and set the next action.",
      button("Open schedule", "shadow-management"),
    ) +
    panel(
      "Training records",
      "",
      state.shadowSessions.length
        ? state.shadowSessions
            .map(
              (session) => `<article class="qa-card"><div>
         ${pill(shadowStatus(session), session.outcome === "Passed" ? "green" : "amber")}
         <h3>${e(session.focus)}</h3><small>${e(session.date)} · ${e(rosterName(session.trainee))} · Trainer: ${e(rosterName(session.trainer))}</small>
         ${session.observation ? `<p><strong>Observation:</strong> ${e(session.observation)}</p>` : ""}
         ${session.review ? `<p><strong>Review:</strong> ${e(session.review)} · ${e(rosterName(session.reviewer))}</p>` : ""}
         ${session.followUp ? `<p><strong>Next action:</strong> ${e(session.followUp)}</p>` : ""}
       </div>${session.outcome ? "" : session.observation ? recordButton("Review session", "review-shadow", session.id) : recordButton("Log observation", "log-shadow", session.id)}</article>`,
            )
            .join("")
        : empty("Schedule a session in Shadow Management."),
    )
  );
}
function observationForm(id) {
  const session = state.shadowSessions.find((item) => item.id === id);
  if (!session || session.observation) return;
  modal(
    "Log observation",
    `<form id="observation-form" data-id="${e(id)}" class="form-grid">
    ${textArea("Observed behavior and coaching notes", "observation")}
    ${formButton("Save observation")}</form>`,
  );
}
function shadowReviewForm(id) {
  const session = state.shadowSessions.find((item) => item.id === id);
  if (!session?.observation || session.outcome) return;
  const reviewers = state.team.filter(
    (member) =>
      member.id !== session.trainee &&
      member.status === "Active" &&
      (isTrainer(member) || member.role === "QA reviewer"),
  );
  if (!reviewers.length)
    return modal(
      "Review session",
      "<p>Set an active trainer, team lead, operations lead or QA reviewer in Team Management.</p>",
    );
  modal(
    "Review session",
    `<form id="shadow-review-form" data-id="${e(id)}" class="form-grid">
    ${selectField(
      "Reviewer",
      "reviewer",
      reviewers.map((member) => [member.id, member.name]),
    )}
    ${selectField("Outcome", "outcome", [
      ["Passed", "Passed"],
      ["Repeat training", "Repeat training"],
    ])}
    ${textArea("Review evidence", "review")}
    ${textArea("Next action", "followUp")}
    ${formButton("Save review")}</form>`,
  );
}
function submitStaffing(form, data) {
  const { id } = form.dataset;
  if (form.id === "member-form") {
    const name = data.name.trim();
    if (!name) {
      toast("Enter a member name.");
      return true;
    }
    const member = state.team.find((item) => item.id === id);
    const fields = { name, role: data.role, status: data.status };
    if (member) Object.assign(member, fields);
    else state.team.push({ id: uid(), ...fields });
    finishRecord("Member saved");
    return true;
  }
  const session = state.shadowSessions.find((item) => item.id === id);
  if (form.id === "shadow-form") {
    const focus = data.focus.trim();
    if (data.trainee === data.trainer || !focus) {
      toast("Select different people and enter a training focus.");
      return true;
    }
    const fields = { ...data, focus };
    if (!session) state.shadowSessions.push({ id: uid(), ...fields });
    else if (!session.observation) Object.assign(session, fields);
    finishRecord("Session saved");
    return true;
  }
  if (form.id === "observation-form") {
    const observation = data.observation.trim();
    if (!observation) {
      toast("Enter an observation.");
      return true;
    }
    if (session && !session.observation) {
      session.observation = observation;
      finishRecord("Observation saved. Review pending.");
    }
    return true;
  }
  if (form.id === "shadow-review-form") {
    const review = data.review.trim(),
      followUp = data.followUp.trim();
    if (!review || !followUp) {
      toast("Enter review evidence and the next action.");
      return true;
    }
    if (session?.observation && !session.outcome) {
      Object.assign(session, {
        reviewer: data.reviewer,
        outcome: data.outcome,
        review,
        followUp,
      });
      finishRecord("Review saved");
    }
    return true;
  }
  return false;
}
function financeLedger() {
  return `<div class="finance-ledger">${panel(
    "Ledger entries",
    "USD · use separate periods or client accounts for each entry.",
    `<div class="table-wrap"><table><thead><tr><th>Period / account</th><th>Eligible sales</th><th>RTS fees</th><th>Direct costs</th><th>Cash collected</th><th></th></tr></thead><tbody>${state.ledger.map((row) => `<tr><td><strong>${e(row.period || "Demo pilot")}</strong></td><td>${money(row.sales)}</td><td>${money(row.fees)}</td><td>${money(row.cost)}</td><td>${money(row.cash)}</td><td>${recordButton("Edit entry", "finance-entry", row.id)}</td></tr>`).join("")}</tbody></table></div>`,
    button("Add entry", "finance-entry", "primary"),
  )}</div>`;
}
function cashForm(direction, id, bill) {
  const entry = state.cashTransactions.find((item) => item.id === id);
  const label = direction === "in" ? "income" : "expense";
  const date = todayInBangkok();
  const payment = entry ?? bill;
  const defaultCategory =
    payment?.category ||
    (isExpenseCategory(expenseFilter) ? expenseFilter : "");
  modal(
    entry ? `Edit ${label}` : bill ? "Record bill payment" : `Log ${label}`,
    `<form id="cash-form" data-id="${e(id)}" data-direction="${direction}" data-bill-id="${e(bill?.id)}" data-bill-due="${e(bill?.nextDue)}" class="form-grid">
    ${field(direction === "in" ? "Date received" : "Date paid", "date", "date", entry?.date ?? date, `required max="${date}"`)}
    ${field("Amount (USD)", "amount", "number", payment ? (payment.amountCents / 100).toFixed(2) : "", 'required min="0.01" max="999999999.99" step="0.01"')}
    <div class="field full">${field("Description", "description", "text", payment?.description, 'required maxlength="120"')}</div>
    ${direction === "in" ? '<p class="field full">If the payment is already in the income ledger, edit that entry.</p>' : selectField("Category", "category", expenseCategories, defaultCategory) + field("Vendor", "vendor", "text", payment?.vendor, 'maxlength="80"') + selectField("Client (margin)", "clientId", [["", "Agency-wide"], ...state.clients.map((c) => [c.id, c.name])], payment?.clientId || "") + `<label class="check-line field full"><input type="checkbox" name="taxDeductible" ${payment?.taxDeductible ? "checked" : ""}><span>Tax deductible</span></label>`}
    ${bill ? `<p class="field full">Monthly bill due ${displayDate(bill.nextDue)}. Saving this payment advances the next due date.</p>` : ""}
    ${formButton(entry ? "Save changes" : `Save ${label}`)}</form>`,
  );
}
function financeEntryForm(id) {
  const entry = state.ledger.find((item) => item.id === id);
  modal(
    entry ? "Edit finance entry" : "Add finance entry",
    `<form id="finance-entry-form" data-id="${e(id)}" class="form-grid">
    ${field("Period / account", "period", "text", entry ? entry.period || "Demo pilot" : "", 'required maxlength="80"')}
    ${[
      ["sales", "Eligible sales"],
      ["fees", "RTS fees"],
      ["cost", "Direct costs"],
      ["cash", "Cash collected"],
    ]
      .map(([key, label]) =>
        field(
          label + " (USD)",
          key,
          "number",
          entry?.[key],
          'required min="0" step="0.01"',
        ),
      )
      .join("")}
    ${formButton("Save entry")}</form>`,
  );
}
const recruiting = createRecruiting({
  getState: () => state,
  isLive: () => Boolean(sync?.isLive()),
  formUrl: () => sync?.formUrl() || "",
  bot: () => sync?.bot() || {},
  poolCall: (input) => sync?.poolCall(input),
  save,
  log,
  render,
  modal,
  toast,
  $,
  e,
  pill,
  header,
  panel,
  metric,
  button,
  empty,
  field,
  uid,
});
const jobs = createJobs({
  getState: () => state,
  isLive: () => Boolean(sync?.isLive()),
  formUrl: () => sync?.formUrl() || "",
  bot: () => sync?.bot() || {},
  save,
  log,
  render,
  modal,
  toast,
  $,
  e,
  pill,
  header,
  panel,
  metric,
  button,
  empty,
  field,
  uid,
});
const uiKit = { getState: () => state, save, log, render, modal, toast, $, e, pill, header, panel, metric, button, empty, field, uid };
const alerts = createAlerts({
  ...uiKit,
  isLive: () => Boolean(sync?.isLive()),
  bot: () => sync?.bot() || {},
  api: (action, extra) => sync.api(action, extra),
});
const docs = createDocs(uiKit);
dataSync = createDataSync({
  getState: () => state,
  render,
  toast,
  persist: () => { try { persistLocal(); } catch { /* storage blocked */ } },
  onSignedOut: (msg) => account.signedOut(msg),
  // The first time this browser goes online, its records are copied aside
  // until they're moved up (or found to be demo records).
  backup: () => {
    try {
      const kept = localStorage.getItem(`${KEY}:before-online`);
      if (kept) return JSON.parse(kept);
      const cur = localStorage.getItem(KEY);
      if (cur) localStorage.setItem(`${KEY}:before-online`, cur);
      return cur ? JSON.parse(cur) : null;
    } catch {
      return null;
    }
  },
  clearBackup: () => { try { localStorage.removeItem(`${KEY}:before-online`); } catch { /* storage blocked */ } },
  // A fresh browser holds demo records: those are never offered for upload.
  demoValue: (k) => ({ ...seed(), ...seedStaffing() })[k],
});
sync = createSync({
  getState: () => state,
  render,
  toast,
  modal,
  button,
  field,
  e,
  $,
  serializeJobs: () => jobs.serialize(),
  persist: () => save(),
  canPull: () => account.canSee("recruiting"),
  onSignedOut: (msg) => account.signedOut(msg),
});
const account = createAccount({
  ...uiKit,
  sync,
  localDataPanel,
  // Signed in (or demo): load what this person's role may see.
  onSignedIn: () => {
    recruiting.ensure();
    sync.start();
    dataSync.start();
  },
  // Signed out: synced records leave this browser.
  onForget: () => {
    dataSync.forget();
    try { persistLocal(); } catch { /* storage blocked */ }
  },
});
const views = {
  overview,
  clients,
  coverage: shifts,
  calendar,
  finance,
  expenses,
  team,
  recruiting: () => recruiting.view(),
  "job-posts": () => jobs.view(),
  alerts: () => alerts.view(),
  documents: () => docs.view(),
  "shadow-management": shadowManagement,
  "shadow-training": shadowTraining,
  settings,
};
function render() {
  route = location.hash.slice(1) || "overview";
  if (
    route === "operations" ||
    route === "pipeline" ||
    route === "pilot" ||
    route === "quality"
  ) {
    if (route === "pipeline") clientView = "stages";
    route = {
      operations: "calendar",
      pipeline: "clients",
      pilot: "overview",
      quality: "overview",
    }[route];
    history.replaceState(null, "", "#" + route);
  }
  if (!Object.hasOwn(views, route)) route = "overview";
  // Signed out: only the sign-in screen, nothing of the workspace.
  const gated = account.gated();
  document.body.classList.toggle("auth-screen", gated);
  if (gated) {
    $("#navigation").innerHTML = "";
    $("#main").innerHTML = account.gateView();
    document.title = `${account.workspaceName()} · Sign in`;
    $("#main").querySelector("input:not([type=hidden])")?.focus();
    return;
  }
  if (!account.canSee(route)) {
    route = homePage(account.role());
    history.replaceState(null, "", "#" + route);
  }
  const me = account.user();
  $(".top-actions .avatar").textContent = me ? me.name.split(/\s+/).slice(0, 2).map((x) => x[0] || "").join("").toUpperCase() || "?" : "RT";
  $(".top-actions .avatar").title = me ? `${me.name} · Settings` : "Settings";
  $("#crumb-root").textContent = account.workspaceName();
  renderSidebar(me);
  $("#crumb").textContent = nav.find((n) => n[0] === route)?.[1] ?? "Expenses";
  document.title = `${account.workspaceName()} · ${$("#crumb").textContent}`;
  $("#main").innerHTML = views[route]();
  const isLive = Boolean(sync?.isLive());
  const online = Boolean(dataSync?.isLive());
  $(".demo-tag").textContent = online ? "LIVE · SAVED ONLINE" : isLive ? "LIVE · GOOGLE SHEET" : "DEMO DATA";
  $("footer > span:nth-child(2)").textContent = online
    ? "Live · records on the RTS data server, applications in the Google Sheet"
    : isLive
      ? "Live · applications and posts in the RTS Recruiting Google Sheet"
      : "Demo · saved in this browser";
  document.body.classList.remove("nav-open");
}
// ── Sidebar: pages in groups. Each person can fold groups, hide pages, reorder
// them and shrink the sidebar to icons; that's kept in this browser only.
const NAV_GROUPS = [
  ["operations", "Operations", ["overview", "calendar", "alerts", "documents", "finance"]],
  ["clients", "Clients", ["clients", "coverage"]],
  ["team", "Team", ["team", "shadow-management", "shadow-training"]],
  ["hiring", "Hiring", ["recruiting", "job-posts"]],
];
const NAV_KEY = "rts-nav-v1";
const chevron = '<svg class="nav-chev" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
function navPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(NAV_KEY) || "{}");
    return { folded: p.folded || [], hidden: p.hidden || [], order: p.order || {}, mini: Boolean(p.mini) };
  } catch {
    return { folded: [], hidden: [], order: {}, mini: false };
  }
}
function setNavPrefs(change) {
  const next = { ...navPrefs(), ...change };
  try { localStorage.setItem(NAV_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  return next;
}
function groupPages(gid, ids) {
  const order = navPrefs().order[gid] || [];
  return [...order.filter((id) => ids.includes(id)), ...ids.filter((id) => !order.includes(id))];
}
const navLabel = (id) => nav.find((n) => n[0] === id)?.[1] || id;
function ensureSidebarShell() {
  const side = $(".sidebar");
  if (!side || side.dataset.shell) return;
  side.dataset.shell = "1";
  $(".sidebar .brand")?.insertAdjacentHTML("afterend", `<button class="side-mini-toggle icon-btn" type="button" data-action="nav-mini" aria-label="Collapse sidebar" title="Collapse sidebar">‹</button><button class="side-search" type="button" data-action="open-search"><span aria-hidden="true">⌕</span><span class="side-label">Go to workspace</span><kbd>⌘K</kbd></button>`);
  $(".sidebar-bottom")?.insertAdjacentHTML("afterbegin", `<button class="side-link" type="button" data-action="nav-customize"><span aria-hidden="true">✎</span><span class="side-label">Customize navigation</span></button><div id="side-user"></div>`);
}
function renderSidebar(me) {
  ensureSidebarShell();
  const prefs = navPrefs();
  document.querySelector(".app")?.classList.toggle("side-mini", prefs.mini);
  const toggle = $(".side-mini-toggle");
  if (toggle) {
    toggle.textContent = prefs.mini ? "›" : "‹";
    toggle.setAttribute("aria-label", prefs.mini ? "Expand sidebar" : "Collapse sidebar");
    toggle.title = toggle.getAttribute("aria-label");
  }
  const activeId = route === "expenses" ? "finance" : route;
  $("#navigation").innerHTML = NAV_GROUPS.map(([gid, label, ids]) => {
    const pages = groupPages(gid, ids).filter((id) => account.canSee(id) && (!prefs.hidden.includes(id) || id === activeId));
    if (!pages.length) return "";
    const folded = prefs.folded.includes(gid);
    const shown = folded ? pages.filter((id) => id === activeId) : pages;
    return `<div class="nav-group"><button type="button" class="nav-group-head" data-action="nav-fold" data-id="${gid}" aria-expanded="${!folded}"><span>${label}</span>${chevron}</button>${shown
      .map((id) => `<a href="#${id}" class="nav-item ${id === activeId ? "active" : ""}" ${id === route ? 'aria-current="page"' : ""} title="${e(navLabel(id))}">${icon(id)}<span>${navLabel(id)}</span></a>`)
      .join("")}</div>`;
  }).join("");
  const user = $("#side-user");
  if (user) {
    const name = me ? me.name : "Demo workspace";
    const initialsOf = name.split(/\s+/).slice(0, 2).map((x) => x[0] || "").join("").toUpperCase() || "RT";
    user.innerHTML = `<a class="side-user ${route === "settings" ? "active" : ""}" href="#settings" title="Settings"><span class="side-avatar">${e(initialsOf)}</span><span class="side-label"><strong>${e(name)}</strong><small>${me ? e(roleLabel(me.role)) : "Demo"}</small></span></a>${me ? `<button class="side-link" type="button" data-action="sign-out"><span aria-hidden="true">⇥</span><span class="side-label">Sign out</span></button>` : ""}`;
  }
}
function customizeNav() {
  const prefs = navPrefs();
  modal(
    "Customize navigation",
    `<p class="muted">Only changes this browser. Pages your role can't open never show.</p><div class="organize">${NAV_GROUPS.map(([gid, label, ids]) => {
      const pages = groupPages(gid, ids).filter((id) => account.canSee(id));
      if (!pages.length) return "";
      return `<div class="org-group"><div class="org-head"><strong>${label}</strong></div>${pages
        .map((id) => `<div class="org-row"><label class="check-line"><input type="checkbox" data-nav-show="${id}" ${prefs.hidden.includes(id) ? "" : "checked"}><span>${e(navLabel(id))}</span></label>${button("↑", "nav-up", "icon-btn", `data-id="${gid}:${id}" aria-label="Move ${e(navLabel(id))} up"`)}${button("↓", "nav-down", "icon-btn", `data-id="${gid}:${id}" aria-label="Move ${e(navLabel(id))} down"`)}</div>`)
        .join("")}</div>`;
    }).join("")}</div>`,
    button("Reset to default", "nav-reset", "subtle") + button("Done", "close", "primary"),
  );
}
function modal(title, body, foot = "") {
  const m = $("#modal");
  m.classList.remove("wide");
  $("#modal-content").innerHTML =
    `<div class="modal-head"><h2>${title}</h2><button class="icon-btn" data-action="close" aria-label="Close dialog">×</button></div><div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ""}`;
  if (!m.open) m.showModal();
}
function field(label, name, type = "text", value = "", extra = "") {
  return `<label class="field">${label}<input name="${name}" type="${type}" value="${e(value)}" ${extra}></label>`;
}
function newClient() {
  modal(
    "Add client",
    `<form id="client-form" class="form-grid">${field("Client / agency name", "name", "text", "", 'required maxlength="80"')}${field("Contact owner", "owner", "text", "", 'required maxlength="60"')}<label class="field">Client type<select name="type"><option>Agency</option><option>Creator</option></select></label><label class="field">Stage<select name="stage">${STAGES.map((s) => `<option>${s}</option>`).join("")}</select></label>${field("Creator count", "creators", "number", "1", 'min="0" max="1000" required')}${field("Monthly value (USD)", "monthlyValue", "number", "", 'min="0" max="100000000" step="1" placeholder="What they pay RTS a month"')}${field("Onboarded on", "onboardedAt", "date", todayInBangkok(), 'max="9999-12-31"')}<label class="field full">Operational note<textarea name="note" rows="3" maxlength="600" placeholder="No sensitive personal data"></textarea></label><div class="field full"><button class="primary" type="submit">Add client</button></div></form>`,
  );
}
// A client photo, cropped to a square and shrunk so it fits in browser storage.
async function photoFrom(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error("Choose a PNG, JPG or WEBP image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("That image is over 15 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Couldn’t read that image."));
      i.src = url;
    });
    const size = 160;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
    canvas.getContext("2d").drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
function clientDetail(id) {
  const c = state.clients.find((c) => c.id === id);
  if (!c) return;
  modal(
    e(c.name),
    `<div class="client-hero">${clientFace(c, "large")}<div><p>${e(c.type)} · ${e(c.owner)} · ${c.creators} creators</p><div style="margin:10px 0 0">${stagePill(c.stage)}</div>
      <div class="client-photo-actions"><label class="secondary" for="client-photo">${PHOTO_RE.test(c.photo || "") ? "Change photo" : "Add photo"}</label><input id="client-photo" type="file" accept="image/png,image/jpeg,image/webp" data-id="${e(c.id)}" class="sr-only">${PHOTO_RE.test(c.photo || "") ? button("Remove photo", "client-photo-remove", "subtle", `data-id="${e(c.id)}"`) : ""}</div></div></div>
      <form id="client-meta" data-id="${e(c.id)}" class="form-grid client-meta">${field("Monthly value (USD)", "monthlyValue", "number", c.monthlyValue ?? "", 'min="0" max="100000000" step="1"')}${field("Onboarded on", "onboardedAt", "date", c.onboardedAt || "", 'max="9999-12-31"')}<div class="field full"><button class="secondary" type="submit">Save value and date</button></div></form>
      ${account.canSee("finance") ? (() => { const m = clientMargin(c, state.cashTransactions, todayInBangkok().slice(0, 7)); return `<p class="client-margin">This month: costs ${money(m.costCents / 100)} · margin <strong class="${m.marginCents < 0 ? "red-text" : "positive"}">${money(m.marginCents / 100)}</strong></p>`; })() : ""}<div style="margin:15px 0"></div><p style="margin-bottom:18px">${e(c.note || "No note entered.")}</p><h3>Onboarding requirements</h3>${["Creator authorization recorded", "Service scope & billing terms agreed", "Creator dossier approved", "Operators & relief assigned"].map((label, i) => `<label class="check-line"><input type="checkbox" data-check="client-check" data-id="${e(c.id)}" data-index="${i}" ${c.checks[i] ? "checked" : ""}><span><strong>${label}</strong></span></label>`).join("")}<form id="edit-note" data-id="${e(c.id)}" style="margin-top:16px"><label class="field">Operational note<textarea name="note" maxlength="600" rows="3">${e(c.note)}</textarea></label><button class="secondary" style="margin-top:12px" type="submit">Save note</button></form>`,
  );
}
function taskForm(task, date = "") {
  modal(
    task ? "Edit task" : "Add task",
    `<form id="task-form" data-id="${e(task?.id)}" class="form-grid">
      ${field("Task", "title", "text", task?.title, 'required maxlength="160"')}
      ${field("Owner", "owner", "text", task?.owner, 'required maxlength="60"')}
      ${field("Date", "dueDate", "date", task?.dueDate || date)}
      ${selectField(
        "Priority",
        "priority",
        [
          ["Normal", "Normal"],
          ["High", "High"],
        ],
        task?.priority || "Normal",
      )}
      ${field("Handover note or trigger (optional)", "due", "text", task?.due, 'maxlength="100"')}
      ${formButton(task ? "Save changes" : "Save task")}</form>`,
  );
}
function shiftForm() {
  modal(
    "Add shift plan",
    `<form id="shift-form" class="form-grid">${field("Operator alias", "operator", "text", "", 'required maxlength="60"')}${field("Days from Monday", "days", "number", "6", 'required min="1" max="7"')}${field("Planned hours per day", "hoursPerDay", "number", "8", 'required min="1" max="12" step="0.5"')}<div class="field full"><p style="font-size:12px">Enter gross hours. Verify shift times, overlaps and relief separately.</p></div><button class="primary" type="submit">Add plan</button></form>`,
  );
}
function exportData() {
  const blob = new Blob(
    [
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          mode: "fictional-browser-local-prototype",
          ...state,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "rts-prototype-workspace.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Export downloaded.");
}
function searchModal() {
  modal(
    "Search workspace",
    `<label class="field">Search pages, clients and applicants<input id="global-search" placeholder="Search pages, clients or applicants" autocomplete="off"></label><div id="search-results" style="margin-top:14px"></div>`,
  );
  searchResults("");
}
function searchResults(q) {
  const list = [
    ...nav.filter(([id]) => account.canSee(id)).map(([id, label]) => ({ id, label, type: "Page" })),
    ...(account.canSee("clients") ? state.clients.map((c) => ({ id: c.id, label: c.name, type: "Client" })) : []),
    ...(account.canSee("recruiting") ? recruiting.search() : []),
  ].filter((x) => x.label.toLowerCase().includes(q.toLowerCase()));
  $("#search-results").innerHTML =
    list
      .map(
        (x) =>
          `<button class="search-result" data-action="search-result" data-kind="${x.type}" data-id="${e(x.id)}"><span>${e(x.label)}</span><small>${x.type}</small></button>`,
      )
      .join("") || empty("No matching pages or clients.");
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-action]");
  if (!b) return;
  const a = b.dataset.action,
    id = b.dataset.id;
  if (Object.hasOwn(views, a)) {
    go(a);
    return;
  }
  if (account.onClick(a, id)) return;
  if (account.gated()) return;
  if (sync.onClick(a)) return;
  if (recruiting.onClick(a, id)) return;
  if (jobs.onClick(a, id)) return;
  if (alerts.onClick(a, id)) return;
  if (docs.onClick(a, id)) return;
  if (a === "close") $("#modal").close();
  if (a === "edit-member") memberForm(id);
  if (a === "assign-shadow") shadowForm(id);
  if (a === "log-shadow") observationForm(id);
  if (a === "review-shadow") shadowReviewForm(id);
  if (a === "finance-entry") financeEntryForm(id);
  if (a === "log-income") cashForm("in");
  if (a === "log-expense") cashForm("out");
  if (a === "edit-bill") billForm(id);
  if (a === "pay-bill") {
    const bill = state.recurringExpenses.find(
      (item) => item.id === id && !item.paused,
    );
    if (bill) cashForm("out", undefined, bill);
  }
  if (a === "nav-fold") {
    const folded = navPrefs().folded;
    setNavPrefs({ folded: folded.includes(id) ? folded.filter((x) => x !== id) : [...folded, id] });
    render();
    $(`[data-action="nav-fold"][data-id="${id}"]`)?.focus();
  }
  if (a === "nav-mini") {
    setNavPrefs({ mini: !navPrefs().mini });
    render();
  }
  if (a === "open-search") {
    document.body.classList.remove("nav-open");
    if (!account.gated()) searchModal();
  }
  if (a === "nav-customize") customizeNav();
  if (a === "nav-up" || a === "nav-down") {
    const [gid, page] = id.split(":");
    const ids = NAV_GROUPS.find(([g]) => g === gid)?.[2] || [];
    const list = groupPages(gid, ids).map((x) => ({ id: x }));
    const order = navPrefs().order;
    setNavPrefs({ order: { ...order, [gid]: move(list, page, a === "nav-up" ? -1 : 1).map((x) => x.id) } });
    customizeNav();
    render();
    $(`[data-action="${a}"][data-id="${id}"]`)?.focus();
  }
  if (a === "nav-reset") {
    setNavPrefs({ folded: [], hidden: [], order: {}, mini: false });
    customizeNav();
    render();
  }
  if (a === "scan-billing") loadBilling("billingScan");
  if (a === "use-bill-email") {
    const it = billing.items.find((x) => x.id === id);
    if (it) {
      expenseDraft = billDraft(it, todayInBangkok());
      billingFrom = it.id;
      if (it.currency && it.currency !== "USD" && it.amountCents) toast(`The email says ${(it.amountCents / 100).toFixed(2)} ${it.currency}. Enter the USD amount.`);
      render();
      const amount = $('#quick-expense [name="amount"]');
      amount?.scrollIntoView({ block: "center", behavior: "smooth" });
      amount?.focus({ preventScroll: true });
    }
  }
  if (a === "ignore-bill-email" || a === "reopen-bill-email") {
    const it = billing.items.find((x) => x.id === id);
    if (it) {
      const status = a === "ignore-bill-email" ? "ignored" : "new";
      it.status = status;
      it.expenseId = "";
      render();
      sync.api("billingMark", { id, status }).catch((err) => { toast(err.message); loadBilling(); });
    }
  }
  if (a === "schedule-tab") {
    scheduleTab = id;
    render();
    $(`[data-action="schedule-tab"][data-id="${id}"]`)?.focus();
  }
  if (a === "expense-reviewed") {
    const entry = state.cashTransactions.find((item) => item.id === id);
    if (entry) {
      entry.reviewed = true;
      save("Marked as reviewed");
      render();
    }
  }
  if (a === "use-template") {
    const t = state.financeKit?.templates.find((x) => x.id === id);
    if (t) {
      billingFrom = "";
      expenseDraft = {
        description: t.description,
        vendor: t.vendor || "",
        amount: t.amountCents ? (t.amountCents / 100).toFixed(2) : "",
        category: t.category,
        clientId: state.clients.some((c) => c.id === t.clientId) ? t.clientId : "",
        date: todayInBangkok(),
      };
      render();
      const amount = $('#quick-expense [name="amount"]');
      amount?.scrollIntoView({ block: "center", behavior: "smooth" });
      amount?.focus({ preventScroll: true });
    }
  }
  if (a === "edit-template") templateForm(id);
  if (a === "organize-templates") organizeTemplates();
  if (["group-up", "group-down", "template-up", "template-down"].includes(a)) {
    const kit = state.financeKit;
    const step = a.endsWith("up") ? -1 : 1;
    if (a.startsWith("group")) kit.groups = move(kit.groups, id, step);
    else {
      // Move within the template's own group.
      const t = kit.templates.find((x) => x.id === id);
      const same = kit.templates.filter((x) => x.groupId === t?.groupId);
      const moved = move(same, id, step);
      let k = 0;
      kit.templates = kit.templates.map((x) => (x.groupId === t?.groupId ? moved[k++] : x));
    }
    save();
    organizeTemplates();
    render();
  }
  if (a === "delete-group") {
    const kit = state.financeKit;
    kit.groups = kit.groups.filter((g) => g.id !== id);
    save("Group deleted; its templates are under Other");
    organizeTemplates();
    render();
  }
  if (a === "delete-template") {
    const kit = state.financeKit;
    kit.templates = kit.templates.filter((t) => t.id !== id);
    finishRecord("Template deleted");
  }
  if (a === "export-expenses") {
    const csv = expensesCsv(state.cashTransactions, { categoryLabel: expenseLabel, clientName });
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `rts-expenses-${todayInBangkok()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (a === "delete-expense") {
    const entry = state.cashTransactions.find((item) => item.id === id);
    if (entry)
      modal(
        "Delete expense?",
        `<p><strong>${e(entry.description)}</strong> · ${money(entry.amountCents / 100)} · ${displayDate(entry.date)}</p><p>It's removed for everyone. ${entry.billId ? "The bill's next due date doesn't change." : ""}</p>`,
        button("Cancel", "close", "secondary") + button("Delete expense", "confirm-delete-expense", "primary", `data-id="${e(id)}"`),
      );
  }
  if (a === "confirm-delete-expense") {
    state.cashTransactions = state.cashTransactions.filter((item) => item.id !== id);
    finishRecord("Expense deleted");
  }
  if (a === "expense-category") {
    expenseFilter = expenseFilter === id ? "all" : id;
    render();
    $(`[data-action="expense-category"][data-id="${id}"]`)?.focus();
  }
  if (a === "edit-cash") {
    const entry = state.cashTransactions.find((item) => item.id === id);
    if (entry) cashForm(entry.direction, id);
  }
  if (a === "new-client") newClient();
  if (a === "client") clientDetail(id);
  if (a === "new-task") taskForm(undefined, id || calendarDate);
  if (a === "edit-task") {
    const task = state.tasks.find((item) => item.id === id);
    if (task) taskForm(task);
  }
  if (
    [
      "calendar-day",
      "calendar-prev",
      "calendar-next",
      "calendar-today",
    ].includes(a)
  )
    changeCalendar(a, id);
  if (a === "client-rank") {
    clientRank = id === "newest" ? "newest" : "worth";
    render();
    $(`[data-action="client-rank"][data-id="${clientRank}"]`)?.focus();
  }
  if (a === "client-photo-remove") {
    const c = state.clients.find((x) => x.id === id);
    if (c) {
      delete c.photo;
      save("Photo removed");
      render();
      clientDetail(id);
    }
  }
  if (a === "client-view") {
    clientView = id;
    render();
    $('[data-action="client-view"][aria-pressed="true"]')?.focus();
  }
  if (a === "new-shift") shiftForm();
  if (a === "chart-week" || a === "chart-team") {
    chartMode = a.split("-")[1];
    render();
  }
  if (a === "remove-shift") {
    state.shifts = state.shifts.filter((s) => s.id !== id);
    log("Removed an operator coverage plan");
    save("Coverage plan removed");
    render();
  }
  if (a === "export") exportData();
  if (a === "reset")
    modal(
      "Reset demo data?",
      `<p>This resets all records and changes in this browser. Export before resetting to keep a copy.</p>`,
      button("Cancel", "close", "secondary") +
        button("Reset demo records", "confirm-reset", "primary"),
    );
  if (a === "upload-local") {
    b.disabled = true;
    dataSync.uploadLocal().then(
      (list) => toast(list.length ? `Moved online: ${list.map(sectionLabel).join(", ")}` : "Nothing to move."),
      (err) => toast(err.message),
    );
  }
  if (a === "confirm-reset") {
    if (dataSync?.enabled()) { $("#modal").close(); toast("Records are online now; reset isn't available."); return; }
    state = seed();
    save("Demo records restored");
    $("#modal").close();
    render();
  }
  if (a === "search-result") {
    $("#modal").close();
    if (b.dataset.kind === "Client") clientDetail(id);
    else if (b.dataset.kind === "Applicant") {
      go("recruiting");
      recruiting.onClick("applicant", id);
    } else go(id);
  }
});
document.addEventListener(
  "toggle",
  (ev) => {
    if (!ev.target.matches?.(".kit-group")) return;
    if (ev.target.open) closedGroups.delete(ev.target.dataset.group);
    else closedGroups.add(ev.target.dataset.group);
  },
  true,
);
document.addEventListener("input", (ev) => {
  const form = ev.target.closest?.("#quick-expense");
  if (!form) return;
  const d = Object.fromEntries(new FormData(form));
  expenseDraft = { ...d, taxDeductible: form.elements.taxDeductible.checked };
});
document.addEventListener("change", (ev) => {
  if (ev.target.matches?.("[data-nav-show]")) {
    const page = ev.target.dataset.navShow;
    const hidden = navPrefs().hidden.filter((x) => x !== page);
    setNavPrefs({ hidden: ev.target.checked ? hidden : [...hidden, page] });
    render();
    return;
  }
  if (ev.target.matches?.("[data-group-name]")) {
    const g = state.financeKit?.groups.find((x) => x.id === ev.target.dataset.groupName);
    const name = ev.target.value.trim().slice(0, 40);
    if (g && name) {
      g.name = name;
      save("Group renamed");
      render();
    }
    return;
  }
  if (ev.target.closest?.("#quick-expense")) {
    const form = ev.target.closest("#quick-expense");
    expenseDraft = { ...Object.fromEntries(new FormData(form)), taxDeductible: form.elements.taxDeductible.checked };
    return;
  }

  const el = ev.target;
  if (alerts.onChange(el) || docs.onChange(el)) return;
  if (el.id === "client-photo" && el.files?.[0]) {
    const c = state.clients.find((x) => x.id === el.dataset.id);
    if (!c) return;
    photoFrom(el.files[0])
      .then((photo) => {
        c.photo = photo;
        log("Updated photo: " + c.name);
        save("Photo saved");
        render();
        clientDetail(c.id);
      })
      .catch((err) => toast(err.message));
    return;
  }
  if (recruiting.onChange(el)) return;
  if (el.dataset.check) {
    const kind = el.dataset.check;
    if (kind === "client-check") {
      const c = state.clients.find((c) => c.id === el.dataset.id);
      c.checks[Number(el.dataset.index)] = el.checked;
      log("Updated onboarding: " + c.name);
      save("Onboarding updated");
      render();
      return;
    }
    const t = state[kind].find((t) => t.id === el.dataset.id);
    t.done = el.checked;
    log((t.done ? "Completed: " : "Reopened: ") + t.title);
    save("Checklist updated");
    render();
  }
  if (el.dataset.stage) {
    const c = state.clients.find((c) => c.id === el.dataset.stage);
    if (!STAGES.includes(el.value)) return;
    c.stage = el.value;
    log("Updated " + c.name + " to " + c.stage);
    save("Pipeline stage updated");
    render();
  }
  if (el.id === "expense-filter") {
    expenseFilter = el.value;
    render();
    $("#expense-filter")?.focus();
  }
  if (el.id === "stage-filter") {
    filter = el.value;
    render();
  }
});
document.addEventListener("input", (ev) => {
  if (recruiting.onInput(ev.target)) return;
  if (alerts.onInput(ev.target) || docs.onInput(ev.target)) return;
  if (ev.target.id === "list-search") {
    query = ev.target.value;
    const start = ev.target.selectionStart;
    render();
    const input = $("#list-search");
    input.focus();
    input.setSelectionRange(start, start);
  }
  if (ev.target.id === "global-search") searchResults(ev.target.value);
});
document.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const f = ev.target,
    d = Object.fromEntries(new FormData(f));
  if (account.onSubmit(f, d)) return;
  if (account.gated()) return;
  if (submitStaffing(f, d)) return;
  if (sync.onSubmit(f, d)) return;
  if (recruiting.onSubmit(f, d)) return;
  if (jobs.onSubmit(f, d)) return;
  if (alerts.onSubmit(f, d)) return;
  if (docs.onSubmit(f, d)) return;
  if (f.id === "quick-expense") {
    const description = String(d.description || "").trim();
    const amountCents = Math.round(Number(d.amount) * 100);
    if (!description || !d.date || d.date > todayInBangkok() || !isExpenseCategory(d.category) || !Number.isSafeInteger(amountCents) || amountCents < 1 || amountCents > 99999999999)
      return toast("Enter a description, amount, category and a date that isn't in the future.");
    const newId = uid();
    state.cashTransactions.unshift({
      id: newId,
      direction: "out",
      description: description.slice(0, 120),
      vendor: String(d.vendor || "").trim().slice(0, 80),
      amountCents,
      category: d.category,
      clientId: state.clients.some((c) => c.id === d.clientId) ? d.clientId : "",
      taxDeductible: f.elements.taxDeductible.checked,
      date: d.date,
    });
    expenseDraft = null;
    if (billingFrom) {
      const it = billing.items.find((x) => x.id === billingFrom);
      if (it) { it.status = "added"; it.expenseId = newId; }
      sync.api("billingMark", { id: billingFrom, status: "added", expenseId: newId }).catch((err) => toast(err.message));
      billingFrom = "";
    }
    if (expenseFilter !== "all" && expenseFilter !== d.category) expenseFilter = "all";
    finishRecord(`Expense logged · ${money(amountCents / 100)}`);
    return;
  }
  if (f.id === "template-form") {
    const kit = (state.financeKit ??= emptyKit());
    const description = String(d.description || "").trim();
    const amountCents = d.amount === "" ? 0 : Math.round(Number(d.amount) * 100);
    if (!description || !isExpenseCategory(d.category) || !Number.isSafeInteger(amountCents) || amountCents < 0 || amountCents > 99999999999) return toast("Enter a description and category.");
    let groupId = d.groupId;
    if (groupId === "__new" || !kit.groups.some((g) => g.id === groupId)) {
      const name = String(d.newGroup || "").trim().slice(0, 40);
      if (!name) return toast("Name the new group.");
      const existing = kit.groups.find((g) => g.name.toLowerCase() === name.toLowerCase());
      groupId = existing ? existing.id : uid();
      if (!existing) kit.groups.push({ id: groupId, name });
    }
    const fields = {
      groupId,
      description: description.slice(0, 120),
      vendor: String(d.vendor || "").trim().slice(0, 80),
      amountCents,
      category: d.category,
      clientId: state.clients.some((c) => c.id === d.clientId) ? d.clientId : "",
    };
    const t = kit.templates.find((x) => x.id === f.dataset.id);
    if (t) Object.assign(t, fields);
    else kit.templates.push({ id: uid(), ...fields });
    finishRecord(t ? "Template saved" : "Template added");
    return;
  }
  if (f.id === "billing-email-form") {
    const email = String(d.email || "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return toast("That email doesn't look right.");
    (state.financeKit ??= emptyKit()).billingEmail = email;
    save("Billing email saved");
    render();
    return;
  }
  if (f.id === "bill-form") {
    const bill = state.recurringExpenses.find(
      (item) => item.id === f.dataset.id,
    );
    const description = d.description.trim();
    const amountCents = Math.round(Number(d.amount) * 100);
    if (
      !description ||
      !d.nextDue ||
      !isExpenseCategory(d.category) ||
      !Number.isSafeInteger(amountCents) ||
      amountCents < 1 ||
      amountCents > 99999999999
    ) {
      return toast("Enter a bill name, category, due date and amount.");
    }
    const dueDay =
      bill?.nextDue === d.nextDue ? bill.dueDay : Number(d.nextDue.slice(-2));
    const fields = {
      description,
      amountCents,
      category: d.category,
      nextDue: d.nextDue,
      dueDay,
      paused: d.status === "paused",
    };
    if (bill) Object.assign(bill, fields);
    else state.recurringExpenses.push({ id: uid(), ...fields });
    finishRecord("Monthly bill saved");
    return;
  }
  if (f.id === "cash-form") {
    const entry = state.cashTransactions.find(
      (item) => item.id === f.dataset.id,
    );
    const amountCents = Math.round(Number(d.amount) * 100);
    const direction = f.dataset.direction;
    const description = d.description.trim();
    if (
      !description ||
      !d.date ||
      d.date > todayInBangkok() ||
      (direction === "out" && !isExpenseCategory(d.category)) ||
      !Number.isSafeInteger(amountCents) ||
      amountCents < 1 ||
      amountCents > 99999999999 ||
      !["in", "out"].includes(direction)
    ) {
      return toast("Enter a payment date, amount and description.");
    }
    const bill = state.recurringExpenses.find(
      (item) => item.id === f.dataset.billId,
    );
    if (
      f.dataset.billId &&
      (!bill ||
        bill.paused ||
        bill.nextDue !== f.dataset.billDue ||
        state.cashTransactions.some(
          (item) => item.billId === bill.id && item.billDue === bill.nextDue,
        ))
    ) {
      return toast(
        "This bill changed or was already paid. Reopen it to continue.",
      );
    }
    const record = {
      id: entry?.id ?? uid(),
      ...(direction === "out"
        ? {
            category: d.category,
            vendor: String(d.vendor || "").trim().slice(0, 80),
            clientId: state.clients.some((c) => c.id === d.clientId) ? d.clientId : "",
            taxDeductible: f.elements.taxDeductible?.checked === true,
          }
        : {}),
      ...(bill ? { billId: bill.id, billDue: bill.nextDue } : {}),
      direction,
      description,
      amountCents,
      date: d.date,
    };
    if (entry) Object.assign(entry, record);
    else state.cashTransactions.unshift(record);
    if (bill) bill.nextDue = nextMonthlyDue(bill.nextDue, bill.dueDay);
    if (
      route === "expenses" &&
      expenseFilter !== "all" &&
      expenseFilter !== d.category
    )
      expenseFilter = "all";
    finishRecord(
      bill
        ? "Payment recorded. Next due date updated."
        : direction === "in"
          ? "Income saved"
          : "Expense saved",
    );
    return;
  }
  if (f.id === "finance-entry-form") {
    const entry = state.ledger.find((item) => item.id === f.dataset.id);
    const values = Object.fromEntries(
      ["sales", "fees", "cost", "cash"].map((key) => [key, Number(d[key])]),
    );
    if (
      Object.values(values).some(
        (value) => !Number.isFinite(value) || value < 0,
      )
    )
      return;
    const record = {
      id: entry?.id ?? uid(),
      period: d.period.trim(),
      ...values,
    };
    if (!record.period) return toast("Enter a reporting period.");
    if (entry) Object.assign(entry, record);
    else state.ledger.unshift(record);
    finishRecord("Finance entry saved");
    return;
  }
  if (f.id === "client-form") {
    if (!d.name.trim() || !d.owner.trim()) return;
    state.clients.unshift({
      id: uid(),
      ...d,
      name: d.name.trim(),
      owner: d.owner.trim(),
      creators: Number(d.creators),
      monthlyValue: Math.max(0, Math.round(Number(d.monthlyValue) || 0)),
      onboardedAt: /^\d{4}-\d{2}-\d{2}$/.test(d.onboardedAt) ? d.onboardedAt : "",
      checks: [false, false, false, false],
    });
    log("Added client: " + d.name);
    save("Client added");
    $("#modal").close();
    render();
  }
  if (f.id === "task-form") {
    const title = d.title.trim();
    const owner = d.owner.trim();
    if (!title || !owner) return toast("Enter a task and owner.");
    const task = state.tasks.find((item) => item.id === f.dataset.id);
    const fields = {
      title,
      owner,
      dueDate: d.dueDate,
      due: d.due.trim(),
      priority: d.priority,
    };
    if (task) Object.assign(task, fields);
    else state.tasks.unshift({ id: uid(), ...fields, done: false });
    if (fields.dueDate) {
      calendarDate = fields.dueDate;
      calendarMonth = calendarDate.slice(0, 7);
    }
    finishRecord("Task saved");
  }
  if (f.id === "shift-form") {
    const days = Number(d.days),
      h = Number(d.hoursPerDay);
    if (!Number.isInteger(days) || days < 1 || days > 7 || h < 1 || h > 12)
      return;
    state.shifts.push({
      id: uid(),
      operator: d.operator,
      days,
      hoursPerDay: h,
      hours: days * h,
    });
    log("Added coverage plan: " + d.operator);
    save("Coverage plan added");
    $("#modal").close();
    render();
  }
  if (f.id === "client-meta") {
    const c = state.clients.find((x) => x.id === f.dataset.id);
    if (!c) return;
    const value = Number(d.monthlyValue);
    if (d.monthlyValue !== "" && (!Number.isFinite(value) || value < 0)) return toast("Enter a monthly value of 0 or more.");
    c.monthlyValue = Math.round(value || 0);
    c.onboardedAt = /^\d{4}-\d{2}-\d{2}$/.test(d.onboardedAt) ? d.onboardedAt : "";
    log("Updated value and onboarding date: " + c.name);
    save("Client saved");
    render();
    clientDetail(c.id);
    return;
  }
  if (f.id === "edit-note") {
    state.clients.find((c) => c.id === f.dataset.id).note = d.note;
    log("Updated a client operational note");
    save("Note saved");
    $("#modal").close();
    render();
  }
  if (f.id === "scenario") {
    try {
      const o = economics(d);
      state.scenario = d;
      save("Scenario saved in this browser");
      $("#scenario-result").innerHTML = resultHTML(o);
    } catch (err) {
      toast(err.message);
    }
  }
});
$(".menu").onclick = () => document.body.classList.toggle("nav-open");
$(".scrim").onclick = () => document.body.classList.remove("nav-open");
$(".search-open").onclick = () => !account.gated() && searchModal();
$(".top-actions .avatar").onclick = () => go("settings");
$("#export").onclick = exportData;
$("#modal").addEventListener("click", (ev) => {
  if (ev.target === $("#modal")) $("#modal").close();
});
window.addEventListener("hashchange", () => {
  query = "";
  filter = "All";
  render();
  window.scrollTo(0, 0);
});
document.addEventListener("keydown", (ev) => {
  if ((ev.metaKey || ev.ctrlKey) && ev.key === "k") {
    ev.preventDefault();
    if (!$("#modal").open && !account.gated()) searchModal();
  }
  if (ev.key === "Escape") document.body.classList.remove("nav-open");
});
account.start();
