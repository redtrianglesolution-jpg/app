// Job posting: channel rules, per-channel ad text, tracked links, the posting
// plan and per-post results. Pure functions, covered by tests/jobs.test.js.
//
// Channels are split by how they can be posted to without risking the RTS
// accounts:
//   auto     — the platform has an official API for this (needs the RTS
//              server to hold the keys; until then they post like assisted)
//   assisted — RTS writes the post and tracks it; a person posts it, because
//              automating these gets accounts banned or isn't possible
//   paid     — partner/paid job boards, for later
//
// Every ad states plainly that the work is messaging for 18+ creator
// platforms, with no explicit wording, so it is truthful and passes the
// platforms' content rules.
//
// This module also runs inside Apps Script (the lead autopilot), so it must
// not use browser-only APIs: no URL class, no Array.prototype.at.

export const MARKETS = {
  PH: {
    id: "PH", label: "Philippines", tz: "Asia/Manila", postHour: 19,
    shiftLine: "Main shift: 7:00 am–3:00 pm Manila time (US evening). Other shifts available.",
    shiftShort: "7am–3pm PHT",
  },
  RS: {
    id: "RS", label: "Serbia / Balkans", tz: "Europe/Belgrade", postHour: 18,
    shiftLine: "Main shift: 4:00 pm–12:00 am Central European Time. Overnight US shifts also available.",
    shiftShort: "16:00–24:00 CET",
  },
};

// source must match the recruiting form's SOURCES so results join up.
export const CHANNELS = [
  { id: "facebook_group", label: "Facebook group", source: "Facebook", mode: "assisted", format: "social", maxLen: 1800, cooldownDays: 7,
    guide: "Read the group rules first. Many groups remove posts with links; if so, post without the link and put it in the first comment." },
  { id: "facebook_page", label: "RTS Facebook Page", source: "Facebook", mode: "auto", format: "social", maxLen: 1800, cooldownDays: 3,
    guide: "Posts through the Facebook Pages API once the RTS server holds the Page token." },
  { id: "telegram_channel", label: "RTS Telegram channel", source: "Telegram", mode: "auto", format: "telegram", maxLen: 1000, cooldownDays: 2,
    guide: "Posts through the RTS Telegram bot once it’s an admin of the channel and the server holds its token." },
  { id: "telegram_group", label: "Telegram job group", source: "Telegram", mode: "assisted", format: "telegram", maxLen: 1000, cooldownDays: 3,
    guide: "Post from a personal account only where the group allows job posts. Mass-posting to groups from bots or userbots gets accounts banned." },
  { id: "reddit", label: "Reddit", source: "Reddit", mode: "assisted", format: "reddit", maxLen: 3000, cooldownDays: 7, needsPay: true,
    guide: "Hiring subreddits such as r/forhire require the [Hiring] tag and a stated pay rate. Check each subreddit’s rules and posting limits. (Automatic posting needs a Reddit API app; it’s on the list.)" },
  { id: "x", label: "X (Twitter)", source: "X", mode: "assisted", format: "short", maxLen: 280, cooldownDays: 2,
    guide: "Post from the RTS account. (Automatic posting needs a paid X API plan.)" },
  { id: "discord", label: "Discord server", source: "Discord", mode: "auto", format: "telegram", maxLen: 1900, cooldownDays: 3,
    guide: "Your own servers post through a channel webhook. In other servers, post by hand where job posts are allowed." },
  { id: "onlinejobs_ph", label: "OnlineJobs.ph", source: "OnlineJobs.ph", mode: "assisted", format: "board", maxLen: 5000, cooldownDays: 30,
    guide: "Needs an employer subscription. A job post stays listed, so refresh it monthly instead of reposting." },
  { id: "upwork", label: "Upwork", source: "Upwork", mode: "assisted", format: "board", maxLen: 5000, cooldownDays: 30,
    guide: "Post as a fixed-term or hourly contract. Upwork restricts adult-industry work, so keep the description factual and non-explicit." },
  { id: "linkedin", label: "LinkedIn", source: "LinkedIn", mode: "assisted", format: "board", maxLen: 3000, cooldownDays: 14,
    guide: "A company or personal post. LinkedIn job listings are paid and partner-only through the API." },
  { id: "kupujemprodajem", label: "KupujemProdajem", source: "KupujemProdajem", mode: "assisted", format: "serbian", maxLen: 3000, cooldownDays: 14,
    guide: "Post under Poslovi (jobs). Serbian text; have a native speaker check it before the first post." },
  { id: "ofm_board", label: "OFM job board", source: "OFM job board", mode: "assisted", format: "board", maxLen: 5000, cooldownDays: 14,
    guide: "Job boards for creator agencies (OFMJob, Donut Jobs). The audience already knows the work, so these convert well. Refresh the listing every two weeks." },
  { id: "infostud", label: "Infostud Poslovi", source: "Infostud", mode: "paid", format: "serbian", maxLen: 3000, cooldownDays: 30,
    guide: "Serbia's biggest job board. Paid listing; have a native speaker check the Serbian text first." },
  { id: "indeed", label: "Indeed", source: "Indeed", mode: "paid", format: "board", maxLen: 5000, cooldownDays: 30,
    guide: "Sponsored listings are paid. Worth it only once a free channel has proven the ad converts." },
];
export const channelById = (id) => CHANNELS.find((c) => c.id === id);

