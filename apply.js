// Public operator application (apply.html). Questions and validation come from
// recruiting-core.js, the same module the workspace scores with.
//
// Three modes:
//  - live: served by the RTS Apps Script (apps-script/build/Form.html). The
//    link's parameters arrive as window.RTS_PARAMS, and the application and
//    screenshots go to the Google Sheet and Drive through google.script.run.
//  - hosted: the same form as a static page off Google (apps-script/build/site),
//    so it opens in browsers signed in to several Google accounts. It reads the
//    link's parameters itself and talks to the Apps Script web app at
//    window.RTS_API with fetch (doGet ?api=status, doPost action "apply").
//  - prototype: opened as dist/apply.html. The application is saved in this
//    browser's storage (INBOX_KEY) for the workspace to pick up; files are
//    checked for presence but not uploaded.
import {
  CEFR, ROLES, TEAM_ROLES, GENDERS, SHIFTS, SOURCES, MANAGEMENT, EXPERIENCE, SCENARIOS, NOTES_PROFILE,
  JUDGEMENT, TEAM_QUESTIONS, MOTIVATION, TESTS, normalizeApplication, INBOX_KEY, DEVICES, BACKGROUNDS, YES_NO,
} from "./recruiting-core.js";
import { escapeHTML as e } from "./core.js";

const DRAFT_KEY = "rts-apply-draft-v1";
const STEPS = ["About you", "Availability", "Skill tests", "Experience", "Scenarios", "Judgement", "Finish"];
const root = document.getElementById("apply-root");
const GS = Boolean(globalThis.google?.script?.run);
const API = String(globalThis.RTS_API || "");
const LIVE = GS || Boolean(API);
// The hosted page also serves the ID + NDA step (?page=docs); then this form stays idle.
const ACTIVE = !globalThis.RTS_DOCS;
const params = GS ? new Map(Object.entries(globalThis.RTS_PARAMS || {})) : new URLSearchParams(location.search);
const sourceParam = String(params.get("src") || params.get("utm_source") || "").toLowerCase();

// A job post can lock the role (?role=Team%20lead), so each ad gets the right form.
const lockedRole = ROLES.find(([id]) => id.toLowerCase() === String(params.get("role") || "").toLowerCase())?.[0] || "";
const blank = {
  role: "Operator", name: "", telegram: "", discord: "", whatsapp: "", email: "", country: "", age: "", gender: "", languages: "",
  source: SOURCES.find((s) => s.toLowerCase() === sourceParam) || "", sourceDetail: "", management: "",
  shifts: [], hoursPerWeek: "", startDate: "", deviceType: "", ramGb: "", expectedPay: "",
  english: "", wpm: "", accuracy: "", mbps: "", backupInternet: "", longTerm: "", videoUrl: "",
  experience: "", platforms: "", weeklySales: "", largestPageFans: "", background: "", summary: "",
  scenarios: {}, notes: "", motivation: "", judgement: {}, team: {}, confirm: false, website: "",
};
let data;
try { data = { ...blank, ...JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}") }; } catch { data = { ...blank }; }
if (lockedRole) data.role = lockedRole;
// Arrived from the RTS bot: prefill the Telegram username it already knows.
const tgParam = String(params.get("tg") || "").replace(/^@/, "");
if (!data.telegram && /^[A-Za-z0-9_]{4,32}$/.test(tgParam)) data.telegram = tgParam;
const files = {};
let step = -1;
let error = "";
const signals = { pasteCount: 0, pastedChars: 0, scenarioMs: 0, since: null, started: Date.now() };
const shuffled = JUDGEMENT.map((q) => ({ ...q, options: [...q.options].sort(() => Math.random() - 0.5) }));
let closed = false;
if (GS) closed = globalThis.RTS_OPEN === false;
else if (API) {
  if (ACTIVE) fetch(`${API}?api=status`).then((r) => r.json()).then((s) => { if (s && s.open === false) { closed = true; render(); } }).catch(() => { /* submit still reports a closed form */ });
} else { try { closed = localStorage.getItem(`${INBOX_KEY}:open`) === "0"; } catch { /* storage blocked */ } }
let sending = false;

const persist = () => {
  const { website, confirm, ...keep } = data;
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(keep)); } catch { /* the form still works */ }
};
const len = (v) => String(v || "").trim().length;
const isTeam = () => TEAM_ROLES.includes(data.role);
const options = (list, value) => list.map(([k, label]) => `<option value="${e(k)}" ${k === value ? "selected" : ""}>${e(label)}</option>`).join("");
// Each label points at its control by id, so a dropdown's name is just its
// label (not every option inside it) for screen readers.
const idFor = (name) => `f-${String(name).replace(/[^a-z0-9]/gi, "-")}`;
const hintHTML = (name, hint) => (hint ? `<span class="hint" id="${idFor(name)}-hint">${hint}</span>` : "");
const described = (name, hint) => (hint ? `aria-describedby="${idFor(name)}-hint"` : "");
const input = (label, name, type = "text", extra = "", hint = "") =>
  `<div class="field"><label for="${idFor(name)}">${label}</label><input id="${idFor(name)}" name="${name}" type="${type}" value="${e(data[name])}" ${extra} ${described(name, hint)}>${hintHTML(name, hint)}</div>`;
