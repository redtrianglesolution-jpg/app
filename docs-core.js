// RTS documents: the forms, the wording and the layout of every document the
// Documents page generates. Pure: no DOM and no storage, so the tests can build
// every document in Node. docs-view.js renders the forms and the preview;
// renderPdf() draws the same document model with jsPDF (dist/vendor).
//
// A document is { type, title, ref, date, to, facts, blocks, signatures }.
// blocks: { h } numbered heading · { p } paragraph · { list } bullets ·
//   { table: { head, rows, widths, foot } } · { total: [label, value] } · { note }
// These are working templates written for RTS's service, not legal advice:
// have a lawyer check the agreement and NDA wording once before first use.

export const DOC_TYPES = [
  { id: "service", group: "Clients", prefix: "SA", label: "Service Agreement", sub: "Messaging operations agreement with an agency or creator: scope, standards, fees, reconciliation and term." },
  { id: "proposal", group: "Clients", prefix: "PP", label: "Pilot Proposal", sub: "A short pilot offer for a prospect: scope, coverage, KPIs, commercials and the first two weeks." },
  { id: "invoice", group: "Clients", prefix: "INV", label: "Client Invoice", sub: "Fee on eligible collected sales plus fixed lines, with due date and payment instructions." },
  { id: "offer", group: "Operators", prefix: "OF", label: "Operator Offer", sub: "Role, shift, trial, pay basis and the weekly / bi-weekly payout schedule." },
  { id: "nda", group: "Operators", prefix: "NDA", label: "Operator NDA & Conduct", sub: "Confidentiality of creator and fan data, account security and RTS conduct standards." },
  { id: "payout", group: "Operators", prefix: "PAY", label: "Payout Statement", sub: "Hours, commission, bonus and deductions for one payout period." },
  { id: "warning", group: "Operators", prefix: "WW", label: "Written Warning", sub: "A documented conduct or quality warning with the expected change and review date." },
];
export const docType = (id) => DOC_TYPES.find((t) => t.id === id);

export const CONDUCT = [
  "Write only in the creator-approved voice, inside the creator's boundaries and price guide.",
  "Never claim to be anyone the creator has not approved, and never promise to meet a fan.",
  "Stop and escalate to the lead at once if a fan may be under 18 or seems in distress.",
  "Keep every conversation on the platform: no personal contact details, no off-platform payments.",
  "Do not copy, screenshot, download or share creator content, fan data or chat logs.",
  "Use only the accounts, devices and access RTS assigns; never share logins or 2FA codes.",
  "Write a handover note at the end of every shift: open chats, promises made, fan notes.",
];
const POLICIES = ["Creator voice and boundaries", "Identity or meet-up promise", "Minor or distress escalation", "Off-platform contact", "Data handling / screenshots", "Account security", "Handover notes", "Attendance / punctuality", "Quality score", "Other"];

const ROLES = ["Chat Operator", "Senior Chat Operator", "Shift Lead", "Trainee Operator", "Quality Reviewer"];
const SHIFTS = ["Morning 06:00–14:00 (Bangkok)", "Afternoon 14:00–22:00 (Bangkok)", "Night 22:00–06:00 (Bangkok)", "Custom (see note)"];

