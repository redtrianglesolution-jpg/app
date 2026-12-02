// Alerts page: write one message and send it to RTS's own Telegram groups /
// channels and Discord channels at once, through the Apps Script backend
// (apps-script/alerts.js). Destinations and send history live on the server;
// this browser keeps only the unsent draft. Without the Google Sheet connection
// the page runs on demo destinations and never sends.

export const LEVELS = [
  { id: "info", label: "Update", mark: "⚪️", tag: "UPDATE" },
  { id: "heads", label: "Heads-up", mark: "🟡", tag: "HEADS-UP" },
  { id: "urgent", label: "Urgent", mark: "🔴", tag: "URGENT" },
  { id: "win", label: "Win", mark: "🏁", tag: "WIN" },
];
// RTS team templates. Payouts never mention amounts.
export const TEMPLATES = [
  { label: "Shift starting", level: "info", title: "Shift starts soon", text: "Next shift starts at [time] Bangkok time. Log in 10 minutes early, read the handover notes, and reply ✅ here when you're on." },
  { label: "Cover needed", level: "urgent", title: "Cover needed today", text: "We need cover for the [time] shift today on [page]. Reply here if you can take it and your lead will confirm." },
  { label: "Payout sent", level: "win", title: "Payout sent", text: "This period's payout has gone out on the usual weekly / bi-weekly schedule. Check your payout statement, and message your lead within 7 days if anything looks wrong." },
  { label: "Training call", level: "heads", title: "Training call", text: "Training call on [day] at [time] Bangkok time in Discord. We'll go through [topic]. Bring your questions." },
  { label: "Standards reminder", level: "heads", title: "Standards reminder", text: "Creator-approved voice only. No meet-up promises and no false identity claims. If a fan may be under 18 or seems in distress, stop and tell your lead straight away." },
  { label: "Systems down", level: "urgent", title: "Platform access down", text: "Access to [platform] is down. Stop sending, note where you left each chat in the handover, and wait here for the all-clear." },
  { label: "All clear", level: "info", title: "All clear", text: "Access is back. Pick up from your handover notes and reply ✅ when you're back on." },
  { label: "Great shift", level: "win", title: "Strong shift", text: "Big shift, team: thank you. Same energy on the next one." },
];

const DEMO = [
  { id: "demo-tg1", name: "RTS Operators (demo)", platform: "telegram", kind: "group" },
  { id: "demo-tg2", name: "RTS Shift Leads (demo)", platform: "telegram", kind: "group" },
  { id: "demo-dc1", name: "#announcements (demo)", platform: "discord", kind: "webhook" },
];

const tgIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.6 18.7 19.7c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.4 1.4 11.9c-1-.3-1-1 .2-1.5L20.6 3.2c.9-.3 1.6.2 1.3 1.4z"/></svg>';
const dcIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.5 5.4A17 17 0 0 0 15.3 4l-.5 1.1a15.6 15.6 0 0 0-5.6 0L8.7 4a17 17 0 0 0-4.2 1.4C1.9 9.3 1.2 13.1 1.5 16.9a17 17 0 0 0 5.2 2.6l1.1-1.8a11 11 0 0 1-1.7-.8l.4-.3a12 12 0 0 0 11 0l.4.3-1.7.8 1.1 1.8a17 17 0 0 0 5.2-2.6c.4-4.4-.7-8.2-3-11.5zM8.5 14.6c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1zm7 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.9 2.1-1.9 2.1z"/></svg>';