const select = (label, name, list, hint = "") =>
  `<div class="field"><label for="${idFor(name)}">${label}</label><select id="${idFor(name)}" name="${name}" ${described(name, hint)}><option value="">Select…</option>${options(list, data[name])}</select>${hintHTML(name, hint)}</div>`;
const area = (label, path, hint = "") => {
  const [group, key] = path.split(".");
  const value = key ? data[group][key] : data[group];
  return `<div class="field full"><label for="${idFor(path)}">${label}</label>${hintHTML(path, hint)}<textarea id="${idFor(path)}" name="${path}" data-track="paste" maxlength="4000" ${described(path, hint)}>${e(value || "")}</textarea></div>`;
};
const file = (label, name, accept = "image/png,image/jpeg,image/webp", multiple = false) =>
  `<div class="field"><label for="${idFor(`file-${name}`)}">${label}</label><input id="${idFor(`file-${name}`)}" type="file" name="file:${name}" accept="${accept}" ${multiple ? "multiple" : ""} aria-describedby="${idFor(`file-${name}`)}-hint"><span class="hint" id="${idFor(`file-${name}`)}-hint">${files[name]?.length ? e(files[name].map((f) => f.name).join(", ")) : "PNG, JPG or WEBP"}</span></div>`;

function stepBody() {
  if (step === 0) return `<div class="form-grid">
    ${input("Full name", "name", "text", 'autocomplete="name" maxlength="120"')}
    ${input("Telegram username", "telegram", "text", 'placeholder="@yourname" autocapitalize="off"', "This is how we’ll contact you.")}
    ${input("Discord (optional)", "discord", "text", 'autocapitalize="off"')}
    ${input("WhatsApp (optional)", "whatsapp", "tel", 'placeholder="+63 917 555 0101"')}
    ${input("Email (optional)", "email", "email", 'autocomplete="email"')}
    ${input("Country", "country", "text", 'autocomplete="country-name"')}
    ${input("Age", "age", "number", 'inputmode="numeric" min="0" max="120"')}
    ${select("Gender", "gender", GENDERS)}
    ${input("Languages you can chat in fluently", "languages", "text", 'placeholder="English, Tagalog"')}
    ${lockedRole ? "" : select("Role", "role", ROLES)}
    ${select("Have you led a chat or support team?", "management", MANAGEMENT)}
    ${select("Where did you find this job?", "source", SOURCES.map((s) => [s, s]))}
    ${["Referral", "Other"].includes(data.source) ? input(data.source === "Referral" ? "Who referred you?" : "Where exactly?", "sourceDetail") : ""}
  </div>`;
  if (step === 1) return `<div class="q"><strong>Which shifts can you work?</strong><span class="hint">Most fans are in the US, so the first shift gets priority.</span>
    ${SHIFTS.map((s) => `<label class="choice"><input type="checkbox" name="shift" value="${s.id}" ${data.shifts.includes(s.id) ? "checked" : ""}><span><strong>${e(s.label)}</strong><small>${e(s.detail)}</small></span></label>`).join("")}</div>
    <div class="form-grid">${input("Hours per week", "hoursPerWeek", "number", 'inputmode="numeric" min="0" max="100"')}${input("Earliest start date", "startDate", "date")}
    ${input("Expected monthly pay (USD)", "expectedPay", "number", 'inputmode="numeric" min="0"', "For full-time hours. An honest number helps us match you to the right role.")}
    ${select("Can you commit to a fixed 8-hour shift, long-term (6+ months)?", "longTerm", YES_NO)}</div>
    <div class="form-grid">${select("What will you work on?", "deviceType", DEVICES, "Chatting runs several browser tabs and tools at once; a phone isn’t enough.")}
    ${data.deviceType === "Mac" || data.deviceType === "Phone" ? "" : input("RAM (GB)", "ramGb", "number", 'inputmode="numeric" min="0" max="1024"', "Windows: Settings → System → About. Shown as “Installed RAM”.")}</div>`;
  if (step === 2) return `<div class="form-grid">
    ${select("English test result", "english", CEFR.map((l) => [l, l]), `Take the <a href="${TESTS.english}" target="_blank" rel="noreferrer">Cambridge English test</a> and select your level.`)}
    ${file("Screenshot of your English result", "english")}
    ${input("Typing speed (WPM)", "wpm", "number", 'inputmode="numeric" min="0"', `<a href="${TESTS.typing}" target="_blank" rel="noreferrer">Take the typing test</a>`)}
    ${input("Typing accuracy (%)", "accuracy", "number", 'inputmode="numeric" min="0" max="100"')}
    ${file("Screenshot of your typing result", "typing")}
    ${input("Internet download speed (Mbps)", "mbps", "number", 'inputmode="decimal" min="0"', `<a href="${TESTS.internet}" target="_blank" rel="noreferrer">Run the speed test</a>`)}
    ${select("Do you have backup internet?", "backupInternet", [["YES", "Yes: mobile data or a second line"], ["NO", "No"]], "Required: a shift can’t stop when the main line drops.")}
    ${file("Screenshot of your speed test", "internet")}
    ${input("Workstation video link (optional)", "videoUrl", "url", 'placeholder="https:\/\/"', "A short unedited video (Google Drive or Loom) of your setup with today’s date visible. Applicants who send one are reviewed first.")}
  </div>`;
  if (step === 3) return `<div class="form-grid">
    ${select("Chatting experience", "experience", EXPERIENCE.map((x) => [x.id, x.label]))}
    ${data.experience && data.experience !== "NONE" ? `${input("Platforms you’ve chatted on", "platforms", "text", 'placeholder="OnlyFans, Fansly…"')}${input("Biggest page you’ve chatted on (number of fans)", "largestPageFans", "number", 'inputmode="numeric" min="0"')}${input("Average weekly sales (USD)", "weeklySales", "number", 'min="0"', "Leave blank if you don’t know. Claims without proof don’t count.")}${file("Proof of sales (up to 3)", "sales", "image/png,image/jpeg,image/webp,application/pdf", true)}` : ""}
    ${select("Other work you’ve done", "background", BACKGROUNDS, "No chatting experience? Sales and customer support carry over well.")}
    ${area("Relevant work experience", "summary", "Chatting, sales, customer support, social media: anything that shows how you work.")}
  </div>`;
  if (step === 4) return `<p class="hint">Write the way you’d really chat, in the creator’s approved voice. Short and natural beats long and formal. Use your own words: pasted or AI-written answers score lower.</p>
    <div class="form-grid">${SCENARIOS.map((q, i) => area(`${i + 1}. ${q.title}`, `scenarios.${q.id}`, q.prompt)).join("")}
    ${area(`${SCENARIOS.length + 1}. Fan notes`, "notes", `${NOTES_PROFILE} Write the notes you would save on this fan.`)}</div>`;
  if (step === 5) return shuffled.map((q, i) => `<fieldset class="q" style="border:0;padding:0;margin:0"><legend><strong>${i + 1}. ${e(q.prompt)}</strong></legend>
    ${q.options.map((o) => `<label class="choice"><input type="radio" name="j:${q.id}" value="${o.id}" ${data.judgement[q.id] === o.id ? "checked" : ""}><span>${e(o.text)}</span></label>`).join("")}</fieldset>`).join("");
  if (step === 6) return `<div class="form-grid">${area("Motivation", "motivation", MOTIVATION.prompt)}
    ${isTeam() ? `<p class="hint field full" style="margin:0">You’re applying for a ${data.role === "QA reviewer" ? "QA" : "team lead"} role, so a few questions about how you work with a team. Use real examples.</p>${TEAM_QUESTIONS.map((q, i) => area(`Team question ${i + 1}`, `team.${q.id}`, q.prompt)).join("")}` : ""}</div>
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label class="choice"><input type="checkbox" name="confirm" ${data.confirm ? "checked" : ""}><span>I am 18 or older, the information and screenshots I’ve given are genuine, and I agree that Red Triangle Solutions can store this application to assess me for this role.</span></label>`;
  return "";
}

