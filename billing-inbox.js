// Bills found in the RTS Gmail (backend: apps-script/billing.js), as the
// Expenses page uses them: what the Log expense form gets pre-filled with,
// whether an email looks logged already, and a per-vendor summary.
// Pure. Kept out of finance-kit.js so a cached older copy can't break the page.

const SOFTWARE = /(namecheap|godaddy|google|workspace|railway|github|vercel|netlify|openai|anthropic|claude|notion|canva|slack|zoom|adobe|apple|microsoft|dropbox|telegram|discord|cloudflare|aws|amazon web|digitalocean|hostinger|figma|chatgpt|onlyfans|infloww|supercreator|creatorhero)/i;
const TRAINING = /(indeed|linkedin|upwork|onlinejobs|fiverr|jobstreet)/i;

export const bangkokDate = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(d);
};

export function guessCategory(item) {
  const s = `${item.vendor || ""} ${item.from || ""} ${item.subject || ""}`;
  if (TRAINING.test(s)) return "training";
  if (SOFTWARE.test(s) || item.kind === "renewal") return "software";
  return "other";
}

// The Log expense form's values for one email. Amounts in other currencies
// are left for the person to convert (the books are in USD).
export function billDraft(item, today) {
  const date = bangkokDate(item.date);
  const subject = String(item.subject || "").replace(/^(re|fwd?):\s*/i, "").trim();
  return {
    description: (subject || `${item.vendor} ${item.kind || "bill"}`).slice(0, 120),
    vendor: String(item.vendor || "").slice(0, 80),
    amount: item.currency === "USD" && item.amountCents ? (item.amountCents / 100).toFixed(2) : "",
    category: guessCategory(item),
    clientId: "",
    date: date && date <= today ? date : today,
    taxDeductible: false,
  };
}

// An expense with the same USD amount within 5 days, from the same vendor or
// marked as made from this email.
export function looksLogged(item, expenses) {
  const day = bangkokDate(item.date);
  const vendor = String(item.vendor || "").toLowerCase();
  return (expenses || []).find((x) => {
    if (x.direction !== "out") return false;
    if (item.expenseId && x.id === item.expenseId) return true;
    if (item.currency !== "USD" || !item.amountCents || x.amountCents !== item.amountCents) return false;
    const gap = Math.abs(new Date(x.date + "T00:00:00Z") - new Date(day + "T00:00:00Z")) / 86400000;
    if (!(gap <= 5)) return false;
    const v = String(x.vendor || x.description || "").toLowerCase();
    return !vendor || !v || v.includes(vendor) || vendor.includes(v.split(" ")[0]);
  }) || null;
}

// Totals per vendor and currency, biggest first, and failed payments.
export function billSummary(items) {
  const by = new Map();
  for (const it of items || []) {
    if (it.status === "ignored" || !it.amountCents || it.kind === "failed") continue;
    const key = `${it.vendor}|${it.currency}`;
    const row = by.get(key) || { vendor: it.vendor, currency: it.currency, cents: 0, count: 0, last: "" };
    row.cents += it.amountCents;
    row.count += 1;
    if (it.date > row.last) row.last = it.date;
    by.set(key, row);
  }
  return {
    vendors: [...by.values()].sort((a, b) => b.cents - a.cents),
    failed: (items || []).filter((it) => it.kind === "failed" && it.status !== "ignored"),
  };
}
