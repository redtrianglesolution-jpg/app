// Job Posts workspace view: the job ad, posting targets, the posting plan and
// results per channel. Logic lives in jobs-core.js; app.js passes its helpers.
import {
  CHANNELS, MARKETS, DEFAULT_AD, ROLE_TITLES, channelById, renderAd, trackedLink, planPosts, nextAllowed, channelResults, postResults, variantResults, AD_VARIANTS,
} from "./jobs-core.js";

const MODE = {
  auto: ["Auto (needs server)", "amber"],
  assisted: ["Post by hand", ""],
  paid: ["Paid board", "red"],
};

function demoTargets(uid) {
  const t = (channel, market, name, url = "", demo = true) => ({ id: uid(), channel, market, name, url, notes: "", active: true, demo });
  return [
    t("telegram_channel", "PH", "RTS Careers channel (demo)"),
    t("facebook_group", "PH", "PH remote jobs group (demo)"),
    t("telegram_group", "PH", "PH online jobs Telegram group (demo)"),
    t("reddit", "PH", "r/forhire", "https://www.reddit.com/r/forhire/", false),
    t("onlinejobs_ph", "PH", "OnlineJobs.ph listing", "https://www.onlinejobs.ph/", false),
    t("kupujemprodajem", "RS", "KupujemProdajem · Poslovi", "https://www.kupujemprodajem.com/", false),
    t("facebook_group", "RS", "Serbia remote work group (demo)"),
    t("linkedin", "RS", "LinkedIn company post", "https://www.linkedin.com/", false),
  ];
}

