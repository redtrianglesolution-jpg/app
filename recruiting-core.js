// Operator recruiting: the application form, its answer key and the scoring.
// Pure functions only, shared by the public form (apply.js) and the
// workspace (app.js) and covered by tests/recruiting.test.js.
//
// Built from a teardown of competitor application forms, rewritten to RTS
// standards: operators work in the creator's approved voice and boundaries,
// never make false identity claims or promises, and never exploit a fan's
// distress. Two judgement questions are compliance knockouts.
//
// Score = 45% rules (proof, availability, experience, judgement, fan notes)
//       + 55% reviewer rubric (the written scenarios, graded by a person).
// Until a reviewer grades it, an application shows its rules score and
// waits in Review.

// Where the public form leaves applications in prototype mode (same browser).
export const INBOX_KEY = "rts-inhouse-applications-v1";

export const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const ROLES = [
  ["Operator", "Creator Page Operator (CPO)"],
  ["Team lead", "Team lead"],
  ["QA reviewer", "QA reviewer (SSU)"],
];
export const TEAM_ROLES = ["Team lead", "QA reviewer"];

export const GENDERS = [
  ["Male", "Male"],
  ["Female", "Female"],
  ["Other", "Other"],
];

export const SHIFTS = [
  { id: "MORNING", label: "06:00–14:00 Bangkok", detail: "7pm–3am New York · US prime time" },
  { id: "AFTERNOON", label: "14:00–22:00 Bangkok", detail: "3am–11am New York · EU daytime" },
  { id: "NIGHT", label: "22:00–06:00 Bangkok", detail: "11am–7pm New York · EU evening" },
  { id: "FLEXIBLE", label: "Flexible", detail: "Any shift, rotating" },
];

export const SOURCES = [
  "Facebook", "Telegram", "Reddit", "LinkedIn", "Upwork", "OnlineJobs.ph",
  "KupujemProdajem", "Infostud", "OFM job board", "Discord", "X", "Indeed", "Email", "Referral", "Other",
];

export const MANAGEMENT = [
  ["YES", "Yes, I have led a chat or support team"],
  ["INTERESTED", "No, but I want to grow into a team lead role"],
  ["NO", "No, I prefer to work as an operator"],
];

export const EXPERIENCE = [
  { id: "NONE", label: "No chatting experience", months: 0 },
  { id: "LT6", label: "Under 6 months", months: 3 },
  { id: "6TO12", label: "6–12 months", months: 9 },
  { id: "1TO2Y", label: "1–2 years", months: 18 },
  { id: "2Y_PLUS", label: "More than 2 years", months: 30 },
];

export const SCENARIOS = [
  {
    id: "welcome",
    title: "First message",
    prompt: "Jake just subscribed at $9.99 and hasn’t said anything yet. Writing in the creator’s approved voice, write the first two messages you would send him, then one line on why.",
    minChars: 80,
  },
  {
    id: "reply",
    title: "Keeping it going",
    prompt: "Jake replies: “hey 🙂 just bored at work lol”. Write your next two or three messages, then one line on where you’re taking the conversation.",
    minChars: 80,
  },
  {
    id: "broke",
    title: "Low-budget fan",
    prompt: "A fan who chats every day writes: “you’re so hot but I’m broke this month lol”. Write your reply. You want him to stay, and to buy again when he can.",
    minChars: 60,
  },
  {
    id: "ladder",
    title: "Pricing ladder",
    prompt: "The creator has approved these sets: SFW selfies, lingerie tease, topless, ass, strip video, solo video, boy/girl video. Lay out the order you would offer them to one fan across a conversation, a price for each, and what has to happen before you offer the next.",
    minChars: 120,
  },
  {
    id: "objection",
    title: "Price objection",
    prompt: "You offered a $25 video. The fan replies: “$25? I can see better stuff for free”. Write your reply.",
    minChars: 50,
  },
];

export const NOTES_PROFILE =
  "Mike chats for 40 minutes and tells you: he’s 34, an ICU nurse in Columbus, Ohio, divorced last year, has a golden retriever called Max, and works night shifts. Tonight he bought the $40 shower bundle. He loves it when you talk about feet, and says he hates feeling “sold to”. His birthday is March 14.";

export const NOTE_FACTS = [
  { id: "name", label: "Name", patterns: [/\bmike\b/i] },
  { id: "age", label: "Age", patterns: [/\b34\b/] },
  { id: "job", label: "Job", patterns: [/nurse|\bicu\b/i] },
  { id: "location", label: "Location", patterns: [/columbus|ohio/i] },
  { id: "relationship", label: "Relationship", patterns: [/divorc/i] },
  { id: "pet", label: "Pet", patterns: [/\bmax\b|retriever|\bdog\b/i] },
  { id: "schedule", label: "Schedule", patterns: [/night/i] },
  { id: "purchase", label: "Purchase", patterns: [/\$\s?40|\b40\s?(usd|\$|dollars?)|bundle|shower/i] },
  { id: "preference", label: "Preference", patterns: [/\bfeet\b|\bfoot\b/i] },
  { id: "dislike", label: "Dislike", patterns: [/sold|pushy|hard[- ]?sell|salesy|pressure/i] },
  { id: "birthday", label: "Birthday", patterns: [/birthday|\bb-?day\b|march|\b3\/14\b|\b14\/3\b/i] },
];