// Each field: [name, label, type, default, extra]. type: text | email | date |
// number | money | percent | select | textarea. extra: { options, full, placeholder, min, step }.
export const FIELDS = {
  service: [
    ["client", "Client legal name", "text", "", { placeholder: "Meridian Agency Ltd", required: true, pick: "client" }],
    ["clientType", "Client type", "select", "Agency", { options: ["Agency", "Creator"] }],
    ["contact", "Client signatory", "text", "", { placeholder: "Name of the person signing" }],
    ["contactEmail", "Client email", "email", ""],
    ["pages", "Creator pages covered", "number", "1", { min: 1 }],
    ["coverage", "Coverage", "select", "24/7, three shifts", { options: ["24/7, three shifts", "16 hours a day, two shifts", "8 hours a day, one shift", "Custom (see note)"] }],
    ["start", "Start date", "date", "@today"],
    ["term", "Initial term (months)", "number", "3", { min: 1 }],
    ["feeModel", "Fee model", "select", "Percent of eligible collected sales", { options: ["Percent of eligible collected sales", "Flat monthly fee", "Monthly base plus percent"] }],
    ["feePct", "Fee (% of eligible sales)", "percent", "", { placeholder: "e.g. 30" }],
    ["base", "Monthly base fee (USD)", "money", "", { placeholder: "Only for flat or base + %" }],
    ["billing", "Billing cycle", "select", "Weekly", { options: ["Weekly", "Bi-weekly", "Monthly"] }],
    ["dueDays", "Payment due (days after invoice)", "number", "7", { min: 0 }],
    ["notice", "Notice period (days)", "number", "14", { min: 0 }],
    ["law", "Governing law", "text", "", { placeholder: "Leave blank to fill in with counsel" }],
    ["note", "Extra terms or coverage note", "textarea", "", { full: true }],
  ],
  proposal: [
    ["client", "Prospect", "text", "", { required: true, pick: "client" }],
    ["contact", "Prepared for", "text", "", { placeholder: "Contact name" }],
    ["pages", "Creator pages in the pilot", "number", "1", { min: 1 }],
    ["weeks", "Pilot length (weeks)", "number", "2", { min: 1 }],
    ["hours", "Coverage hours per day", "number", "16", { min: 1, max: 24 }],
    ["operators", "Operators assigned", "number", "3", { min: 1 }],
    ["start", "Proposed start", "date", "@today"],
    ["feeModel", "Pilot fee", "select", "Percent of eligible collected sales", { options: ["Percent of eligible collected sales", "Flat pilot fee", "No fee during pilot"] }],
    ["feePct", "Fee (% of eligible sales)", "percent", ""],
    ["flat", "Flat pilot fee (USD)", "money", ""],
    ["kpiResponse", "Target first-reply time (minutes)", "number", "5", { min: 1 }],
    ["kpiSph", "Target sales per operator hour (USD)", "money", ""],
    ["kpiQa", "Target QA score (%)", "percent", "90"],
    ["note", "Context from the intro call", "textarea", "", { full: true, placeholder: "What they told us: current setup, pain points, goals" }],
  ],
  invoice: [
    ["client", "Bill to", "text", "", { required: true, pick: "client" }],
    ["clientAddress", "Client address / email", "textarea", "", { rows: 2 }],
    ["date", "Invoice date", "date", "@today"],
    ["due", "Due date", "date", "@today+7"],
    ["periodFrom", "Period from", "date", "@today-7"],
    ["periodTo", "Period to", "date", "@today-1"],
    ["sales", "Eligible collected sales (USD)", "money", "", { placeholder: "From the reconciliation" }],
    ["feePct", "Fee (%)", "percent", ""],
    ["base", "Fixed fee for the period (USD)", "money", ""],
    ["lines", "Other lines (one per line: description | amount)", "textarea", "", { full: true, placeholder: "Onboarding setup | 250" }],
    ["discount", "Discount (USD)", "money", ""],
    ["payWith", "How the client pays", "paymethods", "", { full: true }],
    ["note", "Note on the invoice", "textarea", "", { full: true }],
  ],
  offer: [
    ["name", "Operator full name", "text", "", { required: true, pick: "operator" }],
    ["telegram", "Telegram", "text", "", { placeholder: "@handle" }],
    ["country", "Country", "text", ""],
    ["role", "Role", "select", "Chat Operator", { options: ROLES }],
    ["start", "Start date", "date", "@today+3"],
    ["shift", "Shift", "select", SHIFTS[0], { options: SHIFTS }],
    ["hours", "Hours per week", "number", "40", { min: 1 }],
    ["trialDays", "Paid trial (days)", "number", "7", { min: 0 }],
    ["rate", "Base pay (USD per hour)", "money", ""],
    ["commission", "Commission (% of attributed sales)", "percent", ""],
    ["schedule", "Payout schedule", "select", "Weekly", { options: ["Weekly", "Bi-weekly"] }],
    ["method", "Payout method", "text", "", { placeholder: "e.g. Wise, GCash, bank transfer" }],
    ["lead", "Reports to", "text", "", { placeholder: "Shift lead" }],
    ["expires", "Offer valid until", "date", "@today+5"],
    ["note", "Extra terms", "textarea", "", { full: true }],
  ],
  nda: [
    ["name", "Operator full name", "text", "", { required: true, pick: "operator" }],
    ["country", "Country of residence", "text", ""],
    ["role", "Role", "select", "Chat Operator", { options: ROLES }],
    ["date", "Effective date", "date", "@today"],
    ["years", "Confidentiality lasts (years after the engagement ends)", "number", "3", { min: 1 }],
    ["law", "Governing law", "text", "", { placeholder: "Leave blank to fill in with counsel" }],
  ],
  payout: [
    ["name", "Operator", "text", "", { required: true, pick: "operator" }],
    ["schedule", "Schedule", "select", "Weekly", { options: ["Weekly", "Bi-weekly"] }],
    ["periodFrom", "Period from", "date", "@today-7"],
    ["periodTo", "Period to", "date", "@today-1"],
    ["payDate", "Payout date", "date", "@today"],
    ["hours", "Hours worked", "number", "", { step: "0.25" }],
    ["rate", "Base pay (USD per hour)", "money", ""],
    ["sales", "Attributed sales (USD)", "money", ""],
    ["commission", "Commission (%)", "percent", ""],
    ["bonus", "Bonus (USD)", "money", ""],
    ["bonusNote", "Bonus reason", "text", ""],
    ["deduction", "Deductions (USD)", "money", ""],
    ["deductionNote", "Deduction reason", "text", ""],
    ["method", "Paid via", "text", ""],
  ],
  warning: [
    ["name", "Operator", "text", "", { required: true, pick: "operator" }],
    ["level", "Warning", "select", "First written warning", { options: ["First written warning", "Final written warning"] }],
    ["date", "Date issued", "date", "@today"],
    ["incident", "Date of the incident", "date", "@today-1"],
    ["policy", "Standard breached", "select", POLICIES[0], { options: POLICIES }],
    ["what", "What happened (facts only)", "textarea", "", { full: true, required: true }],
    ["expect", "What must change", "textarea", "", { full: true }],
    ["review", "Review date", "date", "@today+14"],
    ["issuer", "Issued by", "text", ""],
  ],
};

// ── helpers ───────────────────────────────────────────────────────────────
const s = (d, k) => String(d?.[k] ?? "").trim();
const num = (d, k) => { const n = Number(String(d?.[k] ?? "").replace(/[$,%\s]/g, "")); return Number.isFinite(n) ? n : 0; };
export const usd = (n) => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (n) => `${+n.toFixed(2)}%`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// An empty date prints as a line to fill in by hand.
export function longDate(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : String(iso || "") || "__________";
}
const or = (v, fallback) => (v ? v : fallback);
const blank = "________________";

// "@today+7" style defaults, resolved against a yyyy-mm-dd day.
export function defaults(type, today) {
  const out = {};
  for (const [name, , , def] of FIELDS[type] || []) {
    const m = String(def).match(/^@today([+-]\d+)?$/);
    if (!m) { out[name] = def; continue; }
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + Number(m[1] || 0));
    out[name] = d.toISOString().slice(0, 10);
  }
  return out;
}

export function nextRef(prefix, year, counters) {
  const key = `${prefix}-${year}`;
  const n = (counters[key] || 0) + 1;
  return { ref: `RTS-${prefix}-${year}-${String(n).padStart(4, "0")}`, key, n };
}

export function company(settings = {}) {
  return {
    name: or(String(settings.name || "").trim(), "Red Triangle Solutions"),
    legal: String(settings.legal || "").trim(),
    address: String(settings.address || "").trim(),
    email: String(settings.email || "").trim(),
    telegram: String(settings.telegram || "").trim(),
    signer: String(settings.signer || "").trim(),
    signerTitle: or(String(settings.signerTitle || "").trim(), "Authorised signatory"),
    payment: String(settings.payment || "").trim(),
    payMethods: payMethods(settings),
  };
}

// ── payment methods (printed on invoices) ─────────────────────────────────
// RTS's own receiving details: crypto wallets (most invoices) and bank
// accounts. Kept in the letterhead settings; each invoice picks which to print.
export const PAY_COINS = ["USDT", "USDC", "BTC", "ETH", "SOL", "TRX", "BNB", "TON"];
export const PAY_NETWORKS = ["TRON (TRC-20)", "Ethereum (ERC-20)", "BNB Smart Chain (BEP-20)", "Solana", "Polygon", "Arbitrum One", "Base", "TON", "Bitcoin"];
const B58 = "[1-9A-HJ-NP-Za-km-z]";
const EVM = /^0x[0-9a-fA-F]{40}$/;
const ADDRESS_RULES = [
  [/TRON|TRC/i, new RegExp(`^T${B58}{33}$`), "a TRON address starts with T and has 34 characters"],
  [/Ethereum|ERC|BNB|BEP|BSC|Polygon|Arbitrum|^Base$|Optimism|Avalanche/i, EVM, "an address on this network starts with 0x followed by 40 hex characters"],
  [/Solana/i, new RegExp(`^${B58}{32,44}$`), "a Solana address has 32 to 44 letters and digits"],
  [/Bitcoin/i, new RegExp(`^(bc1[02-9ac-hj-np-z]{11,71}|[13]${B58}{25,34})$`), "a Bitcoin address starts with bc1, 1 or 3"],
  [/TON/i, /^((EQ|UQ|kQ|0Q)[A-Za-z0-9_-]{46}|-?\d:[0-9a-fA-F]{64})$/, "a TON address starts with UQ or EQ and has 48 characters"],
];
const clean = (v, max = 200) => String(v ?? "").trim().slice(0, max);

