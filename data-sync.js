// Keeps the workspace's clients, finance, team, calendar and documents on the
// RTS data server (Railway, server/), so everyone signed in sees the same
// records. Which sections there are and who may read or change them is in
// store-core.js; the server enforces it.
//
// How it works: after sign-in the workspace pulls every section its role may
// read, then polls every 20 seconds (and when the tab comes back). A change is
// sent shortly after it's made, with the version it started from. If someone
// else saved that section in between, the server refuses and returns its copy;
// the two are merged record by record (merge3) and sent again.
//
// Sign-in stays with the Apps Script backend: the data server checks the same
// session token. Nothing is pulled or sent without one.
import { canWrite, emptyValue, merge3 } from "./store-core.js";

// The RTS data server (Railway project "RTS"). Kept here, not in config.js:
// a browser holding an older cached config.js would otherwise fail to load.
export const DATA_URL = "https://rts-data-production.up.railway.app";
const TOKEN_KEY = "rts-session";
const POLL_MS = 20_000;
const readToken = () => { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } };
const clone = (v) => JSON.parse(JSON.stringify(v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// What a poll asks for: every readable section, minus the ones this browser
// already holds at the given version ("clients.3,tasks.7"; 0 = the server had
// none). An idle poll then carries no records. A server that doesn't know
// `have` just answers with everything, as before.
export function pollPath(versions) {
  const have = Object.entries(versions).map(([k, v]) => `${k}.${v}`).join(",");
  return have ? `/api/data?have=${have}` : "/api/data";
}

export function createDataSync(ctx) {
  const { getState, render, toast, persist } = ctx;
  const url = (ctx.url && ctx.url()) || DATA_URL;
  let status = "off"; // off | loading | live | error
  let lastError = "";
  let role = "";
  let keys = [];
  let bases = {}; // key → { version, value } as last agreed with the server
  let localCopy = null; // this browser's records from before the first pull
  let serverEmpty = []; // readable sections the server has no copy of yet
  let pushTimer = null;
  let pollTimer = null;
  let busy = Promise.resolve();
  let deferred = false;
  let errorShown = false;
  // Counts sign-outs. A reply to a request made before the last one (or under
  // another session token) belongs to someone who is no longer signed in here:
  // it is dropped before anything reads it.
  let signIn = 0;

  const enabled = () => Boolean(url && readToken());

  async function request(method, path, body) {
    const asked = { signIn, token: readToken() };
    const superseded = () => asked.signIn !== signIn || asked.token !== readToken();
    const ended = () => Object.assign(new Error("That sign-in has ended."), { superseded: true });
    let res;
    try {
      res = await fetch(url.replace(/\/$/, "") + path, {
        method,
        headers: { Authorization: "Bearer " + readToken(), ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      // A request that dies on the network belongs to its own sign-in too: if
      // that has ended, its failure is nobody's to see or retry.
      throw superseded() ? ended() : err;
    }
    const data = await res.json().catch(() => ({ ok: false, error: `The data server answered ${res.status}.` }));
    if (superseded()) throw ended();
    if (res.status === 401 && data.signedOut) { ctx.onSignedOut?.(data.error); throw Object.assign(new Error(data.error || "Sign in again."), { signedOut: true }); }
    return { status: res.status, data };
  }

  // Re-render, unless the person is typing or has a dialog open: then wait.
  function refresh() {
    const a = document.activeElement;
    const typing = a && a.closest && a.closest("#main") && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    if (typing || document.querySelector("#modal")?.open) { deferred = true; return; }
    deferred = false;
    render();
  }
  document.addEventListener("focusout", () => { if (deferred) setTimeout(refresh, 0); });
  document.addEventListener("close", () => { if (deferred) setTimeout(refresh, 0); }, true);

  async function pull({ quiet = false } = {}) {
    if (!enabled()) return;
    await busy;
    const first = status !== "live";
    if (first) status = "loading";
    try {
      const { status: code, data } = await request("GET", pollPath(Object.fromEntries(Object.entries(bases).map(([k, b]) => [k, b.version]))));
      if (!data.ok) throw new Error(data.error || `The data server answered ${code}.`);
      const st = getState();
      if (!localCopy) {
        // What this browser held before going online (kept by the workspace
        // until it's moved up), so a reload before "Move them online" loses nothing.
        const before = ctx.backup?.() || st;
        localCopy = Object.fromEntries(data.keys.map((k) => [k, before[k] === undefined ? undefined : clone(before[k])]));
      }
      role = data.user.role;
      let changed = false;
      for (const k of keys) if (!data.keys.includes(k)) { st[k] = emptyValue(k); delete bases[k]; changed = true; } // role lost access
      keys = data.keys;
      serverEmpty = [];
      const unchanged = new Set(data.unchanged || []);
      for (const k of keys) {
        if (unchanged.has(k)) {
          // Still at the version held here: the server sent no copy.
          if (bases[k] && bases[k].version === 0) serverEmpty.push(k);
          continue;
        }
        const row = data.sections[k];
        if (!row) serverEmpty.push(k);
        const server = row ? row.value : emptyValue(k);
        const version = row ? row.version : 0;
        const base = bases[k];
        if (!base) {
          if (!same(st[k], server)) { st[k] = clone(server); changed = true; }
          bases[k] = { version, value: clone(server) };
        } else if (version > base.version) {
          const mine = st[k];
          const next = same(mine, base.value) ? clone(server) : merge3(base.value, mine, server);
          if (!same(mine, next)) { st[k] = next; changed = true; }
          bases[k] = { version, value: clone(server) };
        }
      }
      status = "live"; lastError = ""; errorShown = false;
      if (changed) persist(); // nothing new from the server: nothing to rewrite in this browser
      if (changed || first) refresh();
      schedule();
    } catch (err) {
      if (err.signedOut || err.superseded) return;
      status = "error"; lastError = err.message;
      if (!quiet && !errorShown) { toast(`Online data: ${err.message}`); errorShown = true; }
      if (first) refresh();
    }
  }

  async function flush() {
    if (status !== "live") return;
    const st = getState();
    const todo = keys.filter((k) => bases[k] && canWrite(role, k) && !same(st[k], bases[k].value));
    if (!todo.length) return;
    busy = Promise.all(todo.map((k) => send(k))).then(() => {}, () => {});
    await busy;
  }

  async function send(key, tries = 0) {
    const st = getState();
    const value = clone(st[key]);
    const base = bases[key];
    try {
      const { status: code, data } = await request("PUT", `/api/data/${key}`, { value, base: base.version });
      if (data.ok) {
        bases[key] = { version: data.version, value };
        persist();
        return;
      }
      if (code === 409 && data.current && tries < 3) {
        // Someone saved in between: merge their copy with this one and resend.
        const theirs = data.current.value ?? emptyValue(key);
        getState()[key] = merge3(base.value, getState()[key], theirs);
        bases[key] = { version: data.current.version, value: clone(theirs) };
        persist();
        refresh();
        return send(key, tries + 1);
      }
      throw new Error(data.error || `The data server answered ${code}.`);
    } catch (err) {
      if (err.signedOut || err.superseded) return;
      if (!errorShown) { toast(`Not saved online: ${err.message} It will retry.`); errorShown = true; }
      clearTimeout(pushTimer);
      pushTimer = setTimeout(flush, 10_000);
    }
  }

  function schedule() {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(flush, 800);
  }

  function start() {
    if (!enabled()) return;
    pull();
    clearInterval(pollTimer);
    pollTimer = setInterval(() => { if (document.visibilityState === "visible") pull({ quiet: true }).then(() => { if (deferred) refresh(); }); }, POLL_MS);
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && status !== "off") pull({ quiet: true }); });

  // Signed out: nothing synced stays in this browser.
  function forget() {
    clearInterval(pollTimer); clearTimeout(pushTimer);
    const st = getState();
    for (const k of keys) st[k] = emptyValue(k);
    keys = []; bases = {}; role = ""; localCopy = null; serverEmpty = []; status = "off";
    signIn += 1; // replies still on their way are for the session that just ended
    busy = Promise.resolve(); // and the next person's first pull doesn't wait for that session's save
  }

  // Sections the server has no copy of yet, for which this browser holds
  // records from before going online: the owner can send them up once.
  function uploadable() {
    if (status !== "live" || !localCopy) return [];
    return serverEmpty.filter((k) => canWrite(role, k) && localCopy[k] !== undefined && !same(localCopy[k], emptyValue(k)) && !same(localCopy[k], ctx.demoValue?.(k)));
  }
  async function uploadLocal() {
    const list = uploadable();
    const st = getState();
    for (const k of list) if (same(st[k], bases[k].value)) st[k] = clone(localCopy[k]);
    persist();
    await flush();
    await pull({ quiet: true });
    if (!uploadable().length) ctx.clearBackup?.();
    render();
    return list;
  }

  return {
    start, pull, schedule, forget, uploadable, uploadLocal,
    enabled, isLive: () => status === "live",
    status: () => status, error: () => lastError,
    // While live, these sections belong to the server: the browser copy is a cache.
    synced: () => keys.slice(),
  };
}