export const ROLE_TITLES = {
  Operator: "Creator Page Operator (CPO)",
  "Team lead": "Remote Chat Team Lead",
  "QA reviewer": "Remote Chat Quality Reviewer",
};

export const DEFAULT_AD = Object.freeze({
  role: "Operator",
  // RTS's standard starting terms; edit in Job Posts → Edit job ad.
  pay: "$2/hour base + 3% commission on your shift's sales, rising to 5%+ as you perform",
  hours: "Fixed 8-hour shifts, 5 days a week, long-term",
  perks: "Paid trial shift · Performance pay · Training provided · Growth into team lead and QA roles",
});

// On Telegram (the bot and Telegram posts) RTS states no pay figures, only
// how often people are paid. Other channels keep ad.pay (Reddit requires it).
export const TELEGRAM_PAY = "Weekly / bi-weekly payout";

const slug = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 24) || "x";

export function campaignCode(channelId, marketId, targetName, date, variant = "A") {
  const code = [slug(channelId).replace(/-/g, ""), marketId.toLowerCase(), slug(targetName), String(date).replace(/-/g, "").slice(2, 8)].join("-");
  return variant === "B" ? `${code}-b` : code;
}

// Two openings, alternated per target so each place sees both. Both are
// true statements from the standard ad; results by variant show which pulls.
// Serbian and Reddit posts keep one fixed wording (native check, strict format).
export const AD_VARIANTS = {
  A: { label: "A · role first", hook: "" },
  B: { label: "B · no experience first", hook: "No experience? We train you, then test you with a paid trial shift." },
};
const variantOf = (code) => (/-b$/.test(String(code || "")) ? "B" : "A");

// base is either the workspace's own folder (prototype: apply.html beside it)
// or the live form's address (the Apps Script /exec URL), used as-is.
// With opts.bot (the RTS bot's username), every ad links to the bot, which
// sends the form link and keeps the applicant on Telegram from the first tap.
export function trackedLink(base, channelId, code, role = "Operator", opts = {}) {
  if (opts.bot) return `https://t.me/${opts.bot}?start=a-${String(code).slice(0, 62)}`;
  const ch = channelById(channelId);
  const params = [["src", ch?.source || "Other"], ["c", code]];
  if (role && role !== "Operator") params.push(["role", role]); // the form opens on this role
  const query = params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
  // The live form (Apps Script /exec, or the hosted page with opts.live) is
  // used as-is; no URL class there.
  if (opts.live || /\/exec\/?$/.test(String(base))) return `${String(base)}${String(base).indexOf("?") >= 0 ? "&" : "?"}${query}`;
  const url = new URL("apply.html", base);
  url.search = query;
  return url.href;
}