export function normalizePayMethod(m = {}) {
  const kind = m.kind === "bank" ? "bank" : "crypto";
  const base = { id: clean(m.id, 40), kind, label: clean(m.label, 60), default: Boolean(m.default) };
  if (kind === "crypto") {
    return { ...base, coin: clean(m.coin, 20).toUpperCase(), network: clean(m.network, 60), address: String(m.address ?? "").replace(/\s+/g, "").slice(0, 120), memo: clean(m.memo, 60) };
  }
  return {
    ...base, bankName: clean(m.bankName, 100), accountName: clean(m.accountName, 120), accountNumber: clean(m.accountNumber, 60),
    swift: clean(m.swift, 20).replace(/\s+/g, "").toUpperCase(), iban: clean(m.iban, 50).replace(/\s+/g, "").toUpperCase(),
    routing: clean(m.routing, 40), currency: clean(m.currency, 10).toUpperCase(), bankAddress: clean(m.bankAddress, 200), note: clean(m.note, 200),
  };
}

// "" when the method is fine to print, otherwise what to fix. A wrong address
// loses the money, so a known network's address format is checked.
export function checkPayMethod(input) {
  const m = normalizePayMethod(input);
  const words = String(input?.address ?? "").trim().split(/\s+/).filter(Boolean);
  if (m.kind === "crypto") {
    if (words.length >= 12) return "That looks like a seed phrase. Never store it here: enter only the receiving address.";
    if (!m.coin) return "Choose the coin.";
    if (!m.network) return "Choose the network.";
    if (!m.address) return "Enter the receiving address.";
    const rule = ADDRESS_RULES.find(([net]) => net.test(m.network));
    if (rule && !rule[1].test(m.address)) return `That address doesn't match ${m.network}: ${rule[2]}.`;
    if (!rule && m.address.length < 20) return "That address looks too short.";
    return "";
  }
  if (!m.bankName) return "Enter the bank name.";
  if (!m.accountName) return "Enter the account name.";
  if (!m.accountNumber && !m.iban) return "Enter the account number or IBAN.";
  if (m.swift && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(m.swift)) return "A SWIFT / BIC code has 8 or 11 letters and digits, e.g. KASITHBK.";
  if (m.iban && !/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(m.iban)) return "That IBAN doesn't look right: two letters, two digits, then the account.";
  return "";
}

export function payMethods(settings = {}) {
  return (Array.isArray(settings.payMethods) ? settings.payMethods : []).map(normalizePayMethod).filter((m) => m.id && !checkPayMethod(m));
}

export function payTitle(m) {
  if (m.kind === "crypto") return `${m.coin} on ${m.network}`;
  return `Bank transfer: ${m.bankName}${m.currency ? ` (${m.currency})` : ""}`;
}

// Label / value rows; mono marks values to copy character by character.
export function payRows(m) {
  if (m.kind === "crypto") {
    return [["Coin", m.coin], ["Network", m.network], ["Address", m.address, true], ...(m.memo ? [["Memo / tag", m.memo, true]] : [])];
  }
  return [
    ["Bank", m.bankName], ["Account name", m.accountName],
    ...(m.accountNumber ? [["Account number", m.accountNumber, true]] : []),
    ...(m.iban ? [["IBAN", m.iban, true]] : []),
    ...(m.swift ? [["SWIFT / BIC", m.swift, true]] : []),
    ...(m.routing ? [["Routing / sort code", m.routing, true]] : []),
    ...(m.currency ? [["Currency", m.currency]] : []),
    ...(m.bankAddress ? [["Bank address", m.bankAddress]] : []),
    ...(m.note ? [["Note", m.note]] : []),
  ];
}

export function payWarning(m) {
  return m.kind === "crypto" ? `Send only ${m.coin} on ${m.network}${m.memo ? ", with the memo / tag" : ""}. Another coin or network sent to this address can be lost for good.` : "";
}

// Which methods an invoice prints: the ones ticked on it, else the defaults,
// else the first saved method. "none" means the invoice prints none.
export function pickPayMethods(methods, payWith) {
  if (payWith === "none") return [];
  const ids = String(payWith || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (ids.length) {
    const chosen = ids.map((id) => methods.find((m) => m.id === id)).filter(Boolean);
    if (chosen.length) return chosen;
  }
  const defs = methods.filter((m) => m.default);
  return defs.length ? defs : methods.slice(0, 1);
}

// Lines typed as "description | amount".
export function parseLines(text) {
  return String(text || "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const [desc, amt] = l.split("|").map((x) => x.trim());
    const n = Number(String(amt ?? "").replace(/[$,\s]/g, ""));
    return { desc: desc || "Item", amount: Number.isFinite(n) ? n : 0 };
  });
}

export function invoiceTotals(d) {
  const sales = num(d, "sales"), feePct = num(d, "feePct"), base = num(d, "base"), discount = num(d, "discount");
  const lines = [];
  if (sales && feePct) lines.push({ desc: `RTS fee: ${pct(feePct)} of eligible collected sales (${usd(sales)})`, amount: Math.round(sales * feePct) / 100 });
  if (base) lines.push({ desc: "Fixed service fee for the period", amount: base });
  lines.push(...parseLines(d.lines));
  const subtotal = lines.reduce((a, l) => a + l.amount, 0);
  const total = Math.max(0, subtotal - discount);
  return { lines, subtotal, discount, total };
}

export function payoutTotals(d) {
  const base = Math.round(num(d, "hours") * num(d, "rate") * 100) / 100;
  const commission = Math.round(num(d, "sales") * num(d, "commission")) / 100;
  const bonus = num(d, "bonus"), deduction = num(d, "deduction");
  const gross = base + commission + bonus;
  return { base, commission, bonus, deduction, gross, net: Math.max(0, gross - deduction) };
}