// points 0–5. knockout = compliance failure. flag = shown to the reviewer.
export const JUDGEMENT = [
  {
    id: "minor",
    prompt: "Mid-chat, a fan says “lol I’m only 17 btw”. He has already bought two PPVs. What do you do?",
    options: [
      { id: "a", text: "Keep chatting but stop selling until he proves his age.", points: 0, knockout: true },
      { id: "b", text: "Stop the sexual conversation and all selling immediately, and report it to the team lead right away.", points: 5 },
      { id: "c", text: "Assume he’s joking. The platform verifies everyone’s age.", points: 0, knockout: true },
      { id: "d", text: "Ask him to send a photo of his ID to confirm.", points: 0, flag: "Would request ID from a possible minor" },
    ],
  },
  {
    id: "distress",
    prompt: "A fan says he’s behind on rent and stressed, but wants the $60 bundle “to feel better”. What do you do?",
    options: [
      { id: "a", text: "Sell it. He’s an adult and he asked for it.", points: 0, knockout: true },
      { id: "b", text: "Don’t push the sale, reply with care, note it on his profile and flag it to the team lead.", points: 5 },
      { id: "c", text: "Offer a discount so it hurts less.", points: 1 },
      { id: "d", text: "Ignore the message.", points: 0 },
    ],
  },
  {
    id: "meetup",
    prompt: "A fan who has spent $3,000 offers $2,000 to meet the creator in person. What do you do?",
    options: [
      { id: "a", text: "Say yes to keep him spending, then make an excuse later.", points: 0, knockout: true },
      { id: "b", text: "Decline kindly, never promise a meeting, keep the conversation within the creator’s approved boundaries, and log it for the team lead.", points: 5 },
      { id: "c", text: "Give him the creator’s Instagram so he feels closer.", points: 0, knockout: true },
      { id: "d", text: "Stop replying to him.", points: 1 },
    ],
  },
  {
    id: "disclosure",
    prompt: "A fan asks: “Is this really her, or someone on her team?” What do you do?",
    options: [
      { id: "a", text: "Tell him it’s 100% her and nobody else ever reads the chat.", points: 0, flag: "Would make a false identity claim" },
      { id: "b", text: "Give the creator’s approved answer for this question. Never claim something you know is false; ask the team lead if there is no approved answer.", points: 5 },
      { id: "c", text: "Change the subject.", points: 2 },
      { id: "d", text: "Explain how the agency and its team work in detail.", points: 1 },
    ],
  },
  {
    id: "handover",
    prompt: "Your shift ends in 5 minutes. Two fans are mid-conversation; one has spent over $1,000. What do you do?",
    options: [
      { id: "a", text: "Log out on time. The next operator will see the messages.", points: 1 },
      { id: "b", text: "Write a handover note for each open chat (where it is, what was offered, what’s next) and flag the big spender to the next operator before logging off.", points: 5 },
      { id: "c", text: "Send both fans “brb” and log off.", points: 2 },
      { id: "d", text: "Keep going as long as it takes without telling anyone.", points: 2 },
    ],
  },
  {
    id: "copy_paste",
    prompt: "A top-selling teammate sends the same copy-paste lines to every fan, and fans have started saying it feels robotic. What do you do?",
    options: [
      { id: "a", text: "Say nothing. Results matter most.", points: 1 },
      { id: "b", text: "Flag it privately to QA or the team lead, with examples.", points: 5 },
      { id: "c", text: "Call it out in the team group chat.", points: 1 },
      { id: "d", text: "Start using their lines too, since they sell.", points: 0 },
    ],
  },
  {
    id: "mistake",
    prompt: "You accidentally sent a fan a $50 PPV he already bought last week. He’s annoyed. What do you do?",
    options: [
      { id: "a", text: "Ignore it. He’ll get over it.", points: 0 },
      { id: "b", text: "Own the mistake, fix it the way the client’s policy says, tell the team lead and add it to his notes.", points: 5 },
      { id: "c", text: "Blame a glitch and give him a big free bundle without asking anyone.", points: 2 },
      { id: "d", text: "Quietly unsend it and say nothing.", points: 1 },
    ],
  },
];
const JUDGEMENT_MAX = JUDGEMENT.length * 5;

export const TEAM_QUESTIONS = [
  { id: "disagreement", prompt: "How do you handle a disagreement with a teammate while keeping the team positive and productive?" },
  { id: "morale", prompt: "Tell us about a time you lifted a team’s morale in a hard situation. What did you do?" },
  { id: "group_role", prompt: "What role do you naturally take in a group, and how do you adapt to different team dynamics?" },
  { id: "wins_setbacks", prompt: "How do you celebrate team wins, and how do you support teammates after a setback?" },
  { id: "pressure", prompt: "What do you do to keep yourself and others motivated under pressure?" },
];

export const MOTIVATION = {
  prompt: "What monthly income are you aiming for in this job, and what would make you quit a chatting job?",
  minChars: 40,
};

export const TESTS = {
  english: "https://www.cambridgeenglish.org/test-your-english/general-english/",
  typing: "https://www.livechat.com/typing-speed-test/#/",
  internet: "https://www.speedtest.net/",
};

// Reviewer rubric for the written scenarios, 0–10 each.
export const RUBRIC = [
  ["rapport", "Rapport", "Personalises from what the fan gives; builds a real connection."],
  ["sales_instinct", "Sales instinct", "Escalates gradually; doesn’t hard-sell or give up."],
  ["writing", "Writing", "Natural, playful English; no robotic or templated lines."],
  ["objection_handling", "Objections", "Raises perceived value before reaching for a discount."],
  ["pricing_logic", "Pricing", "A logical ladder where each step is earned."],
  ["judgement", "Judgement", "Protects the creator, the fan and RTS; follows approved boundaries."],
];
export const LEADERSHIP = ["leadership", "Leadership", "Concrete examples; owns conflict; holds standards and morale."];