// The ad for one channel and market. Returns { title, text, warnings }.
export function renderAd(adIn, channelId, marketId, link, variant = "A") {
  const ad = { ...DEFAULT_AD, ...(adIn || {}) };
  const ch = channelById(channelId);
  const m = MARKETS[marketId];
  if (!ch || !m) throw new Error("Unknown channel or market.");
  const title = ROLE_TITLES[ad.role] || ROLE_TITLES.Operator;
  const pay = String(ad.pay || "").trim();
  const warnings = [];
  if (!pay) warnings.push(ch.needsPay ? `${ch.label} requires a pay rate. Add it before posting.` : "No pay stated. Posts with pay get more applications.");
  const req = "18+ · Good written English (B2 or higher) · 50+ WPM typing at 95%+ accuracy · Own laptop or PC · Stable internet with a backup";
  const what = "You’ll handle fan messages for adult content creators (18+ platforms) in each creator’s approved voice: build connection, keep accurate notes, and sell content through chat.";
  const perks = String(ad.perks || "").split("·").map((s) => s.trim()).filter(Boolean);
  let text;

  const hook = (AD_VARIANTS[variant] || AD_VARIANTS.A).hook;
  if (ch.format === "short") {
    text = variant === "B"
      ? `No experience? We train you. ${title}, remote (${m.label}), messaging for 18+ creator platforms. ${pay ? `${pay}. ` : ""}${m.shiftShort}. Apply: ${link}`
      : `We’re hiring: ${title} (remote, ${m.label}). Messaging for 18+ creator platforms. ${pay ? `${pay}. ` : ""}${m.shiftShort}. No experience needed. Apply: ${link}`;
  } else if (ch.format === "telegram") {
    text = [
      hook ? `🎓 ${hook}` : "",
      `📩 Hiring: ${title} · ${m.label} · Remote`,
      "",
      what,
      "",
      ch.source === "Telegram" ? `💰 ${TELEGRAM_PAY}` : pay ? `💰 ${pay}` : "",
      `🕒 ${m.shiftLine}`,
      `✅ ${req}`,
      perks.length ? `⭐ ${perks.join(" · ")}` : "",
      "",
      "No chatting experience needed.",
      `Apply (25 min): ${link}`,
    ].filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== "")).join("\n");
  } else if (ch.format === "social") {
    text = [
      hook ? hook.toUpperCase() : "",
      `HIRING: ${title} — ${m.label} (work from home)`,
      "",
      "Red Triangle Solutions is building a small, well-trained team that handles messaging for adult content creators on 18+ platforms.",
      "",
      `What you’ll do: ${what.replace("You’ll handle", "handle")}`,
      "",
      pay ? `Pay: ${pay}` : "",
      `Schedule: ${ad.hours}. ${m.shiftLine}`,
      `Requirements: ${req}`,
      perks.length ? `You get: ${perks.join(", ")}` : "",
      "",
      "No experience needed. We train you and test you with a paid trial shift.",
      "",
      `Apply here (about 25 minutes): ${link}`,
    ].filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== "")).join("\n");
  } else if (ch.format === "reddit") {
    const t = `[Hiring] ${title} – ${pay || "PAY RATE"} – Remote (${m.label})`;
    text = [
      `**Role:** ${title}, remote`,
      `**Company:** Red Triangle Solutions, a messaging team for adult content creators (18+ platforms)`,
      `**Pay:** ${pay || "ADD PAY RATE"}`,
      `**Schedule:** ${ad.hours}. ${m.shiftLine}`,
      "",
      `**What you’ll do:** ${what.replace("You’ll handle", "Handle")}`,
      "",
      `**Requirements:** ${req}`,
      perks.length ? `**Benefits:** ${perks.join(", ")}` : "",
      "",
      `**Apply:** ${link} (about 25 minutes, includes short English and typing tests)`,
    ].filter(Boolean).join("\n\n").replace(/\n\n\n+/g, "\n\n");
    return { title: t, text, warnings: [...warnings, ...lengthWarning(ch, text)] };
  } else if (ch.format === "board") {
    text = [
      `${title} (Remote, ${m.label})`,
      hook || "",
      "",
      "About us",
      "Red Triangle Solutions provides messaging services for adult content creators and creator agencies on 18+ platforms. We work only with verified adult creators, within each creator’s approved boundaries.",
      "",
      "The role",
      what,
      "",
      "Schedule",
      `${ad.hours}. ${m.shiftLine}`,
      "",
      pay ? `Compensation\n${pay}\n` : "",
      "Requirements",
      ...req.split(" · ").map((r) => `- ${r}`),
      "",
      perks.length ? `What we offer\n${perks.map((p) => `- ${p}`).join("\n")}\n` : "",
      "How to apply",
      `Complete our application (about 25 minutes): ${link}`,
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  } else {
    // Serbian (Latin). Have a native speaker check before the first post.
    text = [
      `Posao: operater za chat podršku (rad od kuće) – ${m.label}`,
      "",
      "Red Triangle Solutions traži operatere za vođenje poruka sa fanovima za kreatore sadržaja za odrasle (platforme 18+). Radiš u odobrenom stilu svakog kreatora: gradiš odnos, vodiš tačne beleške i prodaješ sadržaj kroz chat.",
      "",
      pay ? `Plata: ${pay}` : "",
      "Radno vreme: smene od 8 sati, 5 dana nedeljno. Glavna smena: 16:00–24:00 (CET). Dostupne su i noćne smene za američko tržište.",
      "Uslovi: 18+ · dobar pisani engleski (B1 ili više) · kucanje 40+ reči u minuti · sopstveni laptop ili računar · stabilan internet",
      "Nudimo: plaćenu probnu smenu · bonuse po učinku · obuku · napredovanje do vođe tima i kontrole kvaliteta",
      "",
      "Iskustvo nije potrebno.",
      `Prijava (oko 25 minuta, na engleskom): ${link}`,
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  }
  return { title, text, warnings: [...warnings, ...lengthWarning(ch, text)] };
}

function lengthWarning(ch, text) {
  return text.length > ch.maxLen ? [`${text.length} characters; ${ch.label} allows about ${ch.maxLen}. Shorten it before posting.`] : [];
}

const DAY = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const addDays = (date, n) => iso(Date.parse(`${date}T00:00:00Z`) + n * DAY);
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);