function render() {
  if (closed) { root.innerHTML = `<section class="apply-card"><p>Applications are closed right now. Check back soon.</p></section>`; return; }
  const banner = LIVE ? "" : `<div class="banner"><span class="badge-icon">△</span><div><strong>Prototype form</strong><p>Applications are saved only in this browser until the RTS database is live. Screenshots are checked but not uploaded.</p></div></div>`;
  if (step === -1) {
    root.innerHTML = `${banner}<section class="apply-card apply-intro">
      <p>As an RTS Creator Page Operator (CPO) you handle fan conversations for the creators we serve, inside each creator’s approved voice and boundaries: real connection, accurate notes, and sales that fans are happy to make. Long-term, fixed 8-hour shifts. You’re paid on performance, and the best CPOs move into team lead and QA roles.</p>
      <p><strong>No experience needed.</strong> We hire for character and discipline, then train you. You’ll need: English B2 or higher, 50+ WPM typing at 95%+ accuracy, your own computer, and stable internet with a backup.</p>
      <p><strong>Before you start (about 25 minutes):</strong></p>
      <ol><li>Take the <a href="${TESTS.english}" target="_blank" rel="noreferrer">Cambridge English test</a> and screenshot your result.</li><li>Take the <a href="${TESTS.typing}" target="_blank" rel="noreferrer">typing test</a> and screenshot your WPM.</li><li>Run a <a href="${TESTS.internet}" target="_blank" rel="noreferrer">speed test</a> and screenshot it.</li></ol>
      <p class="hint">We check every screenshot against what you type. You must be 18 or older. Your progress is saved in this browser.</p>
      <div><button class="primary" type="button" data-go="start">Start application</button></div></section>`;
    return;
  }
  if (step === STEPS.length) {
    // Only our bot's own link; the server builds it, but never trust a URL blindly.
    const bot = /^https:\/\/t\.me\/\w+\?start=\w+$/.test(data.telegramLink || "") ? data.telegramLink : "";
    root.innerHTML = `<section class="apply-card"><h2>Application received</h2><p>Your reference is <strong class="red-text">${e(data.ref)}</strong>. Keep it in case you message us.</p>${data.linked
      ? `<p>You’re all set: we’ve sent a confirmation to your Telegram chat with the RTS bot, and every next step (interview booking, test, result) comes there.</p>`
      : bot
      ? `<p><strong>One last step:</strong> tap below and press <strong>Start</strong> in Telegram. You’ll get every update there (interview booking, test, result) and nothing else.</p><div><a class="primary button-link" href="${e(bot)}" target="_blank" rel="noreferrer">Get updates on Telegram</a></div><p class="hint">Skipped it? We can still reach you at @${e(String(data.telegram).replace(/^@/, ""))}, but replies are slower.</p>`
      : `<p>If you’re a fit, we’ll message you on Telegram at <strong>@${e(String(data.telegram).replace(/^@/, ""))}</strong> to arrange a short interview and a paid trial shift.</p>`}</section>`;
    return;
  }
  root.innerHTML = `<div class="apply-step"><span>Step ${step + 1} of ${STEPS.length}</span><span>${STEPS[step]}</span></div>
    <div class="progress apply-progress"><span style="width:${((step + 1) / STEPS.length) * 100}%"></span></div>
    <form class="apply-card" id="apply-form" novalidate>${stepBody()}
      ${error ? `<p class="apply-error" role="alert">${e(error)}</p>` : ""}
      <div class="apply-nav"><button class="secondary" type="button" data-go="back" ${sending ? "disabled" : ""}>Back</button>${step < STEPS.length - 1 ? `<button class="primary" type="submit">Continue</button>` : `<button class="primary" type="submit" ${sending ? "disabled" : ""}>${sending ? "Submitting…" : "Submit application"}</button>`}</div>
    </form>`;
}