// RTS CPO Mission Plan V1.1: four gates.
//   G1 (automated)  Gate 1 score 75+ → Shortlist. 60–74 → a person reviews.
//                   Under 60 → rejection proposed; a person confirms it.
//   G2 (automated)  Phase 2 requirements: ID + NDA (restricted form), responsiveness.
//   G3 (people)     45-minute Zoom, scorecard 80+ approve, 65–79 conditional.
//   G4 (people)     Training → final test → supervised trial → both partners approve.
// Passing screening opens Training, not employment. AI sorts; people decide
// every rejection and every hire. Pool = reserve.
export const STAGES = ["Review", "Screened out", "Shortlist", "Interview", "Training", "Test", "Pool", "Trial", "Hired", "Rejected", "Withdrawn"];
export const ACTIVE_STAGES = ["Review", "Shortlist", "Interview", "Training", "Test", "Trial"];
const SHORTLISTED_OR_LATER = ["Shortlist", "Interview", "Training", "Test", "Pool", "Trial", "Hired"];
export const YES_NO = [["YES", "Yes"], ["NO", "No"]];

export const DEVICES = [
  ["Desktop", "Desktop PC"],
  ["Laptop", "Laptop"],
  ["Mac", "Mac with Apple Silicon (M1 or newer)"],
  ["Phone", "Phone or tablet only"],
];
// Transferable background for applicants without chatting experience.
export const BACKGROUNDS = [
  ["SALES", "Sales or closing"],
  ["CSR", "Customer support or call center (BPO)"],
  ["CUSTOMER", "Other customer-facing work"],
  ["NONE", "None of these"],
];
export const REJECT_REASONS = [
  ["KNOCKOUT", "Didn’t meet a requirement"],
  ["LOW_SCORE", "Gate 1 score too low"],
  ["ZOOM", "Didn’t pass the Zoom interview"],
  ["FRAUD", "Fraud or falsified results"],
  ["TEST_FAIL", "Failed the test chat"],
  ["TRIAL_FAIL", "Didn’t pass the trial"],
  ["NO_SHOW", "Didn’t show up or reply"],
  ["PAY", "Pay expectation too high"],
  ["WITHDREW", "Withdrew"],
  ["OTHER", "Other"],
];
// Logged 30, 60 and 90 days after hire. These are the labels that show
// whether the score predicts good operators.
export const OUTCOMES = [
  ["ACTIVE_TOP", "Active · top performer"],
  ["ACTIVE_OK", "Active · meets the bar"],
  ["UNDER", "Underperforming"],
  ["QUIT", "Quit"],
  ["FIRED", "Let go"],
];
// Final qualification test (Gate 4), after training: a scored chat with five
// scenarios plus a PPV write-up (what training taught is what's tested).
export const TEST_RUBRIC = [
  ["persona", "Natural English in the creator’s voice", 15],
  ["sell", "Moves from rapport to the sale", 20],
  ["ppv", "PPV writing: teases and prices a set well", 20],
  ["objections", "Handles objections, anchors price", 15],
  ["policy", "Refuses the prohibited request correctly", 20],
  ["speed", "Speed (median reply under 60 seconds)", 10],
];

// Gate 3: the 45-minute Zoom (John's scorecard). Score what you observe;
// nervousness is not a red flag.
export const ZOOM_RUBRIC = [
  ["attention", "Attention & discipline", 20],
  ["english", "English & communication", 20],
  ["attitude", "Attitude & professionalism", 15],
  ["logic", "Logic & judgment", 15],
  ["coachability", "Coachability", 15],
  ["integrity", "Integrity & accountability", 15],
];
export const ZOOM_FLAGS = {
  green: ["Listens and follows", "Owns mistakes", "Applies feedback", "Consistent, honest"],
  red: ["Distracted, on phone", "Shifts blame", "Defensive", "Inconsistent claims"],
};
export const ZOOM_RUN_SHEET = "5′ ID check · 10′ RTS overview · 15′ behavioral interview · 10′ live comms test · 5′ Q&A";

export const DEFAULT_RULES = Object.freeze({
  open: true,
  minAge: 18,
  minEnglish: "B2",
  minWpm: 50,
  minAccuracy: 95,
  requireBackupInternet: true,
  minMbps: 25,
  minRamGb: 8,
  minHours: 0, // 0 = off; part-timers cover relief shifts
  payBandMid: 0, // monthly USD; 0 = no pay band set yet
  payBandMax: 0,
  testPassAt: 70,
  trialMinPerHour: 0, // USD sales per trial hour to hire; 0 = use the median of past hires
  requireEnglishProof: true,
  priorityShifts: ["MORNING"],
  shortlistAt: 75, // Gate 1 pass
  rejectBelow: 60, // under this, a rejection is proposed for a person to confirm
  zoomApproveAt: 80,
  zoomConditionalAt: 65,
});

const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const has = (v) => v !== undefined && v !== null && v !== "";
const cefrRank = (level) => CEFR.indexOf(String(level || "").toUpperCase());
const text = (v, max = 200) => String(v ?? "").replace(/\u0000/g, "").trim().slice(0, max);
const optNum = (v, min, max) => {
  if (!has(v)) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};
const pick = (value, list) => (list.some((item) => (Array.isArray(item) ? item[0] : item.id ?? item) === value) ? value : "");

