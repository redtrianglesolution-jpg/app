// The live RTS backend: the Google Apps Script web app bound to the
// "RTS Recruiting" Google Sheet. Its address is public by design (it serves the
// application form); reading applications needs the reviewer key, which is
// entered in the workspace and never committed. Empty = prototype mode.
export const LIVE_APP_URL = "https://script.google.com/macros/s/AKfycbxVy80vfISuRcqV4wrgz3cME7Ysj1K28PMk6PBjKolTzUuH4zlHD-6Q5UysqTm5XrJT/exec";

// Where the team signs in. Setup links point here, so a link made from a local
// copy (localhost) still works for the person it's sent to.
export const PUBLIC_APP_URL = "https://app.redtrianglesolution.com/";