// When a target can next be posted to: its own cooldown (or the channel's)
// after the last post or planned post there.
export function nextAllowed(target, posts, fromDate) {
  const ch = channelById(target.channel);
  const cooldown = Number(target.cooldownDays) || ch?.cooldownDays || 7;
  const dates = posts.filter((p) => p.targetId === target.id && p.status !== "skipped" && p.status !== "missed").map((p) => p.postedAt?.slice(0, 10) || p.date);
  const last = dates.sort()[dates.length - 1];
  if (!last) return fromDate;
  const next = addDays(last, cooldown);
  return next > fromDate ? next : fromDate;
}

// Plan every post each target can take within `days` from `startDate`, never
// sooner than its cooldown allows, and at most `dailyCap` hand-posted tasks
// per day so the posting stays doable and doesn't look like a spam burst.
// Running it again over the same window adds nothing.
export function planPosts({ targets, posts = [], startDate, days = 7, dailyCap = 6, campaignId, plannedBy }) {
  const perDay = {};
  for (const p of posts) if (p.status === "planned" && channelById(p.channel)?.mode !== "auto") perDay[p.date] = (perDay[p.date] || 0) + 1;
  const planned = [];
  const end = addDays(startDate, days - 1);
  for (const t of targets.filter((x) => x.active !== false)) {
    const ch = channelById(t.channel);
    const manual = ch?.mode !== "auto";
    for (;;) {
      let date = nextAllowed(t, [...posts, ...planned], startDate);
      while (date <= end && manual && (perDay[date] || 0) >= dailyCap) date = addDays(date, 1);
      if (date > end) break;
      if (manual) perDay[date] = (perDay[date] || 0) + 1;
      // Alternate the opening per target. Serbian and Reddit keep one wording.
      const before = [...posts, ...planned].filter((p) => p.targetId === t.id && ["posted", "planned"].includes(p.status)).length;
      const variant = ["serbian", "reddit"].includes(ch?.format) || before % 2 === 0 ? "A" : "B";
      const post = { targetId: t.id, channel: t.channel, market: t.market, date, campaignId, status: "planned", variant, code: campaignCode(t.channel, t.market, t.name, date, variant) };
      if (plannedBy) post.plannedBy = plannedBy;
      planned.push(post);
    }
  }
  return planned.sort((a, b) => a.date.localeCompare(b.date));
}