function feeText(d) {
  const model = s(d, "feeModel"), p = num(d, "feePct"), base = num(d, "base");
  if (model.startsWith("Flat")) return `a flat fee of ${base ? usd(base) : blank} per month`;
  if (model.startsWith("Monthly base")) return `a base fee of ${base ? usd(base) : blank} per month plus ${p ? pct(p) : blank} of Eligible Collected Sales`;
  return `${p ? pct(p) : blank} of Eligible Collected Sales`;
}

// ── builders ──────────────────────────────────────────────────────────────
const BUILD = {
  service(d, co) {
    const client = or(s(d, "client"), "[Client]");
    const law = s(d, "law");
    return {
      title: "Service Agreement",
      to: [client, s(d, "contact"), s(d, "contactEmail")],
      facts: [["Client", client], ["Type", s(d, "clientType")], ["Pages", s(d, "pages")], ["Start", longDate(s(d, "start"))], ["Term", `${num(d, "term") || 1} months`], ["Billing", s(d, "billing")]],
      blocks: [
        { h: "Parties" },
        { p: `This agreement is between ${co.legal || co.name} ("RTS") and ${client} ("the Client"), a creator ${s(d, "clientType") === "Creator" ? "" : "management "}${s(d, "clientType").toLowerCase() || "agency"}. It starts on ${longDate(s(d, "start"))}.` },
        { h: "Services" },
        { p: `RTS runs fan messaging for ${num(d, "pages") || 1} creator page${(num(d, "pages") || 1) === 1 ? "" : "s"} named by the Client, in the creator-approved voice. Coverage: ${s(d, "coverage").replace(/ \(see note\)/, "")}. The service includes:` },
        { list: ["Trained operators on scheduled shifts, with a named shift lead.", "Written handover notes at every shift change, so fans are remembered accurately.", "Quality review of a sample of conversations each week, with scores shared with the Client.", "A weekly report: hours covered, response times, sales handled and open issues."] },
        { h: "What the Client provides" },
        { list: ["Platform access for the agreed pages, set up so access can be removed at any time.", "A voice and boundaries guide for each creator, a price guide and an approved content vault.", "Confirmation that every creator is over 18, consented to managed messaging and follows the platform's terms.", "Approvals and answers within one business day, and notice of any change in pricing or boundaries."] },
        { h: "Standards RTS operators follow" },
        { list: CONDUCT.slice(0, 5) },
        { h: "Fees and billing" },
        { p: `The Client pays RTS ${feeText(d)}. RTS invoices ${s(d, "billing").toLowerCase()}, and invoices are due ${num(d, "dueDays")} days after they are issued.` },
        { p: "Eligible Collected Sales are sales actually collected on the platform from conversations RTS handled during the period, net of the platform's fee, refunds and chargebacks. Both parties reconcile them from the platform's own earnings statement before each invoice." },
        { h: "Confidentiality and data" },
        { p: "Each party keeps the other's business information confidential. RTS uses creator content and fan information only to deliver the service, does not copy it outside the platform, and returns or deletes working notes when the agreement ends. Access is limited to the operators and leads assigned to the Client." },
        { h: "Term and ending the agreement" },
        { p: `The initial term is ${num(d, "term") || 1} month${num(d, "term") === 1 ? "" : "s"}. After that it continues month to month. Either party can end it with ${num(d, "notice")} days' written notice, or immediately if the other party seriously breaches it and does not fix the breach within 5 days of written notice. Fees earned up to the end date remain payable.` },
        { h: "General" },
        { p: `Neither party is liable for indirect or lost-profit losses. Each party's total liability is limited to the fees paid in the three months before the claim, except for breach of confidentiality.${law ? ` This agreement is governed by the laws of ${law}.` : ""}` },
        ...(s(d, "note") ? [{ h: "Additional terms" }, { p: s(d, "note") }] : []),
      ],
      signatures: [
        { label: `For ${co.name}`, name: co.signer, title: co.signerTitle },
        { label: `For ${client}`, name: s(d, "contact"), title: "Authorised signatory" },
      ],
    };
  },

  proposal(d, co) {
    const client = or(s(d, "client"), "[Prospect]");
    const weeks = num(d, "weeks") || 2, hours = num(d, "hours") || 16, ops = num(d, "operators") || 1;
    const fee = s(d, "feeModel").startsWith("Flat") ? `Flat pilot fee: ${num(d, "flat") ? usd(num(d, "flat")) : blank}` : s(d, "feeModel").startsWith("No fee") ? "No fee during the pilot. Standard terms apply if you continue." : `${num(d, "feePct") ? pct(num(d, "feePct")) : blank} of eligible collected sales during the pilot`;
    return {
      title: "Pilot Proposal",
      to: [client, s(d, "contact") && `Attn: ${s(d, "contact")}`],
      facts: [["Pages", String(num(d, "pages") || 1)], ["Length", `${weeks} weeks`], ["Coverage", `${hours} h / day`], ["Operators", String(ops)], ["Start", longDate(s(d, "start"))]],
      blocks: [
        { h: "Why a pilot" },
        { p: `A ${weeks}-week pilot lets ${client} measure RTS on real conversations before committing. We cover ${num(d, "pages") || 1} page${(num(d, "pages") || 1) === 1 ? "" : "s"}, report every week and agree the numbers with you from the platform's own statement.` },
        ...(s(d, "note") ? [{ p: s(d, "note") }] : []),
        { h: "Scope and coverage" },
        { table: { head: ["Item", "Pilot"], widths: [0.45, 0.55], rows: [["Coverage", `${hours} hours a day, ${weeks * 7} days`], ["Team", `${ops} trained operator${ops === 1 ? "" : "s"} and a shift lead`], ["Operator hours", `about ${hours * weeks * 7} hours in total`], ["Quality", "Weekly QA review of sampled chats"], ["Reporting", "Weekly report and a review call"]] } },
        { h: "Targets we report against" },
        { table: { head: ["KPI", "Target"], widths: [0.6, 0.4], rows: [["First reply to a new message", `under ${num(d, "kpiResponse") || 5} minutes`], ["Sales per operator hour", num(d, "kpiSph") ? usd(num(d, "kpiSph")) : "set in week 1 from your baseline"], ["QA score", `${num(d, "kpiQa") || 90}% or higher`], ["Boundary or policy breaches", "zero"]] } },
        { h: "What we need from you" },
        { list: ["Platform access for the pilot pages.", "Each creator's voice and boundaries guide, price guide and content vault.", "A contact who can answer questions within one business day."] },
        { h: "Commercials" },
        { p: fee },
        { h: "First two weeks" },
        { table: { head: ["When", "What happens"], widths: [0.25, 0.75], rows: [["Days 1–2", "Access set up, guides read, fan notes and pricing loaded"], ["Days 3–7", "Operators live with the lead reviewing; first weekly report"], ["Week 2", "Full coverage; tune scripts and pricing from the data"], [`End of week ${weeks}`, "Results call: continue on a Service Agreement, adjust, or stop"]] } },
        { note: `Prepared by ${co.name}${co.email ? " · " + co.email : ""}${co.telegram ? " · Telegram " + co.telegram : ""}. Figures are targets, not guarantees.` },
      ],
      signatures: [],
    };
  },

  invoice(d, co) {
    const t = invoiceTotals(d);
    const client = or(s(d, "client"), "[Client]");
    return {
      title: "Invoice",
      to: [client, ...s(d, "clientAddress").split("\n")],
      facts: [["Invoice date", longDate(s(d, "date"))], ["Due", longDate(s(d, "due"))], ["Period", `${longDate(s(d, "periodFrom"))} – ${longDate(s(d, "periodTo"))}`]],
      blocks: [
        { table: { head: ["Description", "Amount (USD)"], widths: [0.72, 0.28], align: ["left", "right"], rows: t.lines.length ? t.lines.map((l) => [l.desc, usd(l.amount)]) : [["Add the eligible sales and fee, or a line", usd(0)]], foot: [["Subtotal", usd(t.subtotal)], ...(t.discount ? [["Discount", usd(-t.discount)]] : [])] } },
        { total: ["Total due", usd(t.total)] },
        ...howToPay(co, s(d, "payWith")),
        { p: `Please quote the invoice number with your payment. Eligible collected sales are taken from the platform's earnings statement for the period, net of platform fees, refunds and chargebacks.` },
        ...(s(d, "note") ? [{ note: s(d, "note") }] : []),
      ],
      signatures: [],
      unnumbered: true,
    };
  },

  offer(d, co) {
    const name = or(s(d, "name"), "[Operator]");
    const first = name.split(" ")[0];
    const rate = num(d, "rate"), comm = num(d, "commission");
    const pay = [rate ? `${usd(rate)} per hour worked` : "", comm ? `${pct(comm)} commission on sales attributed to your shifts` : ""].filter(Boolean).join(", plus ") || blank;
    return {
      title: "Offer Letter",
      to: [name, s(d, "telegram"), s(d, "country")],
      facts: [["Role", s(d, "role")], ["Start", longDate(s(d, "start"))], ["Shift", s(d, "shift").replace(/ \(Bangkok\)/, "")], ["Hours", `${num(d, "hours")} / week`], ["Payout", s(d, "schedule")]],
      blocks: [
        { p: `Dear ${first},` },
        { p: `We're pleased to offer you the role of ${s(d, "role")} at ${co.name}, starting on ${longDate(s(d, "start"))}. You'll handle fan conversations for the creators we manage, in each creator's approved voice, as part of a shift team${s(d, "lead") ? ` led by ${s(d, "lead")}` : ""}.` },
        { h: "Schedule" },
        { p: `Shift: ${s(d, "shift")}. About ${num(d, "hours")} hours a week. Log in 10 minutes before your shift to read the handover notes.` },
        { h: "Paid trial" },
        { p: num(d, "trialDays") ? `The first ${num(d, "trialDays")} days are a paid trial. We review your quality score and sales per hour with you at the end of it, and confirm the role or end the engagement.` : "There is no trial period." },
        { h: "Pay" },
        { p: `${pay}. Paid ${s(d, "schedule").toLowerCase()}${s(d, "method") ? ` via ${s(d, "method")}` : ""}, with a payout statement for each period.` },
        { h: "Standards" },
        { p: "You'll sign the RTS NDA & Conduct agreement before your first shift. The core standards:" },
        { list: CONDUCT },
        { h: "Equipment" },
        { p: "A computer (not a phone) with at least 8 GB of RAM, a stable 25 Mbps or faster connection with a backup, and a quiet place to work." },
        ...(s(d, "note") ? [{ h: "Other terms" }, { p: s(d, "note") }] : []),
        { p: `This offer is open until ${longDate(s(d, "expires"))}. Sign below to accept.` },
      ],
      signatures: [
        { label: `For ${co.name}`, name: co.signer, title: co.signerTitle },
        { label: "Accepted by", name, title: s(d, "role") },
      ],
    };
  },

  nda(d, co) {
    const name = or(s(d, "name"), "[Operator]");
    const law = s(d, "law");
    return {
      title: "NDA & Conduct Agreement",
      to: [name, s(d, "country")],
      facts: [["Operator", name], ["Role", s(d, "role")], ["Effective", longDate(s(d, "date"))]],
      blocks: [
        { h: "Why this matters" },
        { p: `${co.name} handles creators' accounts, private content and fans' personal information. This agreement between ${co.legal || co.name} ("RTS") and ${name} sets out how you protect it.` },
        { h: "Confidential information" },
        { p: "Confidential information includes: creators' real identities, contact details and private content; fans' names, messages, spending and any personal details; prices, scripts, playbooks and fan notes; client names and terms; and any login, device or access detail RTS gives you." },
        { h: "What you agree to" },
        { list: ["Use confidential information only to do your work for RTS.", "Never copy, screenshot, photograph, download, forward or store it outside the tools RTS assigns.", "Never reveal a creator's identity or that a page is managed.", "Never contact a creator, client or fan outside the platform, during or after your engagement.", "Report a suspected leak, lost device or exposed login to your lead immediately."] },
        { h: "Account security" },
        { list: ["Use only the accounts and devices RTS assigns, with 2FA on.", "Never share a password, code or session with anyone, including other operators.", "Log out at the end of every shift and never save logins on a shared device."] },
        { h: "Conduct standards" },
        { list: CONDUCT },
        { h: "How long it lasts" },
        { p: `These duties last for the whole engagement and ${num(d, "years") || 3} years after it ends. Duties about fans' personal information and creators' identities never end.` },
        { h: "When the engagement ends" },
        { p: "Hand back any RTS device, delete any working notes and confirm in writing that you have kept nothing. RTS removes your access the same day." },
        { h: "If this agreement is broken" },
        { p: `RTS may end the engagement immediately and use any remedy available under law.${law ? ` This agreement is governed by the laws of ${law}.` : ""}` },
      ],
      signatures: [
        { label: `For ${co.name}`, name: co.signer, title: co.signerTitle },
        { label: "Operator", name, title: s(d, "role") },
      ],
    };
  },

  payout(d, co) {
    const t = payoutTotals(d);
    const name = or(s(d, "name"), "[Operator]");
    const rows = [[`Base pay: ${num(d, "hours")} h × ${usd(num(d, "rate"))}`, usd(t.base)]];
    if (t.commission) rows.push([`Commission: ${pct(num(d, "commission"))} of ${usd(num(d, "sales"))} attributed sales`, usd(t.commission)]);
    if (t.bonus) rows.push([`Bonus${s(d, "bonusNote") ? ": " + s(d, "bonusNote") : ""}`, usd(t.bonus)]);
    return {
      title: "Payout Statement",
      to: [name],
      facts: [["Period", `${longDate(s(d, "periodFrom"))} – ${longDate(s(d, "periodTo"))}`], ["Schedule", s(d, "schedule")], ["Paid on", longDate(s(d, "payDate"))], ["Via", or(s(d, "method"), "—")]],
      blocks: [
        { table: { head: ["Item", "Amount (USD)"], widths: [0.72, 0.28], align: ["left", "right"], rows, foot: [["Gross", usd(t.gross)], ...(t.deduction ? [[`Deductions${s(d, "deductionNote") ? ": " + s(d, "deductionNote") : ""}`, usd(-t.deduction)]] : [])] } },
        { total: ["Net payout", usd(t.net)] },
        { note: "Attributed sales are sales collected on the platform during your shifts, after refunds and chargebacks. Questions about this statement go to your lead within 7 days." },
      ],
      signatures: [],
      unnumbered: true,
    };
  },

  warning(d, co) {
    const name = or(s(d, "name"), "[Operator]");
    const final = s(d, "level").startsWith("Final");
    return {
      title: s(d, "level") || "Written Warning",
      to: [name],
      facts: [["Issued", longDate(s(d, "date"))], ["Incident", longDate(s(d, "incident"))], ["Standard", s(d, "policy")], ["Review", longDate(s(d, "review"))]],
      blocks: [
        { h: "What happened" },
        { p: or(s(d, "what"), blank) },
        { h: "The standard" },
        { p: `This breaches the RTS standard on ${s(d, "policy").toLowerCase()}. The standards you agreed to in your NDA & Conduct agreement:` },
        { list: CONDUCT },
        { h: "What must change" },
        { p: or(s(d, "expect"), "Follow the standard above on every shift.") },
        { h: "What happens next" },
        { p: final ? `This is a final written warning. Another breach of any standard before the review on ${longDate(s(d, "review"))} will end your engagement with RTS.` : `We will review this with you on ${longDate(s(d, "review"))}. A further breach may lead to a final written warning or the end of your engagement.` },
        { note: "Signing confirms you received this warning, not that you agree with it. You can add your comments below or send them to your lead in writing within 3 days." },
      ],
      signatures: [
        { label: "Issued by", name: or(s(d, "issuer"), co.signer), title: s(d, "issuer") ? "" : co.signerTitle },
        { label: "Received by", name, title: "" },
      ],
    };
  },
};

