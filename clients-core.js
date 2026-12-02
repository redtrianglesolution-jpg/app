// Client ranking for the dashboard. Pure functions, covered by tests/core.test.js.
// Kept out of core.js because the public application form bundles core.js.
// Client leaderboard. "worth": highest monthly value first (USD/month: what
// the client pays RTS, or is expected to). "newest": most recently onboarded
// first; clients with no onboarding date go last. Ties break by name.
export function rankClients(clients, by = "worth") {
  const value = (c) => (Number.isFinite(Number(c.monthlyValue)) ? Number(c.monthlyValue) : 0);
  const date = (c) => (/^\d{4}-\d{2}-\d{2}$/.test(c.onboardedAt || "") ? c.onboardedAt : "");
  const byName = (a, b) => String(a.name).localeCompare(String(b.name));
  const sorted = [...clients].sort(
    by === "newest"
      ? (a, b) => (date(a) && date(b) ? date(b).localeCompare(date(a)) : date(a) ? -1 : date(b) ? 1 : 0) || byName(a, b)
      : (a, b) => value(b) - value(a) || byName(a, b),
  );
  const top = Math.max(0, ...clients.map(value));
  const total = clients.reduce((s, c) => s + value(c), 0);
  return sorted.map((c, i) => ({
    client: c,
    rank: i + 1,
    value: value(c),
    share: total ? value(c) / total : 0, // part of all client value
    relative: top ? value(c) / top : 0, // bar length against the top client
  }));
}

// Whole days from an ISO date to today (both read as calendar dates).
export function daysSince(isoDate, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate || "") || !/^\d{4}-\d{2}-\d{2}$/.test(today || "")) return null;
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${isoDate}T00:00:00Z`)) / 86400000);
}