function validate(i) {
  if (i === 0) {
    if (!len(data.name)) return "Enter your full name.";
    if (!/^@?[A-Za-z0-9_]{4,32}$/.test(String(data.telegram).trim())) return "Enter your Telegram username (letters, numbers and _ only).";
    if (data.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) return "That email address doesn’t look right.";
    if (!len(data.country)) return "Enter your country.";
    if (!Number(data.age)) return "Enter your age.";
    if (!data.gender) return "Select your gender.";
    if (!data.management) return "Tell us whether you’ve led a team.";
    if (!data.source) return "Tell us where you found this job.";
  }
  if (i === 1) {
    if (!data.shifts.length) return "Pick at least one shift you can work.";
    if (!Number(data.hoursPerWeek)) return "Enter how many hours a week you can work.";
    if (!Number(data.expectedPay)) return "Enter the monthly pay you expect.";
    if (!data.deviceType) return "Tell us what you’ll work on.";
    if (!["Mac", "Phone"].includes(data.deviceType) && !Number(data.ramGb)) return "Enter your computer’s RAM in GB.";
    if (!data.longTerm) return "Tell us whether you can commit to a fixed shift long-term.";
  }
  if (i === 2) {
    if (!data.english) return "Select your English test result.";
    if (!files.english?.length) return "Add a screenshot of your English test result.";
    if (!Number(data.wpm)) return "Enter your typing speed (WPM).";
    if (!Number(data.accuracy)) return "Enter your typing accuracy (%).";
    if (!Number(data.mbps)) return "Enter your internet download speed.";
    if (!data.backupInternet) return "Tell us whether you have backup internet.";
  }
  if (i === 3 && !data.experience) return "Select your chatting experience.";
  if (i === 3 && !data.background) return "Select the other work you’ve done.";
  if (i === 4) {
    const short = SCENARIOS.find((q) => len(data.scenarios[q.id]) < 40);
    if (short) return `Write a fuller answer for “${short.title}”.`;
    if (len(data.notes) < 30) return "Write the fan notes for Mike.";
  }
  if (i === 5 && JUDGEMENT.some((q) => !data.judgement[q.id])) return "Answer every question.";
  if (i === 6) {
    if (len(data.motivation) < 20) return "Answer the motivation question.";
    if (isTeam() && TEAM_QUESTIONS.some((q) => len(data.team[q.id]) < 20)) return "Answer every team question.";
    if (!data.confirm) return "Confirm the statement to submit.";
  }
  return "";
}

