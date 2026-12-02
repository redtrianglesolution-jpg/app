// Signing in, and the Settings page (My account · Users & roles · Workspace).
// The backend (apps-script/users.js) owns accounts, passwords and sessions;
// this file only shows them. Roles and pages come from access-core.js.
//
// Phases: checking → signin | bootstrap (no account yet) | setup (a setup
// link) | error → in. Without a backend address (prototype) the phase is
// "demo": no sign-in, everything visible, records in this browser.
import { PUBLIC_APP_URL } from "./config.js";
import { ROLES, roleLabel, canSee, assignableRoles, canManage, checkPassword, checkUsername, checkName, parseSetupCode, PASSWORD_MIN, USERNAME_RULE, PAGES } from "./access-core.js";

const PAGE_NAMES = {
  overview: "Overview", clients: "Clients", coverage: "Shift coverage", calendar: "Calendar", alerts: "Team Alerts", documents: "Documents",
  finance: "Finance", team: "Team", recruiting: "Recruiting", "job-posts": "Job posts", "shadow-management": "Shadow management",
  "shadow-training": "Shadow training", settings: "Settings",
};
const SESSION_DAYS = [1, 7, 14, 30, 60, 90];
const when = (iso) => (iso ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(new Date(iso)) : "Never");

export function createAccount(ctx) {
  const { sync, render, modal, toast, $, e, header, panel, button, empty, pill } = ctx;
  let phase = "checking";
  let me = null;
  let settings = { name: "RTS Inhouse", sessionDays: 14 };
  let sessions = 0;
  let setupCode = "";
  let gateError = "";
  let notice = "";
  let tab = "account";
  let users = null;
  let usersError = "";

  const role = () => (phase === "demo" ? "owner" : me?.role || "");
  const isAdmin = () => role() === "owner" || role() === "admin";
  const gated = () => phase !== "in" && phase !== "demo";
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === "file:";
  const setupBase = () => (local && PUBLIC_APP_URL ? PUBLIC_APP_URL : `${location.origin}${location.pathname}`);
  const setupLink = (code) => `${setupBase()}#setup=${encodeURIComponent(code)}`;

  async function start() {
    if (!sync.hasBackend()) { phase = "demo"; ctx.onSignedIn(); render(); return; }
    const m = /^#setup=(.+)$/.exec(location.hash);
    if (m) {
      // The secret leaves the address bar (and the history) straight away.
      setupCode = decodeURIComponent(m[1]);
      history.replaceState(null, "", location.pathname + location.search);
      phase = "setup"; notice = ""; render();
      return;
    }
    phase = "checking"; render();
    if (sync.signedIn()) {
      try { enter(await sync.api("me")); return; }
      catch (err) { if (sync.signedIn()) { phase = "error"; gateError = err.message; render(); return; } }
    }
    try {
      const s = await sync.open("authStatus");
      settings = { ...settings, ...s.settings };
      phase = s.hasUsers ? "signin" : "bootstrap";
    } catch (err) {
      phase = "error"; gateError = err.message;
    }
    render();
  }
  function enter(b) {
    if (b.token) sync.setToken(b.token);
    me = b.user; settings = { ...settings, ...(b.settings || {}) }; sessions = b.sessions || sessions || 1;
    phase = "in"; notice = ""; users = null;
    ctx.onSignedIn();
    render();
  }
  // Called by sync when the backend says the session is gone, and on sign-out.
  function signedOut(msg) {
    sync.forget();
    ctx.onForget?.();
    me = null; users = null; tab = "account";
    if ($("#modal").open) $("#modal").close();
    if (phase === "demo") return;
    phase = "signin"; notice = msg || "";
    render();
  }

  // ── sign-in screens ──
  function gateView() {
    const wrap = (title, sub, body) => `<div class="auth-wrap"><section class="auth-card" aria-labelledby="auth-title">
      <div class="auth-brand"><span class="brand-mark">△</span><span>RTS<span class="brand-sub">INHOUSE</span></span></div>
      <h1 id="auth-title">${title}</h1>${sub ? `<p class="auth-sub">${sub}</p>` : ""}
      ${notice ? `<p class="auth-note">${e(notice)}</p>` : ""}${body}
    </section><p class="auth-foot">△ Red Triangle Solutions · private workspace</p></div>`;
    const err = '<p class="auth-error" role="alert" hidden></p>';
    const pwRule = `<small>At least ${PASSWORD_MIN} characters. A few unrelated words are easy to remember and hard to guess.</small>`;
    if (phase === "checking") return wrap("Checking your sign-in…", "", '<div class="auth-spin" aria-hidden="true"></div>');
    if (phase === "error") return wrap("Can’t reach the workspace", `The RTS backend didn’t answer: ${e(gateError)}`, button("Try again", "auth-retry", "primary"));
    if (phase === "bootstrap") {
      return wrap("Create the owner account", "First time only. This makes you the owner. Then add your partners and team in Settings → Users &amp; roles; each of them picks their own password.",
        `<form id="auth-bootstrap" class="auth-form" autocomplete="on">
          <label class="field">Your name<input name="name" required maxlength="60" autocomplete="name"></label>
          <label class="field">Username<input name="username" required maxlength="32" autocomplete="username" autocapitalize="none" spellcheck="false"><small>${e(USERNAME_RULE)}</small></label>
          <label class="field">Password<input name="password" type="password" required minlength="${PASSWORD_MIN}" autocomplete="new-password">${pwRule}</label>
          <label class="field">Password again<input name="confirm" type="password" required autocomplete="new-password"></label>
          <label class="field">Reviewer key<input name="key" type="password" required autocomplete="off"><small>From the Apps Script editor: run <code>showReviewerKey</code> and copy it from the log. After this, the key no longer opens the workspace.</small></label>
          ${err}<button class="primary" type="submit">Create owner account</button>
        </form>`);
    }
    if (phase === "setup") {
      const code = parseSetupCode(setupCode);
      return wrap("Set your password", code ? "Your setup link is loaded. Pick a password only you know; nobody at RTS will ever ask for it." : "Paste the setup code you were sent.",
        `<form id="auth-setup" class="auth-form">
          ${code ? `<input type="hidden" name="code" value="${e(setupCode)}">` : `<label class="field">Setup code<input name="code" required autocomplete="off" spellcheck="false" placeholder="xxxxxxxx.xxxxxxxxxxxx"></label>`}
          <label class="field">New password<input name="password" type="password" required minlength="${PASSWORD_MIN}" autocomplete="new-password">${pwRule}</label>
          <label class="field">Password again<input name="confirm" type="password" required autocomplete="new-password"></label>
          ${err}<button class="primary" type="submit">Set password and sign in</button>
        </form><button class="text-btn auth-alt" data-action="auth-back">Back to sign in</button>`);
    }
    return wrap(`Sign in to ${e(settings.name)}`, "",
      `<form id="auth-login" class="auth-form" autocomplete="on">
        <label class="field">Username<input name="username" required autocomplete="username" autocapitalize="none" spellcheck="false" autofocus></label>
        <label class="field">Password<input name="password" type="password" required autocomplete="current-password"></label>
        ${err}<button class="primary" type="submit">Sign in</button>
      </form><button class="text-btn auth-alt" data-action="auth-have-code">I have a setup link or code</button>
      <p class="auth-help">Forgot your password? Ask an owner or admin for a new setup link.</p>`);
  }

  // Runs a backend call from a form: the button waits, errors show in the form.
  async function submitting(form, run) {
    const btn = form.querySelector('button[type="submit"]');
    const box = form.querySelector(".auth-error, .form-error");
    const label = btn?.textContent;
    if (btn) { btn.disabled = true; btn.textContent = "Working…"; }
    if (box) box.hidden = true;
    try { await run(); }
    catch (err) {
      if (box && form.isConnected) { box.textContent = err.message; box.hidden = false; }
      else toast(err.message);
    } finally {
      if (btn && form.isConnected) { btn.disabled = false; btn.textContent = label; }
    }
  }
  const fail = (msg) => { throw new Error(msg); };
  const pwPair = (d, who) => {
    const err = checkPassword(d.password, who);
    if (err) fail(err);
    if (d.password !== d.confirm) fail("The two passwords don’t match.");
  };

  // ── settings page ──
  function settingsView() {
    const tabs = [["account", "My account"], ...(isAdmin() ? [["users", "Users & roles"], ["workspace", "Workspace"]] : [])];
    if (!tabs.some((t) => t[0] === tab)) tab = "account";
    if (tab === "users" && phase === "in" && users === null && !usersError) loadUsers();
    const bar = `<div class="tabs set-tabs" role="tablist">${tabs.map(([id, l]) => `<button role="tab" aria-selected="${id === tab}" data-action="set-tab" data-id="${id}" class="${id === tab ? "active" : ""}">${l}</button>`).join("")}</div>`;
    const sub = phase === "demo" ? "Demo mode: no sign-in, records saved in this browser." : `Signed in as ${e(me.name)} · ${roleLabel(me.role)}`;
    const body = tab === "users" ? usersTab() : tab === "workspace" ? workspaceTab() : accountTab();
    return header("Settings", sub) + bar + `<div class="stack set-body">${body}</div>`;
  }

  function accountTab() {
    if (phase === "demo") return panel("No sign-in in demo mode", "", `<div class="panel-body"><p>Accounts, passwords and roles work once this workspace is connected to the RTS backend (the Google Sheet web app in <code>config.js</code>). Until then anyone with this browser sees everything, and all records are fictional.</p></div>`);
    const r = ROLES.find((x) => x.id === me.role);
    return `<div class="grid-2 set-grid">${panel("Profile", "How you show up in the workspace.", `<form id="acct-profile" class="form-grid panel-body">
        <label class="field full">Name<input name="name" required maxlength="60" value="${e(me.name)}" autocomplete="name"></label>
        <label class="field">Username<input value="${e(me.username)}" readonly></label>
        <label class="field">Role<input value="${e(roleLabel(me.role))}" readonly></label>
        <p class="field full muted">${e(r?.about || "")}</p>
        <p class="form-error" role="alert" hidden></p>
        <div class="field full"><button class="primary" type="submit">Save name</button></div>
      </form>`)}
      ${panel("Password", `Last changed ${e(when(me.passwordAt))}.`, `<form id="acct-password" class="form-grid panel-body">
        <input type="text" name="username" value="${e(me.username)}" autocomplete="username" hidden>
        <label class="field full">Current password<input name="current" type="password" required autocomplete="current-password"></label>
        <label class="field full">New password<input name="password" type="password" required minlength="${PASSWORD_MIN}" autocomplete="new-password"><small>At least ${PASSWORD_MIN} characters. Changing it signs you out on your other devices.</small></label>
        <label class="field full">New password again<input name="confirm" type="password" required autocomplete="new-password"></label>
        <p class="form-error" role="alert" hidden></p>
        <div class="field full"><button class="primary" type="submit">Change password</button></div>
      </form>`)}</div>
      ${panel("Signed-in devices", `${sessions} device${sessions === 1 ? "" : "s"} signed in. A device that isn’t used for ${settings.sessionDays} day${settings.sessionDays === 1 ? "" : "s"} is signed out by itself.`,
        `<div class="panel-body set-actions">${button("Sign out", "sign-out", "secondary")}${button("Sign out of all devices", "sign-out-all", "subtle")}<p class="muted">Lost a phone or used a shared computer? Sign out of all devices, then sign in again here.</p></div>`)}`;
  }

  async function loadUsers() {
    users = null; usersError = "";
    try { users = (await sync.api("listUsers")).users; }
    catch (err) { usersError = err.message; }
    if (location.hash.slice(1) === "settings" && tab === "users") render();
  }
  function statusPill(u) {
    if (u.status === "disabled") return pill("Turned off");
    if (u.locked) return pill("Locked", "red");
    if (u.status === "invited") return u.setupExpired ? pill("Link expired", "red") : pill("Waiting for password", "amber");
    return pill("Active", "green");
  }
  function usersTab() {
    if (phase === "demo") return panel("Users & roles", "", empty("Accounts need the RTS backend. Connect it (config.js) and sign in as the owner to add people."));
    const list = users === null
      ? (usersError ? empty(`Couldn’t load accounts: ${e(usersError)} ${button("Try again", "users-reload", "text-btn")}`) : empty("Loading accounts…"))
      : `<div class="table-wrap"><table class="users-table"><thead><tr><th>Person</th><th>Role</th><th>Status</th><th>Last sign-in</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${users.map((u) => {
        const self = u.id === me.id;
        const mine = canManage(me.role, u.role) && !self;
        const acts = !mine ? (self ? '<span class="muted">You</span>' : `<span class="muted">${roleLabel(u.role)}s are managed by an owner</span>`) : [
          button("Edit", "user-edit", "text-btn", `data-id="${e(u.id)}"`),
          button(u.status === "invited" ? "New setup link" : "Reset password", "user-reset", "text-btn", `data-id="${e(u.id)}"`),
          u.locked ? button("Unlock", "user-unlock", "text-btn", `data-id="${e(u.id)}"`) : "",
          button(u.status === "disabled" ? "Turn on" : "Turn off", "user-toggle", "text-btn", `data-id="${e(u.id)}"`),
          button("Remove", "user-remove", "text-btn danger", `data-id="${e(u.id)}"`),
        ].join("");
        return `<tr><td><strong>${e(u.name)}</strong><small class="muted user-handle">@${e(u.username)}</small></td><td>${pill(roleLabel(u.role), u.role === "owner" ? "red" : "")}</td><td>${statusPill(u)}${u.status === "invited" && !u.setupExpired && u.setupExpires ? `<small class="muted user-handle">link until ${e(when(new Date(u.setupExpires).toISOString()))}</small>` : ""}</td><td>${e(when(u.lastLoginAt))}</td><td class="user-acts">${acts}</td></tr>`;
      }).join("")}</tbody></table></div>`;
    const matrix = `<div class="table-wrap"><table class="role-table"><thead><tr><th>Role</th><th>What they can do</th><th>Pages</th></tr></thead><tbody>${ROLES.map((r) => `<tr><td><strong>${e(r.label)}</strong></td><td>${e(r.about)}</td><td class="muted">${PAGES[r.id].map((p) => e(PAGE_NAMES[p] || p)).join(" · ")}</td></tr>`).join("")}</tbody></table></div>`;
    return panel("People", "Everyone signs in with their own username and password. You never see or set anyone’s password: adding someone gives a one-time setup link (72 hours) and they pick their own.", list, button("Add person", "user-new", "primary")) +
      panel("Roles", "The backend checks the role on every request; hidden pages aren’t just hidden.", matrix);
  }

  function workspaceTab() {
    const live = phase === "in";
    const form = live ? `<form id="ws-settings" class="form-grid panel-body">
        <label class="field">Workspace name<input name="name" required maxlength="40" value="${e(settings.name)}"><small>Shown on the sign-in page and the top bar.</small></label>
        <label class="field">Keep people signed in for<select name="sessionDays">${SESSION_DAYS.map((d) => `<option value="${d}" ${d === settings.sessionDays ? "selected" : ""}>${d} day${d === 1 ? "" : "s"} without use</option>`).join("")}</select><small>Applies to new sign-ins.</small></label>
        <p class="field full muted">Sign-in protection: 5 wrong passwords lock an account for 15 minutes. Passwords are stored only as salted hashes in the backend’s Script properties.</p>
        <p class="form-error" role="alert" hidden></p>
        <div class="field full"><button class="primary" type="submit">Save workspace settings</button></div>
      </form>` : empty("Workspace name and sign-in length are saved in the backend once it’s connected.");
    const backend = panel("Backend", sync.hasBackend() ? (sync.isLive() ? "Connected to the RTS Recruiting Google Sheet." : "Signed in; recruiting data loads on the Recruiting page.") : "Not connected: demo mode.",
      `<div class="panel-body set-actions"><p class="muted">Web app: <code>${e(sync.url() || "none")}</code></p>${role() === "owner" ? button("Change address", "live-connect", "secondary") : ""}</div>`);
    return panel("Workspace", "", form) + backend + ctx.localDataPanel();
  }

  // ── people dialogs ──
  function personForm(u) {
    const roles = assignableRoles(me.role);
    const self = u && u.id === me.id;
    modal(u ? `Edit ${e(u.name)}` : "Add person", `<form id="${u ? "user-edit" : "user-add"}" class="form-grid" ${u ? `data-id="${e(u.id)}"` : ""}>
      <label class="field full">Name<input name="name" required maxlength="60" value="${e(u?.name || "")}" placeholder="John"></label>
      ${u ? `<label class="field">Username<input value="${e(u.username)}" readonly></label>` : `<label class="field">Username<input name="username" required maxlength="32" autocapitalize="none" spellcheck="false" placeholder="john"><small>${e(USERNAME_RULE)} They sign in with it.</small></label>`}
      <label class="field">Role<select name="role" ${self ? "disabled" : ""}>${roles.map((r) => `<option value="${r}" ${r === (u?.role || "staff") ? "selected" : ""}>${roleLabel(r)}</option>`).join("")}</select></label>
      <div class="field full role-notes">${roles.map((r) => `<p><strong>${roleLabel(r)}:</strong> ${e(ROLES.find((x) => x.id === r).about)}</p>`).join("")}</div>
      <p class="form-error field full" role="alert" hidden></p>
      <div class="field full"><button class="primary" type="submit">${u ? "Save" : "Add and get setup link"}</button></div>
    </form>`);
  }
  function showLink(u, code, fresh) {
    const link = setupLink(code);
    modal(`Setup link for ${e(u.name)}`, `<div class="stack setup-share">
      <p>${fresh ? "Account made." : "Their old password no longer works, and they’re signed out everywhere."} Send ${e(u.name)} this link (Telegram DM or in person). They open it and pick their own password.</p>
      <label class="field">Setup link<input id="setup-link" readonly value="${e(link)}"></label>
      <p class="muted">Works once, for 72 hours. It’s shown only now: if it gets lost, make a new one with “Reset password”. They sign in as <strong>@${e(u.username)}</strong>. If the link won’t open, they choose “I have a setup link or code” on the sign-in page and paste: <code class="setup-code">${e(code)}</code></p>
      <p class="warning">Treat the link like a key until it’s used: send it only to ${e(u.name)}.</p>
    </div>`, button("Copy link", "copy-setup", "primary") + button("Done", "close"));
  }
  const findUser = (id) => (users || []).find((u) => u.id === id);
  async function userCall(action, extra, okMsg) {
    try {
      const b = await sync.api(action, extra);
      if (okMsg) toast(okMsg);
      await loadUsers();
      return b;
    } catch (err) { toast(err.message); return null; }
  }
  function confirmBox(title, text, yesLabel, yesAction, id) {
    modal(title, `<p>${text}</p>`, button("Cancel", "close") + button(yesLabel, yesAction, "primary", `data-id="${e(id)}"`));
  }

  function onClick(a, id) {
    switch (a) {
      case "auth-retry": start(); return true;
      case "auth-have-code": phase = "setup"; setupCode = ""; notice = ""; render(); return true;
      case "auth-back": phase = "signin"; notice = ""; render(); return true;
      case "set-tab": tab = id; if (id === "users") { users = null; usersError = ""; } render(); return true;
      case "users-reload": usersError = ""; loadUsers(); return true;
      case "sign-out":
        sync.api("logout").catch(() => {}).finally(() => signedOut("You’re signed out."));
        return true;
      case "sign-out-all":
        confirmBox("Sign out of all devices?", "Every device signed in as you, including this one, is signed out. You sign in again with your password.", "Sign out everywhere", "sign-out-all-yes", "");
        return true;
      case "sign-out-all-yes":
        sync.api("logoutAll").then(() => signedOut("Signed out of all devices."), (err) => toast(err.message));
        return true;
      case "user-new": personForm(null); return true;
      case "user-edit": { const u = findUser(id); if (u) personForm(u); return true; }
      case "user-reset": {
        const u = findUser(id);
        if (u) confirmBox(u.status === "invited" ? `New setup link for ${e(u.name)}?` : `Reset ${e(u.name)}’s password?`, u.status === "invited" ? "The old link stops working." : `Their current password stops working now and they’re signed out everywhere. You get a new setup link to send them.`, u.status === "invited" ? "Make new link" : "Reset password", "user-reset-yes", id);
        return true;
      }
      case "user-reset-yes":
        userCall("resetUser", { id }).then((b) => { if (b) showLink(b.user, b.code, false); });
        return true;
      case "user-unlock": userCall("updateUser", { id, unlock: true }, "Unlocked."); return true;
      case "user-toggle": {
        const u = findUser(id);
        if (!u) return true;
        if (u.status === "disabled") userCall("updateUser", { id, disabled: false }, `${u.name} can sign in again.`);
        else confirmBox(`Turn off ${e(u.name)}?`, "They’re signed out everywhere and can’t sign in until you turn them back on. Nothing they made is deleted.", "Turn off", "user-off-yes", id);
        return true;
      }
      case "user-off-yes": $("#modal").close(); userCall("updateUser", { id, disabled: true }, "Turned off."); return true;
      case "user-remove": {
        const u = findUser(id);
        if (u) confirmBox(`Remove ${e(u.name)}?`, `The account <strong>@${e(u.username)}</strong> is deleted and they can’t sign in. To pause someone instead, use “Turn off”. This can’t be undone.`, "Remove account", "user-remove-yes", id);
        return true;
      }
      case "user-remove-yes": $("#modal").close(); userCall("removeUser", { id }, "Account removed."); return true;
      case "copy-setup": {
        const input = $("#setup-link");
        if (!input) return true;
        (navigator.clipboard?.writeText(input.value) || Promise.reject()).then(() => toast("Link copied."), () => { input.select(); toast("Press ⌘C / Ctrl+C to copy."); });
        return true;
      }
      default: return false;
    }
  }

  function onSubmit(form, d) {
    switch (form.id) {
      case "auth-login":
        submitting(form, async () => { enter(await sync.open("login", { username: d.username, password: d.password })); });
        return true;
      case "auth-bootstrap":
        submitting(form, async () => {
          const bad = checkName(d.name) || checkUsername(d.username);
          if (bad) fail(bad);
          pwPair(d, d);
          enter(await sync.open("bootstrapOwner", { name: d.name, username: d.username, password: d.password, key: String(d.key || "").trim() }));
          toast("Owner account ready. Add your team in Settings → Users & roles.");
        });
        return true;
      case "auth-setup":
        submitting(form, async () => {
          if (!parseSetupCode(d.code)) fail("That setup code isn’t complete. Copy the whole link or code again.");
          pwPair(d, {});
          enter(await sync.open("setupPassword", { code: String(d.code).trim(), password: d.password }));
          toast("Password set. You’re signed in.");
        });
        return true;
      case "acct-profile":
        submitting(form, async () => { me = (await sync.api("updateProfile", { name: d.name })).user; toast("Name saved."); render(); });
        return true;
      case "acct-password":
        submitting(form, async () => {
          pwPair(d, me);
          const b = await sync.api("changePassword", { current: d.current, password: d.password });
          sync.setToken(b.token);
          me = b.user; sessions = 1;
          toast("Password changed. Your other devices are signed out.");
          render();
        });
        return true;
      case "ws-settings":
        submitting(form, async () => { settings = (await sync.api("saveSettings", { settings: { name: d.name, sessionDays: Number(d.sessionDays) } })).settings; toast("Workspace settings saved."); render(); });
        return true;
      case "user-add":
        submitting(form, async () => {
          const bad = checkName(d.name) || checkUsername(d.username);
          if (bad) fail(bad);
          const b = await sync.api("addUser", { name: d.name, username: d.username, role: d.role });
          await loadUsers();
          showLink(b.user, b.code, true);
        });
        return true;
      case "user-edit":
        submitting(form, async () => {
          const id = form.dataset.id;
          const u = findUser(id);
          await sync.api("updateUser", { id, name: d.name, ...(d.role && d.role !== u?.role ? { role: d.role } : {}) });
          $("#modal").close();
          toast("Saved.");
          await loadUsers();
        });
        return true;
      default: return false;
    }
  }

  return {
    start, gated, gateView, settingsView, onClick, onSubmit, signedOut,
    role,
    canSee: (page) => phase === "demo" || (phase === "in" && canSee(me.role, page)),
    user: () => me,
    workspaceName: () => settings.name,
    isDemo: () => phase === "demo",
  };
}
