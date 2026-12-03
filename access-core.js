// Who can do what in the RTS workspace. Pure, and shared: the workspace uses it
// to show pages and buttons, and the backend (bundled into Code.gs as
// AccessCore) uses the same table to refuse requests. The backend is the one
// that counts; hiding a button is only a convenience.

export const ROLES = [
  { id: "owner", label: "Owner", about: "Everything, including adding and removing anyone (other owners and admins too)." },
  { id: "admin", label: "Admin", about: "Every page. Adds and manages managers and staff, not owners or admins." },
  { id: "manager", label: "Manager", about: "Clients, coverage, team, recruiting, job posts and alerts. No finance or documents." },
  { id: "staff", label: "Staff", about: "Shift coverage, calendar and shadow training. Their own account only." },
];
export const ROLE_IDS = ROLES.map((r) => r.id);
export const roleLabel = (id) => (ROLES.find((r) => r.id === id) || { label: "No role" }).label;

const ALL_PAGES = ["overview", "clients", "coverage", "calendar", "alerts", "documents", "finance", "team", "recruiting", "job-posts", "shadow-management", "shadow-training", "settings"];
export const PAGES = {
  owner: ALL_PAGES,
  admin: ALL_PAGES,
  manager: ["overview", "clients", "coverage", "calendar", "alerts", "team", "recruiting", "job-posts", "shadow-management", "shadow-training", "settings"],
  staff: ["coverage", "calendar", "shadow-training", "settings"],
};
export function canSee(role, page) {
  if (page === "expenses") page = "finance";
  return (PAGES[role] || []).indexOf(page) >= 0;
}
export const homePage = (role) => (PAGES[role] || ["settings"])[0];

// Backend actions. Anything not listed is refused for everyone.
const LEADS = ["owner", "admin", "manager"];
const ADMINS = ["owner", "admin"];
const EVERYONE = ["owner", "admin", "manager", "staff"];
export const ACTIONS = {
  ping: EVERYONE, me: EVERYONE, logout: EVERYONE, logoutAll: EVERYONE, changePassword: EVERYONE, updateProfile: EVERYONE,
  pull: LEADS, saveApplication: LEADS, saveWorkspace: LEADS, poolCall: LEADS,
  alertState: LEADS, alertSend: LEADS, alertAddTarget: ADMINS, alertRemoveTarget: ADMINS,
  listUsers: ADMINS, addUser: ADMINS, updateUser: ADMINS, resetUser: ADMINS, removeUser: ADMINS,
  saveSettings: ADMINS,
  billingInbox: ADMINS, billingScan: ADMINS, billingMark: ADMINS,
};
export function can(role, action) {
  return Object.prototype.hasOwnProperty.call(ACTIONS, action) && ACTIONS[action].indexOf(role) >= 0;
}

// Owners manage everyone; admins manage managers and staff.
export function canManage(actorRole, targetRole) {
  if (actorRole === "owner") return ROLE_IDS.indexOf(targetRole) >= 0;
  if (actorRole === "admin") return targetRole === "manager" || targetRole === "staff";
  return false;
}
export const assignableRoles = (actorRole) => ROLE_IDS.filter((r) => canManage(actorRole, r));

export const USERNAME_RULE = "3 to 32 characters: lowercase letters, numbers, dot, dash or underscore.";
export function cleanUsername(s) {
  return String(s == null ? "" : s).trim().toLowerCase();
}
export function checkUsername(s) {
  return /^[a-z0-9][a-z0-9._-]{2,31}$/.test(cleanUsername(s)) ? "" : "Username: " + USERNAME_RULE;
}
export function checkName(s) {
  const n = String(s == null ? "" : s).trim();
  return n.length >= 1 && n.length <= 60 ? "" : "Name: 1 to 60 characters.";
}

// Length is what makes a password hard to guess; no symbol rules. Refuses the
// obvious ones and anything built on the person's own username or name.
export const PASSWORD_MIN = 10;
const COMMON = ["password", "123456", "qwerty", "letmein", "welcome", "iloveyou", "admin", "abc123", "111111", "000000", "redtriangle", "rtsinhouse", "football", "monkey", "dragon", "sunshine", "princess", "baseball"];
export function checkPassword(pw, who) {
  const p = String(pw == null ? "" : pw);
  if (p.length < PASSWORD_MIN) return "Use at least " + PASSWORD_MIN + " characters. A short sentence is easiest to remember.";
  if (p.length > 200) return "That password is too long (200 characters at most).";
  if (/^(.)\1+$/.test(p)) return "That password is one character repeated.";
  // What's left once the guessable parts are taken out must still be 6+ characters.
  const low = p.toLowerCase().replace(/[^a-z0-9]/g, "");
  const names = [who && who.username, who && who.name].map((x) => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "")).filter((x) => x.length >= 3);
  const strip = (s, parts) => parts.reduce((acc, x) => acc.split(x).join(""), s);
  const rest = strip(low, names);
  if (rest.length < 6) return "Don't build the password on your name or username.";
  if (dropRuns(strip(rest, COMMON)).length < 6) return "That password is too common. Add a few unrelated words.";
  return "";
}
// Removes runs like 1234, 9876, abcd, and the same character 4+ times.
function dropRuns(s) {
  let out = "";
  let i = 0;
  while (i < s.length) {
    let j = i + 1;
    const step = s.charCodeAt(i + 1) - s.charCodeAt(i);
    if (Math.abs(step) <= 1) while (j < s.length && s.charCodeAt(j) - s.charCodeAt(j - 1) === step) j += 1;
    if (j - i >= 4) i = j;
    else { out += s[i]; i += 1; }
  }
  return out;
}

// A setup code: the person's id and a one-time secret, as "id.secret".
export function parseSetupCode(s) {
  const m = /^([a-z0-9]{6,40})\.([A-Za-z0-9]{12,64})$/.exec(String(s == null ? "" : s).trim());
  return m ? { id: m[1], secret: m[2] } : null;
}