function capture(form) {
  for (const el of form.elements) {
    if (!el.name || el.type === "submit" || el.type === "button") continue;
    // A re-render empties file inputs, so only a new pick replaces the files.
    if (el.type === "file") { if (el.files.length) files[el.name.slice(5)] = [...el.files]; continue; }
    if (el.name === "shift") continue;
    if (el.name.startsWith("j:")) { if (el.checked) data.judgement[el.name.slice(2)] = el.value; continue; }
    if (el.type === "checkbox") { data[el.name] = el.checked; continue; }
    const [group, key] = el.name.split(".");
    if (key) data[group] = { ...data[group], [key]: el.value };
    else data[el.name] = el.value;
  }
  if (form.querySelector('[name="shift"]')) data.shifts = [...form.querySelectorAll('[name="shift"]:checked')].map((x) => x.value);
  persist();
}

function move(to) {
  if (step === 4 && signals.since) { signals.scenarioMs += Date.now() - signals.since; signals.since = null; }
  step = to;
  if (step === 4) signals.since = Date.now();
  error = "";
  render();
  window.scrollTo(0, 0);
}

const readFile = (f) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
  reader.onerror = () => reject(new Error(`Couldn’t read ${f.name}. Choose it again.`));
  reader.readAsDataURL(f);
});