export function createJobs(ctx) {
  const { getState, save, log, render, modal, toast, $, e, pill, header, panel, metric, button, empty, field, uid } = ctx;
  const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
  const live = () => ctx.isLive?.();
  // Live: links point at the public Google form. Prototype: apply.html beside the workspace.
  const base = () => ctx.formUrl?.() || new URL(".", location.href).href;

  function ensure() {
    const st = getState();
    // Live workspaces start with the real boards only, never the demo groups.
    st.jobs ??= { ad: { ...DEFAULT_AD }, targets: demoTargets(uid).filter((t) => !live() || !t.demo), posts: [] };
    st.jobs.ad = { ...DEFAULT_AD, ...st.jobs.ad };
    return st.jobs;
  }
  const targetOf = (id) => ensure().targets.find((t) => t.id === id);
  const botName = () => (live() ? ctx.bot?.()?.username || "" : "");
  const linkFor = (post) => trackedLink(base(), post.channel, post.code, ensure().ad.role, { bot: botName() });
  const adFor = (post) => renderAd(ensure().ad, post.channel, post.market, linkFor(post), post.variant || "A");
  const modePill = (channelId) => {
    const mode = channelById(channelId)?.mode;
    const [label, kind] = mode === "auto" && live() ? ["Auto", "green"] : MODE[mode] || ["", ""];
    return pill(label, kind);
  };
  const fmt = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

  function view() {
    const jobs = ensure();
    const t = today();
    const planned = jobs.posts.filter((p) => p.status === "planned").sort((a, b) => a.date.localeCompare(b.date));
    const due = planned.filter((p) => p.date <= t);
    const upcoming = planned.filter((p) => p.date > t);
    const posted = jobs.posts.filter((p) => p.status === "posted");
    const applicants = getState().applicants || [];
    const fromPosts = postResults(posted, applicants).reduce((s, r) => s + r.applied, 0);
    const card = (p) => {
      const target = targetOf(p.targetId);
      const late = p.date < t;
      return `<article class="qa-card"><div>
        <div class="jp-pills">${pill(channelById(p.channel)?.label || p.channel)}${modePill(p.channel)}${pill(MARKETS[p.market]?.label || p.market)}${p.variant === "B" ? pill("Opening B") : ""}${p.taskSentAt ? pill("Sent to poster", "green") : ""}${late ? pill("Overdue", "red") : ""}</div>
        <h3>${e(target?.name || "Removed target")}</h3><small>${e(fmt(p.date))} · link code ${e(p.code)}</small>${p.autoError ? `<small class="red-text jp-error">Auto-post: ${e(p.autoError)}</small>` : ""}</div>
        <div class="jp-actions">${button("Open post", "jp-post", "primary", `data-id="${e(p.id)}"`)}${button("Skip", "jp-skip", "secondary", `data-id="${e(p.id)}"`)}</div></article>`;
    };
    const ad = jobs.ad;
    const results = channelResults(jobs.posts, applicants);
    return (
      header("Job Posts", "One job ad, written for each channel and country, posted on a schedule that respects each group’s rules. Every post has its own application link, so results show which places produce hires.",
        `${button("Edit job ad", "jp-ad")}${button("Add target", "jp-target")}${button("Plan next 7 days", "jp-plan", "primary")}`) +
      (live()
        ? `<div class="banner"><span class="badge-icon">△</span><div><strong>Live: the lead autopilot runs every morning at 08:00 Bangkok</strong><p>It keeps the next 7 days planned for every active target and alternates two ad openings. Your Telegram channel, Facebook Page and Discord post themselves. Every other place is sent to your poster on Telegram, ready to paste, with Posted / Skip buttons. On Mondays it reports results to partners and pauses places with 4+ posts and no applications. You only add targets.</p></div></div>`
        : `<div class="banner"><span class="badge-icon">△</span><div><strong>Automatic posting needs the Google Sheet connection</strong><p>Channels marked Auto (your Telegram channel, Facebook Page, your Discord servers) post themselves once the workspace is connected to the RTS Recruiting Google Sheet and their keys are added. Until then every post is prepared here and posted by hand in one tap.</p></div></div>`) +
      `<div class="metrics">${metric("Due today", due.length, due.filter((p) => p.date < t).length ? `${due.filter((p) => p.date < t).length} overdue` : "On schedule", "calendar")}${metric("Planned", upcoming.length, "Next 7 days", "coverage")}${metric("Posted", posted.length, `${new Set(posted.map((p) => p.channel)).size} channels`, "pipeline")}${metric("Applications from posts", fromPosts, "Matched by link code", "clients")}</div>` +
      `<div class="grid-main">` +
        panel("Post today", due.length ? `${due.length} to post` : "Nothing due", due.length ? `<div class="jp-list">${due.map(card).join("")}</div>` : empty("<strong>Nothing to post today</strong>Plan the next 7 days to fill the queue."), "") +
        panel("Job ad", `${e(ROLE_TITLES[ad.role] || ad.role)}`, `<div class="jp-ad">
          <p><strong>Pay:</strong> ${ad.pay ? e(ad.pay) : '<span class="warning">Not set. Reddit requires it and every channel converts better with it.</span>'}</p>
          <p><strong>Hours:</strong> ${e(ad.hours)}</p><p><strong>Perks:</strong> ${e(ad.perks)}</p>
          <p class="muted">Shift times and language switch automatically for the Philippines and Serbia.</p>
          ${button("Preview every channel", "jp-preview")}</div>`, button("Edit", "jp-ad", "text-btn")) +
      `</div>` +
      panel("Upcoming", `${upcoming.length} planned`, upcoming.length ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Target</th><th>Channel</th><th>Country</th><th>How</th><th></th></tr></thead><tbody>${upcoming.map((p) => `<tr><td>${e(fmt(p.date))}</td><td><strong>${e(targetOf(p.targetId)?.name || "—")}</strong></td><td>${e(channelById(p.channel)?.label)}</td><td>${e(MARKETS[p.market]?.label)}</td><td>${modePill(p.channel)}</td><td>${button("Open", "jp-post", "text-btn", `data-id="${e(p.id)}"`)}</td></tr>`).join("")}</tbody></table></div>` : empty("No posts planned.")) +
      `<div class="stack jp-gap">` +
      panel("Targets", `${jobs.targets.length} places to post`, `<div class="table-wrap"><table><thead><tr><th>Target</th><th>Channel</th><th>Country</th><th>How</th><th>Repost every</th><th>Last posted</th><th>Next allowed</th><th></th></tr></thead><tbody>${jobs.targets.map((tg) => {
        const dates = jobs.posts.filter((p) => p.targetId === tg.id && p.status === "posted").map((p) => String(p.postedAt || p.date).slice(0, 10)).sort();
        const last = dates[dates.length - 1];
        return `<tr class="${tg.active === false ? "jp-off" : ""}"><td><strong>${e(tg.name)}</strong>${tg.pausedReason && tg.active === false ? `<small class="rec-sub warning">Paused by autopilot: ${e(tg.pausedReason)}</small>` : ""}${tg.url ? `<small class="rec-sub"><a href="${e(tg.url)}" target="_blank" rel="noreferrer">${e(new URL(tg.url).hostname)} ↗</a></small>` : ""}</td><td>${e(channelById(tg.channel)?.label)}</td><td>${e(MARKETS[tg.market]?.label)}</td><td>${modePill(tg.channel)}</td><td>${Number(tg.cooldownDays) || channelById(tg.channel)?.cooldownDays} days</td><td>${last ? e(fmt(last)) : '<span class="muted">Never</span>'}</td><td>${e(fmt(nextAllowed(tg, jobs.posts, today())))}</td><td>${button("Edit", "jp-target", "text-btn", `data-id="${e(tg.id)}"`)}</td></tr>`;
      }).join("")}</tbody></table></div>`) +
      panel("Results by channel", `Posted ads only. Applications are matched by each post’s link code.${(() => { const v = variantResults(jobs.posts, applicants); return v.A.posts && v.B.posts ? ` Openings: ${AD_VARIANTS.A.label} ${v.A.perPost}/post (${v.A.posts}) vs ${AD_VARIANTS.B.label} ${v.B.perPost}/post (${v.B.posts}).` : ""; })()}`, results.length ? `<div class="table-wrap"><table><thead><tr><th>Channel</th><th>Country</th><th>Posts</th><th>Applications</th><th>Per post</th><th>Shortlisted+</th><th>Hired</th></tr></thead><tbody>${results.map((r) => `<tr><td><strong>${e(channelById(r.channel)?.label)}</strong></td><td>${e(MARKETS[r.market]?.label)}</td><td>${r.posts}</td><td>${r.applied}</td><td>${r.perPost}</td><td>${r.shortlisted}</td><td>${r.hired}</td></tr>`).join("")}</tbody></table></div>` : empty("<strong>No results yet</strong>Mark posts as posted; applications that come through their links show up here.")) +
      `</div>`
    );
  }

  function postModal(id) {
    const jobs = ensure();
    const p = jobs.posts.find((x) => x.id === id);
    if (!p) return;
    const target = targetOf(p.targetId);
    const ch = channelById(p.channel);
    const { title, text, warnings } = adFor(p);
    const isReddit = ch.format === "reddit";
    modal(`${e(ch.label)} · ${e(target?.name || "")}`, `
      <div class="jp-pills">${modePill(p.channel)}${pill(MARKETS[p.market].label)}${pill(fmt(p.date))}</div>
      <p class="jp-guide">${e(ch.guide)}</p>
      ${target?.notes ? `<p><strong>Group notes:</strong> ${e(target.notes)}</p>` : ""}
      ${warnings.length ? `<div class="rec-list warning">${warnings.map((w) => `<div>! ${e(w)}</div>`).join("")}</div>` : ""}
      ${isReddit ? `<label class="field full jp-field">Title<input readonly value="${e(title)}" id="jp-title"></label>` : ""}
      <label class="field full jp-field">Post text <small>${text.length} characters</small><textarea readonly rows="12" id="jp-text">${e(text)}</textarea></label>
      <div class="rec-actions">${button("Copy text", "jp-copy", "primary", `data-id="text"`)}${isReddit ? button("Copy title", "jp-copy", "secondary", `data-id="title"`) : ""}${button("Copy link only", "jp-copy", "secondary", `data-id="link"`)}${target?.url ? `<a class="secondary" href="${e(target.url)}" target="_blank" rel="noreferrer">Open ${e(new URL(target.url).hostname)} ↗</a>` : ""}</div>
      ${p.status === "posted" ? `<p class="positive">Posted ${e(fmt(p.postedAt.slice(0, 10)))}${p.url ? ` · <a href="${e(p.url)}" target="_blank" rel="noreferrer">view post ↗</a>` : ""}</p>` : `
      <form id="jp-posted-form" data-id="${e(p.id)}" class="form-grid">
        ${field("Link to the live post (optional)", "url", "url", "", 'placeholder="https://"')}
        <div class="field"><span>&nbsp;</span><button class="primary" type="submit">Mark as posted</button></div>
      </form>`}`);
    $("#modal").classList.add("wide");
    $("#modal").dataset.post = p.id;
  }

  function previewModal() {
    const jobs = ensure();
    const rows = Object.keys(MARKETS).flatMap((m) => CHANNELS.map((c) => ({ c, m, ...renderAd(jobs.ad, c.id, m, trackedLink(base(), c.id, `preview-${m.toLowerCase()}`, "Operator", { bot: botName() })) })));
    modal("Every channel, both countries", rows.map((r) => `<details class="jp-preview"><summary><strong>${e(r.c.label)}</strong> · ${e(MARKETS[r.m].label)} ${modePill(r.c.id)} <small>${r.text.length}/${r.c.maxLen}</small>${r.warnings.length ? ' <span class="warning">!</span>' : ""}</summary>${r.warnings.map((w) => `<p class="warning">! ${e(w)}</p>`).join("")}${r.c.format === "reddit" ? `<p><strong>${e(r.title)}</strong></p>` : ""}<pre>${e(r.text)}</pre></details>`).join(""));
    $("#modal").classList.add("wide");
  }

  function adModal() {
    const ad = ensure().ad;
    modal("Job ad", `<form id="jp-ad-form" class="form-grid">
      <label class="field">Role<select name="role">${Object.keys(ROLE_TITLES).map((r) => `<option ${r === ad.role ? "selected" : ""}>${e(r)}</option>`).join("")}</select></label>
      ${field("Pay (shown in every post)", "pay", "text", ad.pay, 'maxlength="80" placeholder="e.g. $3–5/hour + performance bonus"')}
      <p class="field full muted">Only state pay you’ve confirmed with John. Operator compensation is still an open decision in the RTS plan.</p>
      ${field("Hours", "hours", "text", ad.hours, 'maxlength="80" required')}
      <label class="field full">Perks (separate with ·)<input name="perks" value="${e(ad.perks)}" maxlength="200"></label>
      <div class="field full"><button class="primary" type="submit">Save job ad</button></div></form>`);
  }

  function targetModal(id) {
    const tg = id ? targetOf(id) : null;
    modal(tg ? "Edit target" : "Add target", `<form id="jp-target-form" data-id="${e(id || "")}" class="form-grid">
      ${field("Name", "name", "text", tg?.name || "", 'required maxlength="80" placeholder="e.g. Work From Home Philippines"')}
      <label class="field">Channel<select name="channel" required>${CHANNELS.map((c) => `<option value="${c.id}" ${c.id === tg?.channel ? "selected" : ""}>${e(c.label)}</option>`).join("")}</select></label>
      <label class="field">Country<select name="market">${Object.values(MARKETS).map((m) => `<option value="${m.id}" ${m.id === tg?.market ? "selected" : ""}>${e(m.label)}</option>`).join("")}</select></label>
      ${field("Repost every (days)", "cooldownDays", "number", tg?.cooldownDays || "", 'min="1" max="90" placeholder="Channel default"')}
      ${field("Link to the group or board", "url", "url", tg?.url || "", 'placeholder="https://"')}
      <label class="field full">Group rules and notes<textarea name="notes" rows="3" maxlength="600" placeholder="e.g. Job posts on Mondays only; no links in the post">${e(tg?.notes || "")}</textarea></label>
      <label class="check-line field full"><input type="checkbox" name="active" ${tg?.active === false ? "" : "checked"}><span><strong>Include in posting plans</strong></span></label>
      <div class="field full"><button class="primary" type="submit">${tg ? "Save target" : "Add target"}</button></div></form>`);
  }

  function copy(text, done) {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toast(done), () => toast("Copy blocked. Select the text and copy it."));
    else toast("Copy blocked. Select the text and copy it.");
  }

  function onClick(action, id) {
    const jobs = ensure();
    if (action === "jp-plan") {
      const plan = planPosts({ targets: jobs.targets, posts: jobs.posts, startDate: today(), days: 7 }).map((p) => ({ ...p, id: uid() }));
      jobs.posts.push(...plan);
      log(`Job posts: planned ${plan.length}`); save(plan.length ? `${plan.length} post${plan.length === 1 ? "" : "s"} planned` : "Every target is still in its repost window"); render();
      return true;
    }
    if (action === "jp-post") { postModal(id); return true; }
    if (action === "jp-skip") {
      const p = jobs.posts.find((x) => x.id === id);
      if (p) { p.status = "skipped"; save("Post skipped"); render(); }
      return true;
    }
    if (action === "jp-ad") { adModal(); return true; }
    if (action === "jp-preview") { previewModal(); return true; }
    if (action === "jp-target") { targetModal(id); return true; }
    if (action === "jp-copy") {
      const p = jobs.posts.find((x) => x.id === $("#modal").dataset.post);
      if (!p) return true;
      const { title, text } = adFor(p);
      copy(id === "title" ? title : id === "link" ? linkFor(p) : text, id === "title" ? "Title copied" : id === "link" ? "Link copied" : "Post copied");
      return true;
    }
    return false;
  }

  function onSubmit(form, d) {
    const jobs = ensure();
    if (form.id === "jp-ad-form") {
      jobs.ad = { role: ROLE_TITLES[d.role] ? d.role : "Operator", pay: String(d.pay || "").trim(), hours: String(d.hours || "").trim() || DEFAULT_AD.hours, perks: String(d.perks || "").trim() };
      log("Job posts: job ad updated"); save("Job ad saved"); $("#modal").close(); render();
      return true;
    }
    if (form.id === "jp-target-form") {
      const name = String(d.name || "").trim();
      if (!name || !channelById(d.channel) || !MARKETS[d.market]) { toast("Enter a name, channel and country."); return true; }
      let url = String(d.url || "").trim();
      try { url = url ? new URL(url).href : ""; } catch { toast("That link doesn’t look right."); return true; }
      const fields = { name, channel: d.channel, market: d.market, url, cooldownDays: d.cooldownDays ? Number(d.cooldownDays) : undefined, notes: String(d.notes || "").slice(0, 600), active: Boolean(d.active) };
      const existing = form.dataset.id && targetOf(form.dataset.id);
      if (existing) {
        Object.assign(existing, fields, { demo: false });
        if (fields.active) { delete existing.pausedReason; existing.pausedBy = existing.pausedBy ? "person" : existing.pausedBy; }
      }
      else jobs.targets.push({ id: uid(), ...fields });
      log(`Job posts: ${existing ? "updated" : "added"} target ${name}`); save(existing ? "Target saved" : "Target added"); $("#modal").close(); render();
      return true;
    }
    if (form.id === "jp-posted-form") {
      const p = jobs.posts.find((x) => x.id === form.dataset.id);
      if (!p) return true;
      let url = String(d.url || "").trim();
      try { url = url ? new URL(url).href : ""; } catch { toast("That link doesn’t look right."); return true; }
      Object.assign(p, { status: "posted", postedAt: new Date().toISOString(), url });
      log(`Job posts: posted to ${targetOf(p.targetId)?.name}`); save("Marked as posted"); $("#modal").close(); render();
      return true;
    }
    return false;
  }

  // What the Google Sheet stores: planned Auto posts carry their final text,
  // so the 15-minute poster publishes exactly what was previewed here.
  function serialize() {
    const jobs = ensure();
    return { ...jobs, posts: jobs.posts.map((p) => (p.status === "planned" && channelById(p.channel)?.mode === "auto" ? { ...p, text: adFor(p).text } : p)) };
  }

  return { view, onClick, onSubmit, ensure, serialize };
}
