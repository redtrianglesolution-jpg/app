// Money and date text for the workspace (app.js). Pure. Each formatter is
// built once: building an Intl formatter is slow, and the Finance and Expenses
// pages format thousands of amounts and dates every time they are drawn.
const usd = (minimumFractionDigits) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits, maximumFractionDigits: 2 });
const USD_WHOLE = usd(0);
const USD_CENTS = usd(2);
// $1,200 for whole dollars, $1,200.50 otherwise.
export const money = (v) => (Number.isInteger(v) ? USD_WHOLE : USD_CENTS).format(v);

const DISPLAY_DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
// "2026-03-14" → "14 Mar 2026"
export const displayDate = (date) => DISPLAY_DATE.format(new Date(date + "T00:00:00Z"));

const BANGKOK_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" });
// Today's date in Bangkok, "2026-12-28".
export const todayInBangkok = (now = new Date()) => BANGKOK_DAY.format(now);

const SHORT_DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const SHORT_DATE_YEAR = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
// "Mar 14" this year (Bangkok), "Mar 14, 2025" otherwise.
export const shortDate = (d, today = todayInBangkok()) => (d.slice(0, 4) === today.slice(0, 4) ? SHORT_DATE : SHORT_DATE_YEAR).format(new Date(d + "T00:00:00Z"));