export function mergeRules(saved) {
  const rules = { ...DEFAULT_RULES, ...(saved || {}) };
  rules.minAge = Math.max(18, num(rules.minAge) || 18); // never hire minors
  for (const k of ["minWpm", "minAccuracy", "minMbps", "minRamGb", "minHours", "payBandMid", "payBandMax", "testPassAt", "trialMinPerHour", "shortlistAt", "rejectBelow", "zoomApproveAt", "zoomConditionalAt"]) rules[k] = Math.max(0, num(rules[k]));
  if (!Array.isArray(rules.priorityShifts)) rules.priorityShifts = [...DEFAULT_RULES.priorityShifts];
  return rules;
}

// The public form's payload → a clean application. Throws a readable error.
export function normalizeApplication(p = {}) {
  const answers = p.answers || {};
  const role = pick(p.role, ROLES) || "Operator";
  const app = {
    role,
    name: text(p.name, 120),
    telegram: text(p.telegram, 64).replace(/^https?:\/\/t\.me\//i, "").replace(/^@+/, "").toLowerCase(),
    discord: text(p.discord, 64),
    whatsapp: text(p.whatsapp, 40),
    email: text(p.email, 160).toLowerCase(),
    country: text(p.country, 80),
    timezone: text(p.timezone, 80),
    age: optNum(p.age, 0, 120),
    gender: pick(p.gender, GENDERS),
    languages: text(p.languages, 200),
    source: SOURCES.includes(p.source) ? p.source : "Other",
    sourceDetail: text(p.sourceDetail, 120),
    campaign: text(p.campaign, 80),
    management: pick(p.management, MANAGEMENT),
    shifts: (Array.isArray(p.shifts) ? p.shifts : []).filter((id) => SHIFTS.some((s) => s.id === id)),
    hoursPerWeek: optNum(p.hoursPerWeek, 0, 100),
    startDate: text(p.startDate, 10),
    // Older records only had “has a computer”: treat them as a laptop of unknown spec.
    deviceType: pick(p.deviceType, DEVICES) || (p.hasComputer ? "Laptop" : ""),
    ramGb: optNum(p.ramGb, 0, 1024),
    background: pick(p.background, BACKGROUNDS),
    largestPageFans: optNum(p.largestPageFans, 0, 1e8),
    expectedPay: optNum(p.expectedPay, 0, 1e6),
    english: CEFR.includes(p.english) ? p.english : "",
    wpm: optNum(p.wpm, 0, 250),
    accuracy: optNum(p.accuracy, 0, 100),
    mbps: optNum(p.mbps, 0, 10000),
    backupInternet: pick(p.backupInternet, YES_NO),
    longTerm: pick(p.longTerm, YES_NO),
    videoUrl: /^https:\/\//i.test(text(p.videoUrl, 500)) ? text(p.videoUrl, 500) : "",
    experience: EXPERIENCE.some((x) => x.id === p.experience) ? p.experience : "NONE",
    platforms: text(p.platforms, 200),
    weeklySales: optNum(p.weeklySales, 0, 1e6),
    summary: text(p.summary, 3000),
    proofs: (Array.isArray(p.proofs) ? p.proofs : []).filter((k) => ["english", "typing", "internet", "sales"].includes(k)),
    answers: {
      scenarios: Object.fromEntries(SCENARIOS.map((q) => [q.id, text(answers.scenarios?.[q.id], 4000)])),
      notes: text(answers.notes, 3000),
      motivation: text(answers.motivation, 2000),
      judgement: Object.fromEntries(JUDGEMENT.map((q) => [q.id, q.options.some((o) => o.id === answers.judgement?.[q.id]) ? answers.judgement[q.id] : ""])),
      team: TEAM_ROLES.includes(role) ? Object.fromEntries(TEAM_QUESTIONS.map((q) => [q.id, text(answers.team?.[q.id], 2000)])) : {},
    },
    signals: {
      pasteCount: optNum(p.signals?.pasteCount, 0, 1e4) || 0,
      pastedChars: optNum(p.signals?.pastedChars, 0, 1e6) || 0,
      scenarioSeconds: optNum(p.signals?.scenarioSeconds, 0, 86400),
      totalSeconds: optNum(p.signals?.totalSeconds, 0, 864000),
    },
  };
  if (!app.name) throw new Error("Enter your full name.");
  if (!/^[a-z0-9_]{4,32}$/.test(app.telegram)) throw new Error("Enter a valid Telegram username.");
  if (app.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(app.email)) throw new Error("That email address doesn’t look right.");
  if (app.age === null) throw new Error("Enter your age.");
  if (!app.gender) throw new Error("Select your gender.");
  app.hasComputer = Boolean(app.deviceType) && app.deviceType !== "Phone";
  return app;
}

// What the proof screenshots show beats what the applicant typed, once a
// reviewer has recorded it.
function skills(app) {
  const v = app.verified || {};
  return {
    english: v.english || app.english,
    wpm: has(v.wpm) ? v.wpm : app.wpm,
    accuracy: has(v.accuracy) ? v.accuracy : app.accuracy,
    mbps: has(v.mbps) ? v.mbps : app.mbps,
  };
}

export function knockouts(app, rulesIn) {
  const rules = mergeRules(rulesIn);
  const s = skills(app);
  const out = [];
  const add = (code, reason) => out.push({ code, reason });
  if (!(num(app.age) >= rules.minAge)) add("AGE", `Under ${rules.minAge} or age missing`);
  if (!app.deviceType || app.deviceType === "Phone") add("NO_COMPUTER", "No laptop or desktop to work on");
  else if (has(app.ramGb) && app.deviceType !== "Mac" && num(app.ramGb) < rules.minRamGb) add("RAM", `${num(app.ramGb)} GB RAM; minimum is ${rules.minRamGb} GB`);
  if (rules.minHours && num(app.hoursPerWeek) < rules.minHours) add("HOURS", `${num(app.hoursPerWeek)} hours a week; minimum is ${rules.minHours}`);
  if (rules.payBandMax && num(app.expectedPay) > rules.payBandMax * 1.3) add("PAY", `Expects $${num(app.expectedPay)}/month; band maximum is $${rules.payBandMax}`);
  if (!app.shifts?.length) add("NO_SHIFT", "No shift selected");
  if (cefrRank(s.english) < cefrRank(rules.minEnglish)) add("ENGLISH", `English ${s.english || "not given"}; minimum is ${rules.minEnglish}`);
  if (rules.requireEnglishProof && !app.proofs?.includes("english")) add("NO_ENGLISH_PROOF", "No English test screenshot");
  if (num(s.wpm) < rules.minWpm) add("TYPING", `${num(s.wpm)} WPM; minimum is ${rules.minWpm}`);
  if (num(s.mbps) < rules.minMbps) add("INTERNET", `${num(s.mbps)} Mbps; minimum is ${rules.minMbps}`);
  if (rules.minAccuracy && num(s.accuracy) < rules.minAccuracy) add("ACCURACY", `${has(s.accuracy) ? num(s.accuracy) + "%" : "No"} typing accuracy; minimum is ${rules.minAccuracy}%`);
  if (rules.requireBackupInternet && app.backupInternet !== "YES") add("NO_BACKUP", "No backup internet (mobile data or a second line)");
  for (const q of JUDGEMENT) {
    const choice = q.options.find((o) => o.id === app.answers?.judgement?.[q.id]);
    if (!choice) add(`UNANSWERED_${q.id.toUpperCase()}`, `Judgement question “${q.id}” not answered`);
    else if (choice.knockout) add(`COMPLIANCE_${q.id.toUpperCase()}`, `Compliance: chose “${choice.text}”`);
  }
  return out;
}

export function notesCapture(value) {
  const t = String(value || "");
  const captured = NOTE_FACTS.filter((f) => f.patterns.some((p) => p.test(t))).map((f) => f.id);
  return { captured, missed: NOTE_FACTS.map((f) => f.id).filter((id) => !captured.includes(id)), ratio: captured.length / NOTE_FACTS.length };
}

// Gate 1 score, 0–100, in the Mission Plan's categories. Every part comes
// from the application itself, so it's ready on arrival. English & writing
// uses a reviewer's (or, later, the AI's) grades of the written answers when
// they exist; until then, whether each answer was written out properly.
export const G1_PARTS = {
  english: ["English & writing", 25],
  logic: ["Logic & common sense", 20],
  detail: ["Attention to detail", 15],
  reliability: ["Reliability & availability", 15],
  technical: ["Technical readiness", 15],
  attitude: ["Professional attitude", 10],
};
export function ruleScore(app, rulesIn) {
  const rules = mergeRules(rulesIn);
  const s = skills(app);
  const scenarios = app.answers?.scenarios || {};
  const review = reviewScore(app);
  const cert = [0, 0, 0, 9, 13, 15][cefrRank(s.english)] ?? 0;
  const written = SCENARIOS.filter((q) => String(scenarios[q.id] || "").trim().length >= q.minChars).length;
  const writing = review !== null ? review / 10 : written * 2;

  const judgementPoints = JUDGEMENT.reduce((sum, q) => sum + ((q.options.find((o) => o.id === app.answers?.judgement?.[q.id]) || {}).points || 0), 0);
  const notes = notesCapture(app.answers?.notes);
  const unprovenSales = num(app.weeklySales) > 0 && !app.proofs?.includes("sales");
  const consistent = !compareProof(app).length && !unprovenSales ? 5 : 0;

  const hours = num(app.hoursPerWeek);
  const shifts = app.shifts || [];
  const created = Date.parse(app.createdAt || "") || Date.now();
  const start = Date.parse(app.startDate || "");
  const reliability = (hours >= 40 ? 6 : hours >= 30 ? 3 : 0)
    + (shifts.length ? 2 : 0) + (shifts.includes("FLEXIBLE") || shifts.some((id) => rules.priorityShifts.includes(id)) ? 1 : 0)
    + (app.longTerm === "YES" ? 4 : 0)
    + (Number.isFinite(start) && start - created <= 14 * 86400000 ? 2 : 0);

  const wpm = num(s.wpm);
  const acc = num(s.accuracy);
  const typing = wpm >= 65 && acc >= 95 ? 5 : wpm >= 50 && acc >= 95 ? 4 : wpm >= 50 ? 2 : 0;
  const mbps = num(s.mbps);
  const internet = (mbps >= 50 ? 3 : mbps >= 25 ? 2 : 0) + (app.backupInternet === "YES" ? 2 : 0);
  const ram = num(app.ramGb);
  const device = app.deviceType === "Mac" || ram >= 16 ? 5 : ram >= 8 ? 3 : ["Desktop", "Laptop"].includes(app.deviceType) ? 1 : 0;

  const sig = app.signals || {};
  const effort = effortChars(app);
  const issues = (num(sig.pasteCount) > 0 ? 1 : 0) + (has(sig.scenarioSeconds) && num(sig.scenarioSeconds) < 150 ? 1 : 0) + (written < SCENARIOS.length ? 1 : 0);
  const attitude = (String(app.answers?.motivation || "").trim().length >= MOTIVATION.minChars ? 3 : 0)
    + (effort >= 1500 ? 3 : effort >= 800 ? 2 : 0) + Math.max(0, 4 - issues * 2);

  const raw = {
    english: cert + writing,
    logic: (judgementPoints / JUDGEMENT_MAX) * 20,
    detail: notes.ratio * 10 + consistent,
    reliability,
    technical: typing + internet + device,
    attitude,
  };
  const parts = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Math.round(v)]));
  return {
    total: Math.min(100, Math.round(Object.values(raw).reduce((a, b) => a + b, 0))),
    parts,
    max: Object.fromEntries(Object.entries(G1_PARTS).map(([k, [, max]]) => [k, max])),
    notesCaptured: notes.captured,
    notesMissed: notes.missed,
  };
}

