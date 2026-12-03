// Finance helpers for the Expenses page: what's due soon, monthly spend,
// expenses that need a second look, quick-log templates and the Excel export.
// Pure: dates are "YYYY-MM-DD" strings in Bangkok time, money is in cents.

export const addDays = (date, n) => {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Active monthly bills due within `days` (overdue ones included), soonest first.
export function dueNext(bills, today, days = 30) {
  const until = addDays(today, days);
  return (bills || [])
    .filter((b) => !b.paused && b.nextDue && b.nextDue <= until)
    .sort((a, b) => a.nextDue.localeCompare(b.nextDue))
    .map((b) => ({ ...b, status: b.nextDue < today ? "Overdue" : b.nextDue === today ? "Due today" : "Upcoming" }));
}

// Money out per month for the last `months` months (oldest first), with the
// biggest categories of each month.
export function monthlySpend(entries, today, months = 6) {
  const out = [];
  const [y, m] = today.slice(0, 7).split("-").map(Number);
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    const key = d.toISOString().slice(0, 7);
    const rows = (entries || []).filter((x) => x.direction === "out" && (x.date || "").startsWith(key));
    const byCat = {};
    for (const r of rows) byCat[r.category || "uncategorized"] = (byCat[r.category || "uncategorized"] || 0) + r.amountCents;
    out.push({
      month: key,
      totalCents: rows.reduce((s, r) => s + r.amountCents, 0),
      count: rows.length,
      categories: Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([category, cents]) => ({ category, cents })),
    });
  }
  return out;
}

// Expenses missing what the books need: a known category or a vendor. One that
// was looked at and marked reviewed drops off the list.
export function needsReview(entries, isCategory) {
  return (entries || [])
    .filter((x) => x.direction === "out" && !x.reviewed)
    .map((x) => ({ entry: x, missing: [!isCategory(x.category) && "category", !String(x.vendor || "").trim() && "vendor"].filter(Boolean) }))
    .filter((x) => x.missing.length)
    .sort((a, b) => (b.entry.date || "").localeCompare(a.entry.date || ""));
}

// Quick-log templates, grouped in the saved group order. Templates whose
// group is gone show under "Other".
export function groupTemplates(kit) {
  const groups = (kit && kit.groups) || [];
  const templates = (kit && kit.templates) || [];
  const known = new Set(groups.map((g) => g.id));
  const out = groups.map((g) => ({ ...g, templates: templates.filter((t) => t.groupId === g.id) }));
  const loose = templates.filter((t) => !known.has(t.groupId));
  if (loose.length) out.push({ id: "", name: "Other", templates: loose });
  return out.filter((g) => g.templates.length || g.id);
}

export function emptyKit() {
  return { groups: [], templates: [], billingEmail: "" };
}

// Moves an item one place up (-1) or down (+1) in a list, by id.
export function move(list, id, step) {
  const i = list.findIndex((x) => x.id === id);
  const j = i + step;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const next = list.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

// What a client costs this month and what's left of what they pay.
export function clientMargin(client, entries, month) {
  const costCents = (entries || [])
    .filter((x) => x.direction === "out" && x.clientId === client.id && (x.date || "").startsWith(month))
    .reduce((s, x) => s + x.amountCents, 0);
  const valueCents = Math.round(Number(client.monthlyValue || 0) * 100);
  return { costCents, valueCents, marginCents: valueCents - costCents };
}

// A CSV that Excel opens directly (UTF-8 with BOM, quoted, CRLF). Cells that
// would start a formula are prefixed with ' so a spreadsheet shows them as text.
export function expensesCsv(entries, { categoryLabel, clientName }) {
  const cell = (v) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const head = ["Date", "Description", "Vendor", "Category", "Client", "Amount (USD)", "Tax deductible", "Recurring bill"];
  const rows = (entries || [])
    .filter((x) => x.direction === "out")
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .map((x) => [x.date, x.description, x.vendor || "", categoryLabel(x.category), x.clientId ? clientName(x.clientId) : "Agency-wide", (x.amountCents / 100).toFixed(2), x.taxDeductible ? "Yes" : "No", x.billId ? "Yes" : "No"]);
  return "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