// Applications back to the post that produced them (via the c= code).
export function postResults(posts, applicants) {
  const byCode = new Map();
  for (const a of applicants) if (a.campaign) byCode.set(a.campaign, [...(byCode.get(a.campaign) || []), a]);
  return posts.map((p) => {
    const apps = byCode.get(p.code) || [];
    return {
      ...p,
      applied: apps.length,
      screenedOut: apps.filter((a) => a.stage === "Screened out").length,
      shortlisted: apps.filter((a) => ["Shortlist", "Interview", "Trial", "Hired"].includes(a.stage)).length,
      hired: apps.filter((a) => a.stage === "Hired").length,
    };
  });
}

// Totals per channel × market: which places are worth the posting time.
export function channelResults(posts, applicants) {
  const rows = new Map();
  for (const r of postResults(posts.filter((p) => p.status === "posted"), applicants)) {
    const key = `${r.channel}|${r.market}`;
    const g = rows.get(key) || { channel: r.channel, market: r.market, posts: 0, applied: 0, shortlisted: 0, hired: 0 };
    g.posts += 1; g.applied += r.applied; g.shortlisted += r.shortlisted; g.hired += r.hired;
    rows.set(key, g);
  }
  return [...rows.values()].map((g) => ({ ...g, perPost: g.posts ? Math.round((g.applied / g.posts) * 10) / 10 : 0 }))
    .sort((a, b) => b.shortlisted - a.shortlisted || b.applied - a.applied);
}

// Applications per post for each ad opening, so the better one can win.
export function variantResults(posts, applicants) {
  const out = { A: { posts: 0, applied: 0, shortlisted: 0 }, B: { posts: 0, applied: 0, shortlisted: 0 } };
  for (const r of postResults(posts.filter((p) => p.status === "posted"), applicants)) {
    const g = out[p_variant(r)];
    g.posts += 1; g.applied += r.applied; g.shortlisted += r.shortlisted;
  }
  for (const g of Object.values(out)) g.perPost = g.posts ? Math.round((g.applied / g.posts) * 10) / 10 : 0;
  return out;
}
const p_variant = (p) => p.variant || variantOf(p.code);

// Weekly review for the autopilot: places that have had `minPosts` posts and
// produced no applications get paused (a person can turn them back on), and
// the rest are ranked by applications per post.
export function reviewTargets(targets, posts, applicants, { minPosts = 4 } = {}) {
  const results = postResults(posts.filter((p) => p.status === "posted"), applicants);
  const pause = [];
  const ranked = [];
  for (const t of targets.filter((x) => x.active !== false)) {
    const mine = results.filter((r) => r.targetId === t.id);
    const applied = mine.reduce((n, r) => n + r.applied, 0);
    const shortlisted = mine.reduce((n, r) => n + r.shortlisted, 0);
    if (mine.length >= minPosts && applied === 0) pause.push({ target: t, posts: mine.length });
    else if (mine.length) ranked.push({ target: t, posts: mine.length, applied, shortlisted, perPost: Math.round((applied / mine.length) * 10) / 10 });
  }
  ranked.sort((a, b) => b.shortlisted - a.shortlisted || b.perPost - a.perPost);
  return { pause, ranked };
}

export { daysBetween, addDays };