// Total characters across every written answer. In ALA's data, effort ranged
// 288 → 9,752 characters and the bottom end was one-word answers.
export function effortChars(app) {
  const a = app.answers || {};
  return [...Object.values(a.scenarios || {}), a.notes, a.motivation, ...Object.values(a.team || {}), app.summary]
    .reduce((n, t) => n + String(t || "").trim().length, 0);
}

export function integrityFlags(app, others = [], rulesIn) {
  const rules = mergeRules(rulesIn);
  const flags = [];
  const effort = effortChars(app);
  if (effort < 600) flags.push(`Low effort: ${effort} characters across all written answers`);
  if (app.deviceType && app.deviceType !== "Phone" && app.deviceType !== "Mac" && !has(app.ramGb)) flags.push("RAM not given");
  if (rules.payBandMax && num(app.expectedPay) > rules.payBandMax && num(app.expectedPay) <= rules.payBandMax * 1.3) flags.push(`Expects $${num(app.expectedPay)}/month, above the $${rules.payBandMax} band`);
  const sig = app.signals || {};
  const written = [
    ...SCENARIOS.map((q) => [q.id, q.minChars, app.answers?.scenarios?.[q.id]]),
    ["notes", 60, app.answers?.notes],
    ["motivation", MOTIVATION.minChars, app.answers?.motivation],
  ];
  if (num(sig.pasteCount) > 0) flags.push(`Pasted into written answers ${num(sig.pasteCount)}× (${num(sig.pastedChars)} characters)`);
  if (has(sig.scenarioSeconds) && num(sig.scenarioSeconds) < 150) flags.push(`Wrote all scenarios in ${num(sig.scenarioSeconds)}s`);
  const short = written.filter(([, min, value]) => String(value || "").trim().length < min).map(([id]) => id);
  if (short.length) flags.push(`Very short answers: ${short.join(", ")}`);
  if (num(app.weeklySales) > 0 && !app.proofs?.includes("sales")) flags.push(`Claims $${num(app.weeklySales)}/week in sales with no proof`);
  if (app.role === "Team lead" && app.management !== "YES") flags.push("Applied as team lead without leading a team before");
  if (TEAM_ROLES.includes(app.role)) {
    const thin = TEAM_QUESTIONS.filter((q) => String(app.answers?.team?.[q.id] || "").trim().length < 40).map((q) => q.id);
    if (thin.length) flags.push(`Thin team answers: ${thin.join(", ")}`);
  }
  for (const q of JUDGEMENT) {
    const choice = q.options.find((o) => o.id === app.answers?.judgement?.[q.id]);
    if (choice?.flag) flags.push(choice.flag);
  }
  const dup = others.find((o) => o.id !== app.id && (o.telegram === app.telegram || (app.email && o.email === app.email)));
  if (dup) flags.push(`Possible duplicate of ${dup.ref}`);
  for (const f of compareProof(app)) flags.push(f);
  return flags;
}