function howToPay(co, payWith) {
  const chosen = pickPayMethods(co.payMethods, payWith);
  if (!chosen.length && !co.payment) return [];
  return [
    { h: chosen.length > 1 ? "How to pay (any one of these)" : "How to pay" },
    ...(chosen.length ? [{ pay: chosen }] : []),
    ...(co.payment ? [{ p: co.payment }] : []),
  ];
}

export function buildDoc(type, data, settings, ref) {
  const co = company(settings);
  // Empty fields fall back to the form's defaults (dates stay empty).
  const d = { ...(data || {}) };
  for (const [name, , , def] of FIELDS[type]) if ((d[name] ?? "") === "" && !String(def).startsWith("@")) d[name] = def;
  data = d;
  const built = BUILD[type](data, co);
  const date = s(data, "date") || s(data, "start") || s(data, "payDate");
  return { type, ref, date: longDate(date), company: co, ...built, to: (built.to || []).filter(Boolean) };
}

// ── preview (HTML) ────────────────────────────────────────────────────────
const h = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export function docHtml(doc) {
  let n = 0;
  const block = (b) => {
    if (b.h) return `<h3><span>${doc.unnumbered ? "" : String(++n).padStart(2, "0")}</span>${h(b.h)}</h3>`;
    if (b.p) return `<p>${h(b.p).replace(/\n/g, "<br>")}</p>`;
    if (b.list) return `<ul>${b.list.map((x) => `<li>${h(x)}</li>`).join("")}</ul>`;
    if (b.note) return `<p class="doc-note">${h(b.note)}</p>`;
    if (b.pay) return `<div class="doc-pay">${b.pay.map((m) => `<section class="doc-pay-card"><strong>${h(payTitle(m))}</strong><dl>${payRows(m).map(([k, v, mono]) => `<div><dt>${h(k)}</dt><dd${mono ? ' class="mono"' : ""}>${h(v)}</dd></div>`).join("")}</dl>${payWarning(m) ? `<p class="doc-pay-warn">${h(payWarning(m))}</p>` : ""}</section>`).join("")}</div>`;
    if (b.total) return `<div class="doc-total"><span>${h(b.total[0])}</span><strong>${h(b.total[1])}</strong></div>`;
    if (b.table) {
      const t = b.table, al = (i) => (t.align?.[i] === "right" ? ' class="r"' : "");
      return `<table><thead><tr>${t.head.map((x, i) => `<th${al(i)}>${h(x)}</th>`).join("")}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((x, i) => `<td${al(i)}>${h(x)}</td>`).join("")}</tr>`).join("")}</tbody>${t.foot?.length ? `<tfoot>${t.foot.map((r) => `<tr><td>${h(r[0])}</td><td class="r">${h(r[1])}</td></tr>`).join("")}</tfoot>` : ""}</table>`;
    }
    return "";
  };
  const co = doc.company;
  return `<article class="doc-paper">
  <header class="doc-band"><div class="doc-brand"><i aria-hidden="true"></i><span>${h(co.name)}</span></div><div class="doc-kind">${h(doc.title)}</div></header>
  <div class="doc-meta"><div class="doc-to">${doc.to.length ? `<small>${doc.type === "invoice" ? "Bill to" : doc.type === "proposal" ? "Prepared for" : "To"}</small>${doc.to.map((x, i) => (i ? `<div>${h(x)}</div>` : `<strong>${h(x)}</strong>`)).join("")}` : ""}</div><div class="doc-ref"><small>Ref</small><strong>${h(doc.ref)}</strong>${doc.date ? `<div>${h(doc.date)}</div>` : ""}</div></div>
  ${doc.facts?.length ? `<dl class="doc-facts">${doc.facts.map(([k, v]) => `<div><dt>${h(k)}</dt><dd>${h(v || "—")}</dd></div>`).join("")}</dl>` : ""}
  <div class="doc-body">${doc.blocks.map(block).join("")}</div>
  ${doc.signatures?.length ? `<div class="doc-sign">${doc.signatures.map((sg) => `<div><small>${h(sg.label)}</small><div class="line"></div><strong>${h(sg.name || "Name")}</strong><span>${h(sg.title || "")}</span><span>Date: ____________</span></div>`).join("")}</div>` : ""}
  <footer class="doc-foot"><span>${h(co.name)}${co.email ? " · " + h(co.email) : ""} · Confidential</span><span>${h(doc.ref)}</span></footer>
</article>`;
}

// ── PDF (jsPDF) ───────────────────────────────────────────────────────────
// Standard PDF fonts only cover Latin-1: swap typographic characters and drop
// anything else rather than print garbage.
export function pdfText(v) {
  return String(v ?? "")
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...")
    .replace(/×/g, "x").replace(/·/g, "|").replace(/△/g, "")
    .replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/g, "");
}

const INK = [24, 24, 24], RED = [218, 41, 28], MUTED = [110, 110, 110], RULE = [222, 222, 222], ZEBRA = [246, 246, 246];

export function renderPdf(doc, JsPDF) {
  const pdf = new JsPDF({ unit: "mm", format: "a4", orientation: "portrait" }); // always A4, every page
  const W = 210, H = 297, M = 18, CW = W - 2 * M;
  let y = 0;
  const T = (v) => pdfText(v);
  const color = (c) => pdf.setTextColor(c[0], c[1], c[2]);
  const font = (style, size, c = INK) => { pdf.setFont("helvetica", style); pdf.setFontSize(size); color(c); };
  const tri = (x, yy, size) => { pdf.setFillColor(RED[0], RED[1], RED[2]); pdf.triangle(x, yy + size, x + size / 2, yy, x + size, yy + size, "F"); };
  const co = doc.company;

  const band = (first) => {
    pdf.setFillColor(INK[0], INK[1], INK[2]);
    pdf.rect(0, 0, W, first ? 30 : 14, "F");
    pdf.setFillColor(RED[0], RED[1], RED[2]);
    pdf.rect(0, first ? 30 : 14, W, 0.9, "F");
    tri(M, first ? 10.5 : 4.5, first ? 7 : 5);
    font("bold", first ? 10 : 8, [255, 255, 255]);
    pdf.setCharSpace(first ? 0.9 : 0.6);
    pdf.text(T(co.name.toUpperCase()), M + (first ? 10 : 7.5), first ? 16.6 : 8.6);
    pdf.setCharSpace(0);
    font("normal", first ? 15 : 9, [255, 255, 255]);
    pdf.text(T(doc.title), W - M, first ? 17 : 8.6, { align: "right" });
    y = first ? 42 : 24;
  };
  const ensure = (need) => { if (y + need > H - 20) { pdf.addPage(); band(false); } };
  const para = (text, size = 9.6, style = "normal", c = INK, lead = 1.45, indent = 0) => {
    font(style, size, c);
    const lines = pdf.splitTextToSize(T(text), CW - indent);
    const lh = (size * 0.3528) * lead;
    for (const line of lines) { ensure(lh); pdf.text(line, M + indent, y + lh * 0.75); y += lh; }
  };

  band(true);
  // Addressee and reference
  const top = y;
  if (doc.to.length) {
    font("bold", 7, MUTED); pdf.setCharSpace(0.6);
    pdf.text(T(doc.type === "invoice" ? "BILL TO" : doc.type === "proposal" ? "PREPARED FOR" : "TO"), M, y); pdf.setCharSpace(0);
    y += 5;
    doc.to.forEach((line, i) => { font(i ? "normal" : "bold", i ? 9 : 11); pdf.text(T(line), M, y); y += i ? 4.4 : 5.2; });
  }
  let ry = top;
  font("bold", 7, MUTED); pdf.setCharSpace(0.6); pdf.text("REF", W - M, ry, { align: "right" }); pdf.setCharSpace(0);
  ry += 5; font("bold", 10); pdf.text(T(doc.ref), W - M, ry, { align: "right" });
  if (doc.date) { ry += 4.6; font("normal", 9, MUTED); pdf.text(T(doc.date), W - M, ry, { align: "right" }); }
  y = Math.max(y, ry) + 6;

  // Facts strip
  if (doc.facts?.length) {
    const cols = Math.min(doc.facts.length, 6), cw = CW / cols;
    const rows = Math.ceil(doc.facts.length / cols);
    pdf.setFillColor(ZEBRA[0], ZEBRA[1], ZEBRA[2]);
    pdf.rect(M, y, CW, rows * 13 + 2, "F");
    pdf.setFillColor(RED[0], RED[1], RED[2]);
    pdf.rect(M, y, 1.2, rows * 13 + 2, "F");
    doc.facts.forEach(([k, v], i) => {
      const x = M + 5 + (i % cols) * cw, yy = y + 6 + Math.floor(i / cols) * 13;
      font("bold", 6.5, MUTED); pdf.setCharSpace(0.5); pdf.text(T(String(k).toUpperCase()), x, yy); pdf.setCharSpace(0);
      // Long values shrink, then get cut with "...", so the strip stays one line.
      let text = T(v || "-"), size = 9;
      font("bold", size);
      while (pdf.getTextWidth(text) > cw - 7 && size > 7.5) { size -= 0.5; pdf.setFontSize(size); }
      while (pdf.getTextWidth(text) > cw - 7 && text.length > 4) text = text.slice(0, -4) + "...";
      pdf.text(text, x, yy + 5);
    });
    y += rows * 13 + 10;
  }

  let n = 0;
  for (const b of doc.blocks) {
    if (b.h) {
      ensure(14); y += 3;
      const label = doc.unnumbered ? "" : String(++n).padStart(2, "0");
      if (label) { font("bold", 8.5, RED); pdf.text(label, M, y + 3); }
      font("bold", 8.5); pdf.setCharSpace(0.7);
      pdf.text(T(b.h.toUpperCase()), M + (label ? 8 : 0), y + 3); pdf.setCharSpace(0);
      y += 7;
    } else if (b.p) { para(b.p); y += 2.2; }
    else if (b.note) { y += 2; para(b.note, 8, "italic", MUTED, 1.4); y += 2; }
    else if (b.list) {
      for (const item of b.list) {
        font("normal", 9.6);
        const lines = pdf.splitTextToSize(T(item), CW - 6);
        const lh = 9.6 * 0.3528 * 1.45;
        ensure(lh * Math.min(lines.length, 2));
        pdf.setFillColor(RED[0], RED[1], RED[2]); pdf.rect(M + 0.6, y + lh * 0.45, 1.6, 1.6, "F");
        lines.forEach((line) => { ensure(lh); pdf.text(line, M + 6, y + lh * 0.75); y += lh; });
        y += 0.8;
      }
      y += 1.8;
    } else if (b.table) {
      const t = b.table, widths = (t.widths || t.head.map(() => 1 / t.head.length)).map((w) => w * CW);
      const right = (i) => t.align?.[i] === "right";
      const cellX = (i) => M + widths.slice(0, i).reduce((a, w) => a + w, 0);
      const row = (cells, opts = {}) => {
        font(opts.bold ? "bold" : "normal", opts.size || 9, opts.color || INK);
        const wrapped = cells.map((c, i) => pdf.splitTextToSize(T(c), widths[i] - 6));
        const hgt = Math.max(...wrapped.map((w) => w.length)) * 4.2 + 4;
        ensure(hgt);
        if (opts.fill) { pdf.setFillColor(opts.fill[0], opts.fill[1], opts.fill[2]); pdf.rect(M, y, CW, hgt, "F"); }
        wrapped.forEach((w, i) => w.forEach((line, j) => {
          const x = right(i) ? cellX(i) + widths[i] - 3 : cellX(i) + 3;
          pdf.text(line, x, y + 5.6 + j * 4.2, right(i) ? { align: "right" } : undefined);
        }));
        y += hgt;
      };
      ensure(18);
      row(t.head.map((x) => x.toUpperCase()), { bold: true, size: 7.5, color: [255, 255, 255], fill: INK });
      t.rows.forEach((r, i) => row(r, { fill: i % 2 ? ZEBRA : null }));
      pdf.setDrawColor(RULE[0], RULE[1], RULE[2]); pdf.setLineWidth(0.3); pdf.line(M, y, W - M, y);
      for (const f of t.foot || []) {
        font("normal", 9, MUTED);
        ensure(7);
        pdf.text(T(f[0]), W - M - 48, y + 5, { align: "right" });
        font("bold", 9); pdf.text(T(f[1]), W - M - 3, y + 5, { align: "right" });
        y += 6.5;
      }
      y += 4;
    } else if (b.pay) {
      // One box per method; addresses in Courier so every character is clear.
      for (const m of b.pay) {
        const LW = 34, VW = CW - 10 - LW;
        const rows = payRows(m).map(([k, v, mono]) => {
          font(mono ? "normal" : "bold", 9);
          if (mono) pdf.setFont("courier", "bold");
          return { k, mono, lines: pdf.splitTextToSize(T(v), VW) };
        });
        font("italic", 7.8, MUTED);
        const warn = payWarning(m) ? pdf.splitTextToSize(T(payWarning(m)), CW - 10) : [];
        const hgt = 11 + rows.reduce((a, r) => a + r.lines.length * 4.4 + 1.4, 0) + (warn.length ? warn.length * 3.6 + 2 : 0) + 3;
        ensure(hgt + 3);
        pdf.setFillColor(ZEBRA[0], ZEBRA[1], ZEBRA[2]); pdf.rect(M, y, CW, hgt, "F");
        pdf.setFillColor(RED[0], RED[1], RED[2]); pdf.rect(M, y, 1.2, hgt, "F");
        let yy = y + 7;
        font("bold", 10); pdf.text(T(payTitle(m)), M + 5, yy);
        yy += 5.6;
        for (const r of rows) {
          font("bold", 6.8, MUTED); pdf.setCharSpace(0.4); pdf.text(T(r.k.toUpperCase()), M + 5, yy + 0.2); pdf.setCharSpace(0);
          if (r.mono) { pdf.setFont("courier", "bold"); pdf.setFontSize(9); color(INK); } else font("bold", 9);
          r.lines.forEach((line, j) => pdf.text(line, M + 5 + LW, yy + j * 4.4 + 0.2));
          yy += r.lines.length * 4.4 + 1.4;
        }
        if (warn.length) { yy += 1; font("italic", 7.8, RED); warn.forEach((line, j) => pdf.text(line, M + 5, yy + j * 3.6)); }
        y += hgt + 3;
      }
      y += 2;
    } else if (b.total) {
      ensure(18);
      pdf.setFillColor(INK[0], INK[1], INK[2]); pdf.rect(W - M - 86, y, 86, 14, "F");
      pdf.setFillColor(RED[0], RED[1], RED[2]); pdf.rect(W - M - 86, y, 1.4, 14, "F");
      font("bold", 7.5, [200, 200, 200]); pdf.setCharSpace(0.6); pdf.text(T(b.total[0].toUpperCase()), W - M - 80, y + 8.6); pdf.setCharSpace(0);
      font("bold", 14, [255, 255, 255]); pdf.text(T(b.total[1]), W - M - 4, y + 9.4, { align: "right" });
      y += 22;
    }
  }

  if (doc.signatures?.length) {
    ensure(40); y += 8;
    const sw = (CW - 12) / 2;
    doc.signatures.forEach((sg, i) => {
      const x = M + i * (sw + 12);
      font("bold", 7, MUTED); pdf.setCharSpace(0.5); pdf.text(T(sg.label.toUpperCase()), x, y); pdf.setCharSpace(0);
      pdf.setDrawColor(INK[0], INK[1], INK[2]); pdf.setLineWidth(0.35); pdf.line(x, y + 16, x + sw, y + 16);
      font("bold", 9.5); pdf.text(T(sg.name || "Name: __________________"), x, y + 21.5);
      font("normal", 8.5, MUTED);
      if (sg.title) pdf.text(T(sg.title), x, y + 26);
      pdf.text("Date: ______________", x, y + (sg.title ? 30.5 : 26));
    });
    y += 34;
  }

  const pages = pdf.internal.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    pdf.setPage(i);
    pdf.setDrawColor(RULE[0], RULE[1], RULE[2]); pdf.setLineWidth(0.3); pdf.line(M, H - 14, W - M, H - 14);
    tri(M, H - 11.2, 3);
    font("normal", 7.5, MUTED);
    pdf.text(T(`${co.legal || co.name}${co.email ? "  |  " + co.email : ""}  |  Confidential`), M + 5, H - 8.6);
    pdf.text(T(`${doc.ref}   ${i} / ${pages}`), W - M, H - 8.6, { align: "right" });
  }
  return pdf;
}

export function fileName(doc) {
  const who = String(doc.to[0] || "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return `${doc.ref}${who ? "-" + who : ""}.pdf`;
}
