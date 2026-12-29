// Connects the workspace to the live RTS backend (the Apps Script bound to the
// "RTS Recruiting" Google Sheet). When connected:
//  - applications come from the Sheet, and grades, stages, trials and notes
//    are written back one record at a time;
//  - the job ad, targets, posts and screening rules are kept in the Sheet's
//    Workspace tab, so the 15-minute auto-poster sees them;
//  - applicant records are not kept in this browser's storage.
// Every call carries the signed-in person's session token (account-view.js);
// the backend checks their role. The reviewer key is only used to create the
// owner account, and is never committed.
import { LIVE_APP_URL } from "./config.js";

const URL_KEY = "rts-live-url";
const KEY_KEY = "rts-live-key";
const TOKEN_KEY = "rts-session";
const read = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const write = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* storage blocked */ } };

export function createSync(ctx) {
  const { getState, render, toast, modal, button, field, e, $ } = ctx;
  let status = "off"; // off | connecting | live | error
  let lastError = "";
  let pushed = { apps: {}, workspace: "" };
  let timer = null;
  let pushing = Promise.resolve();
  let bot = {};
  // The backend's answer the page was last drawn from by a pull ("" = none, or
  // the records here changed since without a redraw).
  let drawn = "";
  // The Bangkok day of that drawing. The page shows today in many places (this
  // month, overdue bills, the date a new expense gets), so the first refresh of
  // a new day draws it again even when the answer is the same.
  let drawnDay = "";
  const today = () => ctx.today?.() || "";
  const answerOf = (body) => JSON.stringify([body.applications || [], body.bot || {}, body.workspace?.jobs || null, body.workspace?.recruitingRules || null]);

  const url = () => read(URL_KEY) || LIVE_APP_URL;
  const token = () => read(TOKEN_KEY);
  const configured = () => Boolean(url() && token());
  const isLive = () => configured() && status !== "error";

  // Without a session (signing in, setting a password) nothing is attached.
  async function send(action, extra = {}, auth = true) {
    // text/plain keeps this a "simple" request, which Apps Script accepts cross-origin.
    const res = await fetch(url(), { method: "POST", body: JSON.stringify({ action, ...(auth ? { token: token() } : {}), ...extra }) });
    const body = await res.json().catch(() => ({ ok: false, error: `The backend answered ${res.status}.` }));
    if (body.signedOut && auth) {
      write(TOKEN_KEY, "");
      ctx.onSignedOut?.(body.error);
    }
    if (!body.ok) throw new Error(body.error || "The backend refused the request.");
    return body;
  }
  const call = (action, extra) => send(action, extra, true);

  const workspacePayload = () => {
    const st = getState();
    return { jobs: ctx.serializeJobs(), recruitingRules: st.recruitingRules };
  };

  async function pull({ quiet = false } = {}) {
    if (!configured()) return;
    if (!quiet) status = "connecting";
    try {
      await pushing;
      const body = await call("pull");
      const st = getState();
      // A background refresh that brought back exactly what the page was last
      // drawn from, and this browser still holds: nothing to store or redraw
      // (redrawing a long page every two minutes freezes it, and drops
      // whatever is being typed).
      const answer = answerOf(body);
      if (quiet && status === "live" && answer === drawn && drawnDay === today() && nothingNew(body, st)) return;
      st.applicants = body.applications || [];
      bot = body.bot || {};
      pushed.apps = Object.fromEntries(st.applicants.map((a) => [a.ref, JSON.stringify(a)]));
      if (body.workspace?.recruitingRules) st.recruitingRules = body.workspace.recruitingRules;
      if (body.workspace?.jobs) st.jobs = body.workspace.jobs;
      else if (st.jobs) {
        // First connection: keep the real targets, drop the demo ones.
        const demo = new Set((st.jobs.targets || []).filter((t) => t.demo).map((t) => t.id));
        st.jobs.targets = (st.jobs.targets || []).filter((t) => !demo.has(t.id));
        st.jobs.posts = (st.jobs.posts || []).filter((p) => !demo.has(p.targetId));
      }
      pushed.workspace = body.workspace?.jobs ? JSON.stringify(workspacePayload()) : "";
      status = "live"; lastError = "";
      ctx.persist();
      // Noted before drawing: if midnight passes while the page is drawn, it was
      // drawn for the old day and the next refresh must draw it again.
      const day = today();
      render();
      drawn = body.workspace?.jobs ? answer : "";
      drawnDay = day;
      if (!body.workspace?.jobs) schedule();
    } catch (err) {
      status = "error"; lastError = err.message; drawn = "";
      if (!quiet) toast(`Google Sheet: ${err.message}`);
      render();
    }
  }

  // Is the backend's answer, value for value, what the workspace holds now?
  // Together with "it is the answer the page was last drawn from" (`drawn`),
  // only then is a pull a no-op. Anything else (a record changed on either
  // side, a save's answer that put the backend's copy here without a redraw,
  // no job data saved yet, the bot's status) takes the normal path.
  function nothingNew(body, st) {
    const theirs = body.applications || [];
    const mine = st.applicants || [];
    if (theirs.length !== mine.length || !body.workspace?.jobs) return false;
    const snaps = mine.map((a) => JSON.stringify(a));
    if (theirs.some((a, i) => JSON.stringify(a) !== snaps[i])) return false;
    if (JSON.stringify(body.bot || {}) !== JSON.stringify(bot)) return false;
    if (JSON.stringify(body.workspace.jobs) !== JSON.stringify(st.jobs)) return false;
    if (body.workspace.recruitingRules && JSON.stringify(body.workspace.recruitingRules) !== JSON.stringify(st.recruitingRules)) return false;
    // What a full pull would also note: everything here is as saved.
    pushed.apps = Object.fromEntries(mine.map((a, i) => [a.ref, snaps[i]]));
    pushed.workspace = JSON.stringify(workspacePayload());
    return true;
  }

  async function flush() {
    if (status !== "live") return;
    const st = getState();
    const jobs = [];
    for (const a of st.applicants || []) {
      if (!a.ref || a.demo) continue;
      const snap = JSON.stringify(a);
      if (pushed.apps[a.ref] === snap) continue;
      jobs.push(call("saveApplication", { record: a }).then((body) => {
        // Take the server's copy (bot fields, merged history) unless it was edited meanwhile.
        const list = getState().applicants || [];
        const i = list.findIndex((x) => x.ref === a.ref);
        if (body.record && i >= 0 && JSON.stringify(list[i]) === snap) {
          list[i] = { ...body.record, id: list[i].id };
          pushed.apps[a.ref] = JSON.stringify(list[i]);
          drawn = ""; // not on the page until the next refresh draws it
        } else pushed.apps[a.ref] = snap;
      }));
    }
    const ws = JSON.stringify(workspacePayload());
    if (ws !== pushed.workspace) {
      jobs.push(call("saveWorkspace", { data: JSON.parse(ws) }).then((body) => {
        pushed.workspace = ws;
        drawn = ""; // post statuses below reach the page on the next refresh
        // The server may have auto-posted since: take its post statuses.
        const serverPosts = new Map((body.workspace?.jobs?.posts || []).map((p) => [p.id, p]));
        for (const p of getState().jobs?.posts || []) {
          const s = serverPosts.get(p.id);
          if (s && s.postedBy === "auto" && p.status !== "posted") Object.assign(p, { status: s.status, postedAt: s.postedAt, url: s.url, postedBy: "auto", autoError: "" });
          else if (s?.autoError) Object.assign(p, { autoError: s.autoError, autoTries: s.autoTries });
        }
      }));
    }
    if (!jobs.length) return;
    pushing = Promise.allSettled(jobs).then((results) => {
      const failed = results.find((r) => r.status === "rejected");
      if (failed) toast(`Not saved to the Google Sheet: ${failed.reason.message}. It will retry on your next change.`);
    });
    await pushing;
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(flush, 700);
  }

  function start() {
    if (!configured() || !ctx.canPull()) return;
    pull();
    clearInterval(start.timer);
    start.timer = setInterval(() => { if (document.visibilityState === "visible" && status === "live" && ctx.canPull()) pull({ quiet: true }); }, 120000);
  }

  function connectModal() {
    modal("Google Sheet", `<form id="live-form" class="form-grid">
      <p class="field full">${status === "live" ? '<span class="positive">Connected.</span> Applications and job posts are saved in the RTS Recruiting Google Sheet.' : status === "error" ? `<span class="red-text">Not connected: ${e(lastError)}</span>` : "The web app this workspace signs in to and saves to."}</p>
      <label class="field full">Web app address<input name="url" type="url" required value="${e(url())}" placeholder="https://script.google.com/macros/s/…/exec"><small>Changing it signs you out; you sign in to the new address.</small></label>
      <div class="field full"><button class="primary" type="submit">Save address</button></div>
    </form>`);
  }

  // Signed out (by the person or by the backend): nothing private stays here.
  function forget() {
    write(TOKEN_KEY, ""); write(KEY_KEY, ""); status = "off";
    clearInterval(start.timer);
    delete getState().applicants; // demo records come back on the next load
    pushed = { apps: {}, workspace: "" };
    drawn = "";
    ctx.persist();
  }

  function onClick(action) {
    if (action === "live-connect") { connectModal(); return true; }
    return false;
  }
  function onSubmit(form, d) {
    if (form.id !== "live-form") return false;
    const u = String(d.url || "").trim();
    if (!/^(https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec|http:\/\/localhost:\d+\/exec)$/.test(u)) { toast("Paste the web app address that ends in /exec."); return true; }
    $("#modal").close();
    if (u === url()) return true;
    if (token()) send("logout").catch(() => {});
    forget();
    write(URL_KEY, u);
    ctx.onSignedOut?.("Sign in to the new address.");
    return true;
  }

  return {
    start, pull, schedule, onClick, onSubmit, isLive, configured, forget,
    hasBackend: () => Boolean(url()),
    signedIn: () => Boolean(token()),
    setToken: (t) => write(TOKEN_KEY, t),
    // Signing in and setting a password: no session yet.
    open: (action, extra) => send(action, extra, false),
    bot: () => bot,
    async poolCall(input) {
      await flush();
      const body = await call("poolCall", input);
      await pull({ quiet: true });
      return body;
    },
    status: () => status,
    // Other pages (Alerts) call the backend through the same key.
    api: (action, extra) => call(action, extra),
    formUrl: () => (configured() ? url() : ""),
    url,
  };
}