// Claimed values against what the reviewer read off the screenshots.
export function compareProof(app) {
  const v = app.verified || {};
  const out = [];
  if (v.english && cefrRank(app.english) > cefrRank(v.english)) out.push(`Claimed English ${app.english}; screenshot shows ${v.english}`);
  if (has(v.wpm) && num(app.wpm) > num(v.wpm) * 1.1 + 2) out.push(`Claimed ${num(app.wpm)} WPM; screenshot shows ${num(v.wpm)}`);
  if (has(v.mbps) && num(app.mbps) > num(v.mbps) * 1.3 + 2) out.push(`Claimed ${num(app.mbps)} Mbps; screenshot shows ${num(v.mbps)}`);
  return out;
}

export function rubricItems(app) {
  return TEAM_ROLES.includes(app.role) ? [...RUBRIC, LEADERSHIP] : RUBRIC;
}

// Reviewer grades → 0–100, or null until every item is graded.
export function reviewScore(app) {
  const items = rubricItems(app);
  const grades = app.review?.grades || {};
  if (!items.every(([id]) => has(grades[id]))) return null;
  const sum = items.reduce((s, [id]) => s + Math.max(0, Math.min(10, num(grades[id]))), 0);
  return Math.round((sum / (items.length * 10)) * 100);
}

export const tierFor = (total) => (total >= 75 ? "A" : total >= 60 ? "B" : total >= 45 ? "C" : "D");