async function submitLive(payload) {
  const MAX = 5 * 1024 * 1024;
  const list = Object.entries(files).flatMap(([kind, picked]) => (picked || []).map((f) => ({ kind, f })));
  const big = list.find(({ f }) => f.size > MAX);
  if (big) throw new Error(`${big.f.name} is over 5 MB. Use a smaller screenshot.`);
  const uploads = await Promise.all(list.map(async ({ kind, f }) => ({ kind, name: f.name, mime: f.type, data: await readFile(f) })));
  if (!GS) {
    // text/plain keeps this a simple request (no CORS preflight, which Apps Script can't answer).
    const res = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "apply", payload: { ...payload, website: data.website, files: uploads } }) })
      .then((r) => r.json())
      .catch(() => { throw new Error("Couldn’t reach RTS. Check your connection and try again."); });
    if (!res || res.ok === false) throw new Error(String((res && res.error) || "Submission failed. Try again.").replace(/^Exception:\s*/, ""));
    return res;
  }
  return new Promise((resolve, reject) => {
    globalThis.google.script.run
      .withSuccessHandler(resolve)
      .withFailureHandler((err) => reject(new Error(String(err?.message || err).replace(/^Exception:\s*/, ""))))
      .submitApplication({ ...payload, website: data.website, files: uploads });
  });
}

async function submit() {
  const { website } = data;
  const ref = `OP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  if (website) { data.ref = ref; move(STEPS.length); return; } // honeypot: bots see success
  if (sending) return;
  const payload = {
      ...data,
      campaign: params.get("c") || params.get("utm_campaign") || "",
      tk: String(params.get("tk") || "").slice(0, 32),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
      proofs: Object.entries(files).filter(([, list]) => list?.length).map(([k]) => k),
      answers: { scenarios: data.scenarios, notes: data.notes, motivation: data.motivation, judgement: data.judgement, team: data.team },
      signals: { pasteCount: signals.pasteCount, pastedChars: signals.pastedChars, scenarioSeconds: Math.round(signals.scenarioMs / 1000), totalSeconds: Math.round((Date.now() - signals.started) / 1000) },
  };
  let app;
  try { app = normalizeApplication(payload); } catch (err) { error = err.message; render(); return; }
  if (LIVE) {
    sending = true; error = ""; render();
    try {
      const res = await submitLive(payload);
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* nothing to clear */ }
      data.ref = res.ref;
      data.telegramLink = res.telegramLink || "";
      data.linked = Boolean(res.linked);
      sending = false;
      move(STEPS.length);
    } catch (err) {
      sending = false; error = err.message || "Submission failed. Try again."; render();
    }
    return;
  }
  try {
    const inbox = JSON.parse(localStorage.getItem(INBOX_KEY) || "[]");
    inbox.push({ ...app, ref, createdAt: new Date().toISOString() });
    localStorage.setItem(INBOX_KEY, JSON.stringify(inbox));
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    error = "This browser blocked saving the application. Turn off private browsing and try again.";
    render();
    return;
  }
  data.ref = ref;
  move(STEPS.length);
}

if (ACTIVE) {
root.addEventListener("click", (ev) => {
  const go = ev.target.closest("[data-go]")?.dataset.go;
  if (!go) return;
  const form = document.getElementById("apply-form");
  if (form) capture(form);
  if (go === "start") move(0);
  if (go === "back") move(step - 1);
});
root.addEventListener("change", (ev) => {
  const form = ev.target.form;
  if (!form) return;
  capture(form);
  if (["role", "source", "experience", "deviceType"].includes(ev.target.name)) render();
});
root.addEventListener("paste", (ev) => {
  if (ev.target.dataset?.track !== "paste") return;
  signals.pasteCount += 1;
  signals.pastedChars += (ev.clipboardData?.getData("text") || "").length;
});
root.addEventListener("submit", (ev) => {
  ev.preventDefault();
  capture(ev.target);
  error = validate(step);
  if (error) { render(); root.querySelector("[role=alert]")?.scrollIntoView({ block: "center" }); return; }
  if (step < STEPS.length - 1) move(step + 1);
  else submit();
});
render();
}