export function createAlerts(ctx) {
  const { getState, save, log, render, modal, toast, $, e, header, panel, button, empty, pill } = ctx;
  let remote = null; // { targets, history, telegram, botUsername, discordBot }
  let loading = false;
  let loadError = "";
  let sending = false;

  const live = () => Boolean(ctx.isLive?.());
  function ensure() {
    const st = getState();
    st.alertDraft ??= { level: "info", title: "", text: "", linkLabel: "", linkUrl: "", targets: [], silent: false, pin: false, everyone: false };
    return st.alertDraft;
  }
  const targets = () => (live() ? remote?.targets || [] : DEMO);

  async function load() {
    if (!live() || loading) return;
    loading = true;
    try { remote = await ctx.api("alertState"); loadError = ""; } catch (err) { loadError = err.message; }
    loading = false;
    if (location.hash === "#alerts") render();
  }

  const nl2br = (s) => e(s).replace(/\n/g, "<br>");
  function previewHtml(d) {
    const lv = LEVELS.find((l) => l.id === d.level) || LEVELS[0];
    const text = d.text.trim() || "Your message shows here.";
    const link = d.linkUrl.trim() ? `<div class="tg-btn">${e(d.linkLabel.trim() || "Open")} ↗</div>` : "";
    return `<div class="alert-prev tg"><div class="prev-label">${tgIcon}Telegram</div>
      <div class="tg-bubble"><div><b>${lv.mark} RTS · ${lv.tag}</b></div>${d.title.trim() ? `<div><b>${e(d.title.trim())}</b></div>` : ""}<div class="tg-text">${nl2br(text)}</div><span class="tg-time">now</span></div>${link}</div>
    <div class="alert-prev dc"><div class="prev-label">${dcIcon}Discord</div>
      <div class="dc-msg"><span class="dc-avatar">△</span><div><div class="dc-name">RTS <span>BOT</span></div>${d.everyone ? '<div class="dc-ping">@everyone</div>' : ""}
      <div class="dc-embed lv-${lv.id}"><div class="dc-title">${e(lv.tag + (d.title.trim() ? " · " + d.title.trim() : ""))}</div><div class="dc-text">${nl2br(text)}${d.linkUrl.trim() ? `<br><br><u>${e(d.linkLabel.trim() || "Open")}</u>` : ""}</div><div class="dc-foot">△ RTS Inhouse</div></div></div></div></div>`;
  }

  function targetChips(d) {
    const list = targets();
    if (!list.length) return empty(`No destinations yet. ${live() ? "Add the bot to a group, or add a Discord webhook." : ""}`);
    const chosen = new Set(d.targets);
    const group = (platform, label, ic) => {
      const items = list.filter((t) => t.platform === platform);
      if (!items.length) return "";
      return `<div class="dest-group"><div class="dest-label">${ic}${label}</div><div class="dest-chips">${items.map((t) => `<label class="dest-chip ${t.lastError ? "warn" : ""}"><input type="checkbox" data-alert-target="${e(t.id)}" ${chosen.has(t.id) ? "checked" : ""}><span>${e(t.name)}</span><small>${t.kind}</small></label>`).join("")}</div></div>`;
    };
    return group("telegram", "Telegram", tgIcon) + group("discord", "Discord", dcIcon);
  }

  function view() {
    const d = ensure();
    if (live() && !remote && !loading && !loadError) load();
    const list = targets();
    d.targets = d.targets.filter((id) => list.some((t) => t.id === id));
    const n = d.targets.length;
    const statusLine = !live()
      ? `<div class="banner alert-banner"><span>Demo destinations: nothing is sent until this workspace is connected to the Google Sheet.</span>${button("Open Workspace settings", "settings")}</div>`
      : loadError ? `<div class="banner red-text">Couldn't load destinations: ${e(loadError)} ${button("Try again", "alert-refresh", "text-btn")}</div>`
      : !remote ? `<div class="banner">Loading destinations…</div>` : "";
    const history = live() ? remote?.history || [] : [];
    const tgBot = remote?.botUsername || ctx.bot?.()?.username || "your RTS bot";
    return `${header("Team Alerts", "Write once, send to every RTS Telegram group and Discord channel you pick.", `${button("Add destination", "alert-add")}${live() ? button("Refresh", "alert-refresh") : ""}`)}
    ${statusLine}
    <div class="alerts-shell">
      <section class="panel alert-compose">
        <div class="panel-head"><div><h2>Compose</h2><p>Templates fill the message; brackets are for you to replace.</p></div></div>
        <div class="panel-body">
        <div class="alert-templates">${TEMPLATES.map((t, i) => `<button type="button" class="tpl" data-action="alert-template" data-id="${i}"><i class="lv-dot lv-${t.level}"></i>${e(t.label)}</button>`).join("")}</div>
        <form id="alert-form" class="form-grid" autocomplete="off">
          <fieldset class="field full level-pick"><legend>Level</legend><div class="level-row">${LEVELS.map((l) => `<label class="level-opt lv-${l.id}"><input type="radio" name="level" value="${l.id}" data-alert="level" ${d.level === l.id ? "checked" : ""}><span>${l.label}</span></label>`).join("")}</div></fieldset>
          <label class="field full">Title<input data-alert="title" maxlength="120" value="${e(d.title)}" placeholder="Short headline (optional)"></label>
          <label class="field full">Message<textarea data-alert="text" rows="6" maxlength="3000" required placeholder="What does the team need to know?">${e(d.text)}</textarea><small><span id="alert-count">${d.text.length}</span> / 3000</small></label>
          <details class="field full alert-more" ${d.linkUrl || d.silent || d.pin || d.everyone ? "open" : ""}><summary>Button and delivery options</summary>
            <div class="form-grid">
              <label class="field">Button text<input data-alert="linkLabel" maxlength="40" value="${e(d.linkLabel)}" placeholder="Open"></label>
              <label class="field">Button link<input data-alert="linkUrl" type="url" maxlength="500" value="${e(d.linkUrl)}" placeholder="https://"></label>
              <label class="check-line"><input type="checkbox" data-alert="silent" ${d.silent ? "checked" : ""}><span><strong>Silent</strong><small>Telegram delivers without a sound</small></span></label>
              <label class="check-line"><input type="checkbox" data-alert="pin" ${d.pin ? "checked" : ""}><span><strong>Pin in Telegram</strong><small>Bot must be admin with “Pin messages”</small></span></label>
              <label class="check-line"><input type="checkbox" data-alert="everyone" ${d.everyone ? "checked" : ""}><span><strong>@everyone on Discord</strong><small>Pings the whole channel</small></span></label>
            </div>
          </details>
          <div class="field full"><div class="dest-head"><span>Send to</span>${list.length ? button(n === list.length ? "Clear" : "Select all", "alert-all", "text-btn", 'type="button"') : ""}</div>${targetChips(d)}</div>
          <div class="field full alert-send"><button class="primary" type="submit" ${sending ? "disabled" : ""}>${sending ? "Sending…" : n ? `Send to ${n} ${n === 1 ? "destination" : "destinations"}` : "Pick where to send"}</button></div>
        </form>
        </div>
      </section>
      <section class="alert-side">
        <div class="panel alert-preview-panel"><div class="panel-head"><div><h2>Preview</h2><p>How it lands on each platform.</p></div></div><div class="panel-body"><div id="alert-preview">${previewHtml(d)}</div></div></div>
        ${panel("Destinations", `${list.length} connected`, list.length ? `<div class="panel-body dest-list">${list.map((t) => `<div class="dest-row"><span class="dest-ic ${t.platform}">${t.platform === "telegram" ? tgIcon : dcIcon}</span><span><strong>${e(t.name)}</strong><small>${e(t.kind)}${t.lastSentAt ? " · last sent " + e(new Date(t.lastSentAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })) : ""}${t.lastError ? ` · <span class="red-text">${e(t.lastError)}</span>` : ""}</small></span>${live() ? button("Remove", "alert-remove", "text-btn", `data-id="${e(t.id)}"`) : ""}</div>`).join("")}</div>` : empty("None yet."))}
        ${panel("How to connect a group", "", `<div class="panel-body"><ol class="howto"><li><strong>Telegram group:</strong> add <b>@${e(String(tgBot).replace(/^@/, ""))}</b> to the group yourself (you're registered as a partner). It appears here within a minute. Or send <code>/alertshere</code> in the group.</li><li><strong>Telegram channel:</strong> add the bot as an admin with “Post messages”.</li><li><strong>Discord:</strong> channel → Edit channel → Integrations → Webhooks → New webhook → Copy URL, then ${button("Add destination", "alert-add", "text-btn")}.</li></ol></div>`)}
      </section>
    </div>
    ${live() ? panel("Sent", "Last 30 alerts, newest first. Also in the Alerts tab of the RTS Recruiting Sheet.", history.length ? `<div class="panel-body alert-history">${history.map((h) => `<div class="hist-row"><time>${e(new Date(h.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }))}</time>${pill(h.level, h.level === "URGENT" ? "red" : h.level === "WIN" ? "green" : h.level === "HEADS-UP" ? "amber" : "")}<span><strong>${e(h.title || h.text.slice(0, 60))}</strong><small>${e(h.text.slice(0, 140))}</small></span><span class="hist-count">${h.sent} sent${h.failed ? ` · <span class="red-text">${h.failed} failed</span>` : ""}</span></div>`).join("")}</div>` : empty("Nothing sent yet.")) : ""}`;
  }

  function addModal() {
    modal("Add destination", `<form id="alert-target-form" class="form-grid">
      <label class="field full">Platform<select name="platform"><option value="discord">Discord channel (webhook)</option><option value="telegram">Telegram group or channel (chat ID)</option></select></label>
      <label class="field full">Discord webhook URL<input name="webhook" type="url" maxlength="300" placeholder="https://discord.com/api/webhooks/…" autocomplete="off"><small>Stays on the server: the workspace only sees the name.</small></label>
      <label class="field full">or Telegram chat ID<input name="chatId" maxlength="40" placeholder="-1001234567890 or @channelname"><small>Easier: just add the bot to the group, and it registers itself.</small></label>
      <label class="field full">Name shown here<input name="name" maxlength="60" placeholder="e.g. Night shift team"></label>
      <div class="field full"><button class="primary" type="submit">${live() ? "Check and add" : "Connect the Sheet first"}</button></div></form>`);
  }

  function confirmSend() {
    const d = ensure();
    if (!d.text.trim()) { toast("Write the message first."); return; }
    if (!d.targets.length) { toast("Pick at least one group or channel."); return; }
    if (d.linkUrl.trim() && !/^https:\/\/\S+$/.test(d.linkUrl.trim())) { toast("The button link must start with https://"); return; }
    const names = targets().filter((t) => d.targets.includes(t.id)).map((t) => t.name);
    const lv = LEVELS.find((l) => l.id === d.level) || LEVELS[0];
    modal(`Send ${lv.label.toLowerCase()} alert?`, `<p>This posts to ${names.length} ${names.length === 1 ? "place" : "places"} right away:</p><ul class="confirm-list">${names.map((n) => `<li>${e(n)}</li>`).join("")}</ul>${d.everyone ? '<p class="red-text">Discord channels get an @everyone ping.</p>' : ""}`, `${button("Cancel", "close")}${button(live() ? "Send now" : "Demo: can't send", "alert-confirm", "primary", live() ? "" : "disabled")}`);
  }

  async function send() {
    const d = ensure();
    $("#modal").close();
    if (!live()) { toast("Demo mode: connect the Google Sheet to send."); return; }
    sending = true; render();
    try {
      const body = await ctx.api("alertSend", { alert: { ...d } });
      const failed = body.results.filter((r) => !r.ok);
      const notes = body.results.filter((r) => r.note).map((r) => `${r.name}: ${r.note}`);
      log(`Alert sent to ${body.sent} of ${body.results.length}: ${d.title || d.text.slice(0, 40)}`);
      if (failed.length) modal("Some didn't go out", `<ul class="confirm-list">${body.results.map((r) => `<li>${r.ok ? "✓" : "✗"} ${e(r.name)}${r.ok ? "" : ` <span class="red-text">${e(r.error)}</span>`}</li>`).join("")}</ul>`, button("Close", "close"));
      else toast(`Sent to ${body.sent} ${body.sent === 1 ? "destination" : "destinations"}${notes.length ? ". " + notes.join(" ") : ""}`);
      if (!failed.length) Object.assign(d, { title: "", text: "", linkLabel: "", linkUrl: "", everyone: false, pin: false });
      save();
      remote = null;
      await load();
    } catch (err) {
      toast(`Not sent: ${err.message}`);
    } finally {
      sending = false;
      render();
    }
  }

  function updatePreview() {
    const d = ensure();
    const p = $("#alert-preview");
    if (p) p.innerHTML = previewHtml(d);
    const c = $("#alert-count");
    if (c) c.textContent = d.text.length;
  }

  function onClick(action, id) {
    if (action === "alert-template") {
      const t = TEMPLATES[Number(id)];
      if (t) { Object.assign(ensure(), { level: t.level, title: t.title, text: t.text }); save(); render(); $('[data-alert="text"]')?.focus(); }
      return true;
    }
    if (action === "alert-all") {
      const d = ensure(), list = targets();
      d.targets = d.targets.length === list.length ? [] : list.map((t) => t.id);
      save(); render();
      return true;
    }
    if (action === "alert-add") { addModal(); return true; }
    if (action === "alert-refresh") { remote = null; loadError = ""; load(); render(); return true; }
    if (action === "alert-confirm") { send(); return true; }
    if (action === "alert-remove") {
      const t = targets().find((x) => x.id === id);
      if (!t) return true;
      modal("Remove destination?", `<p>${e(t.name)} stops getting alerts. ${t.platform === "telegram" ? "To add it back, send /alertshere in the group." : "You'll need the webhook URL to add it back."}</p>`, `${button("Cancel", "close")}${button("Remove", "alert-remove-yes", "primary", `data-id="${e(id)}"`)}`);
      return true;
    }
    if (action === "alert-remove-yes") {
      $("#modal").close();
      ctx.api("alertRemoveTarget", { id }).then((body) => { remote = { ...remote, targets: body.targets }; toast("Removed"); render(); }).catch((err) => toast(err.message));
      return true;
    }
    return false;
  }
  function onSubmit(form, d) {
    if (form.id === "alert-form") { confirmSend(); return true; }
    if (form.id === "alert-target-form") {
      if (!live()) { toast("Connect the Google Sheet in Workspace settings first."); return true; }
      const target = d.platform === "telegram" ? { platform: "telegram", chatId: d.chatId, name: d.name } : { platform: "discord", webhook: d.webhook, name: d.name };
      const btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = "Checking…"; }
      ctx.api("alertAddTarget", { target }).then((body) => {
        remote = { ...remote, targets: body.targets };
        ensure().targets.push(body.id);
        $("#modal").close();
        toast("Destination added");
        save(); render();
      }).catch((err) => { toast(err.message); if (btn) { btn.disabled = false; btn.textContent = "Check and add"; } });
      return true;
    }
    return false;
  }
  function onInput(el) {
    if (el.dataset?.alertTarget) {
      const d = ensure();
      d.targets = el.checked ? [...new Set([...d.targets, el.dataset.alertTarget])] : d.targets.filter((x) => x !== el.dataset.alertTarget);
      save(); render();
      return true;
    }
    const k = el.dataset?.alert;
    if (!k) return false;
    const d = ensure();
    d[k] = el.type === "checkbox" ? el.checked : el.value;
    updatePreview();
    if (el.type === "radio" || el.type === "checkbox") save();
    return true;
  }
  return { view, onClick, onSubmit, onInput, onChange: (el) => { if (el.dataset?.alert && el.type !== "radio" && el.type !== "checkbox") { save(); return true; } return false; } };
}