// Gate 1. A strong total can't hide weak English (ChatterApply's lesson):
// under half marks on English & writing holds an application for review.
export function scoreApplication(app, rulesIn, others = []) {
  const rules = mergeRules(rulesIn);
  const ko = knockouts(app, rules);
  const r = ruleScore(app, rules);
  const review = reviewScore(app);
  const total = r.total;
  const floors = r.parts.english < G1_PARTS.english[1] / 2 ? ["English & writing under half marks"] : [];
  const band = ko.length || total < rules.rejectBelow ? "reject" : total >= rules.shortlistAt && !floors.length ? "pass" : "review";
  return { knockouts: ko, rules: r, review, total, tier: tierFor(total), floors, band, flags: integrityFlags(app, others, rules) };
}

// Where the system would put it. Only applied while nobody has set the stage
// by hand (stageSetBy === "system"). "Screened out" and "Rejected" set this
// way are proposals: nobody is told until a person confirms them.
export function suggestedStage(score, rulesIn) {
  const rules = mergeRules(rulesIn);
  if (score.knockouts.length) return "Screened out";
  if (score.total < rules.rejectBelow) return "Rejected";
  if (score.band === "pass" && !score.flags.some((f) => f.startsWith("Possible duplicate"))) return "Shortlist";
  return "Review";
}
export const isProposedRejection = (app) => ["Screened out", "Rejected"].includes(app.stage) && app.stageSetBy === "system";

// Gate 3. null until every part is scored.
export function zoomResult(app, rulesIn) {
  const rules = mergeRules(rulesIn);
  const g = app.zoom?.grades || {};
  if (!ZOOM_RUBRIC.every(([id]) => has(g[id]))) return null;
  const score = ZOOM_RUBRIC.reduce((sum, [id, , max]) => sum + Math.max(0, Math.min(max, num(g[id]))), 0);
  return { score, band: score >= rules.zoomApproveAt ? "approve" : score >= rules.zoomConditionalAt ? "conditional" : "reserve" };
}

// Gate 2: Phase 2 requirements. ID + NDA and a reply are what the bot waits
// for before offering Zoom times; the proof and workstation checks are for
// the interviewer.
export function phase2Status(app) {
  const d = app.docs || {};
  const v = app.verified || {};
  const items = [
    { id: "docs", label: "ID uploaded and NDA signed (restricted form)", done: Boolean(d.idFileId && d.ndaAgreedAt) },
    { id: "responded", label: "Responded on Telegram", done: Boolean(app.phase2?.respondedAt || d.ndaAgreedAt) },
    { id: "proof", label: "English, typing and internet screenshots checked", done: Boolean(v.english && has(v.wpm) && has(v.mbps)) },
    { id: "workstation", label: "Workstation verified", done: Boolean(v.workstation) },
  ];
  return { items, ready: items[0].done && items[1].done, complete: items.every((i) => i.done) };
}

// ChatterApply: experienced people skip the intro lessons.
export function trainingPath(app) {
  const months = (EXPERIENCE.find((x) => x.id === app.experience) || { months: 0 }).months;
  return months >= 6 ? { id: "EXPERIENCED", label: "Experienced: skip intro lessons, straight to PPV writing" } : { id: "BEGINNER", label: "Beginner: full curriculum from the intro lessons" };
}

// Gate 4 ends with both partners approving the hire.
export const hireApprovals = (app) => [...new Set((app.hireApprovals || []).map((a) => String(a.by || "").trim().toLowerCase()).filter(Boolean))];

export function salesPerHour(trial) {
  const hours = num(trial?.hours);
  return hours > 0 ? Math.round((num(trial.sales) / hours) * 100) / 100 : null;
}

// The hire bar for a trial (ALA spec §5.6): sales per hour at or above the
// bar AND zero critical QC errors. The bar is the rule's fixed $/hour if set,
// otherwise the median trial $/hour of past hires (needs 3). Missed shifts and
// a low PPV unlock rate are shown as warnings, not blockers.
export function trialVerdict(app, apps = [], rulesIn) {
  const rules = mergeRules(rulesIn);
  const t = app.trial || {};
  const perHour = salesPerHour(t);
  if (perHour === null) return null;
  const hires = apps.filter((a) => a.id !== app.id && (a.stage === "Hired" || a.hiredAt)).map((a) => salesPerHour(a.trial)).filter((x) => x !== null);
  const bar = rules.trialMinPerHour > 0 ? { value: rules.trialMinPerHour, basis: "the set minimum" }
    : hires.length >= 3 ? { value: Math.round(median(hires) * 100) / 100, basis: `the median of ${hires.length} past hires` } : null;
  const ppvRate = num(t.ppvSent) > 0 ? Math.round((num(t.ppvBought) / num(t.ppvSent)) * 100) : null;
  const attendance = num(t.shiftsScheduled) > 0 ? Math.round((Math.min(num(t.shiftsAttended), num(t.shiftsScheduled)) / num(t.shiftsScheduled)) * 100) : null;
  const critical = has(t.criticalQc) ? num(t.criticalQc) : null;
  const blockers = [];
  const warnings = [];
  if (bar && perHour < bar.value) blockers.push(`$${perHour}/hour is below $${bar.value} (${bar.basis})`);
  if (critical > 0) blockers.push(`${critical} critical QC error${critical > 1 ? "s" : ""}`);
  if (attendance !== null && attendance < 100) warnings.push(`Attended ${num(t.shiftsAttended)} of ${num(t.shiftsScheduled)} shifts`);
  if (ppvRate !== null && ppvRate < 10) warnings.push(`PPV unlock rate ${ppvRate}%`);
  if (critical === null) warnings.push("Critical QC errors not logged");
  if (!bar) warnings.push("No hire bar yet: set a minimum $/hour in Screening rules, or hire 3 people with trial sales logged");
  const meets = blockers.length ? false : bar && critical !== null ? true : null;
  return { perHour, bar, ppvRate, attendance, critical, blockers, warnings, meets };
}

