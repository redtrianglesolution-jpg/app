export const STAGES = [
  "Introduction",
  "Qualified",
  "Proposal",
  "Signed",
  "Paying",
];
export function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
export function economics({ sales, rate, labour, delivery }) {
  const values = [sales, rate, labour, delivery];
  if (values.some((v) => v === "" || v == null)) return null;
  const [s, r, l, d] = values.map(Number);
  if ([s, r, l, d].some((v) => !Number.isFinite(v) || v < 0) || r > 100)
    throw new Error(
      "Enter non-negative amounts and a fee rate between 0 and 100.",
    );
  const revenue = (s * r) / 100,
    contribution = revenue - l - d;
  return {
    sales: s,
    revenue,
    cost: l + d,
    contribution,
    margin: revenue > 0 ? (contribution / revenue) * 100 : null,
  };
}
export function coverage(shifts, required = 168) {
  const planned = shifts.reduce((sum, s) => sum + Number(s.hours), 0);
  return {
    planned,
    required,
    gap: Math.max(0, required - planned),
    percent: required ? Math.min(100, (planned / required) * 100) : 0,
  };
}
export function totals(entries) {
  return entries.reduce(
    (a, e) => ({
      sales: a.sales + e.sales,
      fees: a.fees + e.fees,
      cost: a.cost + e.cost,
      cash: a.cash + e.cash,
    }),
    { sales: 0, fees: 0, cost: 0, cash: 0 },
  );
}

export function cashFlow(ledger, transactions) {
  let inCents = ledger.reduce(
    (sum, entry) => sum + Math.round(entry.cash * 100),
    0,
  );
  let outCents = 0;
  for (const transaction of transactions) {
    if (transaction.direction === "in") inCents += transaction.amountCents;
    if (transaction.direction === "out") outCents += transaction.amountCents;
  }
  return {
    moneyIn: inCents / 100,
    moneyOut: outCents / 100,
    net: (inCents - outCents) / 100,
  };
}

export function nextMonthlyDue(date, dueDay) {
  const [year, month] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(dueDay, lastDay)))
    .toISOString()
    .slice(0, 10);
}