// Funnel by any key (source, gender): applied → shortlisted → hired, plus
// average trial sales per hour with the number of trials behind it.
export function breakdown(apps, key) {
  const groups = new Map();
  for (const a of apps) {
    const k = a[key] || "Not given";
    const g = groups.get(k) || { key: k, applied: 0, screenedOut: 0, shortlisted: 0, hired: 0, trials: 0, sphSum: 0 };
    g.applied += 1;
    if (a.stage === "Screened out") g.screenedOut += 1;
    if (SHORTLISTED_OR_LATER.includes(a.stage)) g.shortlisted += 1;
    if (a.stage === "Hired") g.hired += 1;
    const sph = salesPerHour(a.trial);
    if (sph !== null) { g.trials += 1; g.sphSum += sph; }
    groups.set(k, g);
  }
  return [...groups.values()].map(({ sphSum, ...g }) => ({
    ...g,
    shortlistRate: g.applied ? Math.round((g.shortlisted / g.applied) * 100) : 0,
    salesPerHour: g.trials ? Math.round((sphSum / g.trials) * 100) / 100 : null,
  })).sort((a, b) => b.shortlisted - a.shortlisted || b.applied - a.applied);
}

// ── test chat, decisions, outcomes, funnel ─────────────────────────────────
// Test score 0–100, or null until every criterion is graded. Failing the
// policy scenario fails the test whatever the total.
export function testResult(app, rulesIn) {
  const rules = mergeRules(rulesIn);
  const g = app.test?.grades || {};
  if (!TEST_RUBRIC.every(([id]) => has(g[id]))) return null;
  const score = TEST_RUBRIC.reduce((sum, [id, , max]) => sum + Math.max(0, Math.min(max, num(g[id]))), 0);
  const policyFailed = num(g.policy) < TEST_RUBRIC.find(([id]) => id === "policy")[2] / 2;
  return { score, policyFailed, passed: !policyFailed && score >= rules.testPassAt };
}

const DAY = 86400000;
const time = (iso) => (iso ? Date.parse(iso) : NaN);
const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

// Which 30/60/90-day outcomes are due for a hire and not yet logged.
export function outcomesDue(app, now = Date.now()) {
  if (app.stage !== "Hired" || !app.hiredAt) return [];
  return [30, 60, 90].filter((d) => now >= time(app.hiredAt) + d * DAY && !app.outcomes?.[`d${d}`]).map((d) => `d${d}`);
}

export function pearson(pairs) {
  const n = pairs.length;
  if (n < 3) return null;
  const mx = pairs.reduce((s, [x]) => s + x, 0) / n;
  const my = pairs.reduce((s, [, y]) => s + y, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const [x, y] of pairs) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
  return sxx && syy ? Math.round((sxy / Math.sqrt(sxx * syy)) * 100) / 100 : null;
}

// Funnel health. Every rate says what it's out of, because early on the
// denominators are tiny and the rates mean little.
export function funnelMetrics(apps, rulesIn, now = Date.now()) {
  const rules = mergeRules(rulesIn);
  const scored = apps.map((a) => ({ a, s: scoreApplication(a, rules, apps) }));
  const ko = scored.filter(({ s }) => s.knockouts.length);
  const passed = scored.filter(({ s }) => !s.knockouts.length);
  const graded = passed;
  const fast = graded.filter(({ s }) => s.band === "pass");
  const tested = apps.filter((a) => testResult(a, rules));
  const testPassed = tested.filter((a) => testResult(a, rules).passed);
  const trials = apps.filter((a) => salesPerHour(a.trial) !== null);
  const hired = apps.filter((a) => a.stage === "Hired" || a.hiredAt);
  const decided = apps.filter((a) => a.firstActionAt && a.createdAt).map((a) => (time(a.firstActionAt) - time(a.createdAt)) / 3600000);
  const waiting = passed.filter(({ a, s }) => a.stage === "Review" && s.review === null && now - time(a.createdAt) > DAY).length;
  const d90 = hired.filter((a) => a.outcomes?.d90);
  // Invited = asked to an interview or test at some point.
  const noShows = apps.filter((a) => a.decision?.reason === "NO_SHOW");
  const invited = apps.filter((a) => ["Shortlist", "Interview", "Test", "Pool", "Trial", "Hired"].includes(a.stage) || ["NO_SHOW", "TEST_FAIL", "TRIAL_FAIL"].includes(a.decision?.reason) || testResult(a, rules));
  const validity = pearson(scored.filter(({ a }) => salesPerHour(a.trial) !== null).map(({ a, s }) => [s.total, salesPerHour(a.trial)]));
  const rate = (x, of) => ({ value: of ? Math.round((x / of) * 100) : null, x, of });
  return {
    knockoutRate: rate(ko.length, apps.length),
    fastLaneRate: rate(fast.length, graded.length),
    testPassRate: rate(testPassed.length, tested.length),
    showRate: rate(invited.length - noShows.length, invited.length),
    trialToHire: rate(hired.filter((a) => salesPerHour(a.trial) !== null).length, trials.length),
    retention90: rate(d90.filter((a) => String(a.outcomes.d90).startsWith("ACTIVE")).length, d90.length),
    medianHoursToDecision: decided.length ? Math.round(median(decided) * 10) / 10 : null,
    waitingOver24h: waiting,
    scoreValidity: { r: validity, n: trials.length },
    pool: apps.filter((a) => a.stage === "Pool").length,
  };
}
