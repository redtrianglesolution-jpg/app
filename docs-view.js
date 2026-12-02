// Documents page: pick an RTS document, fill it (or pull a client / operator
// record into it), watch the page update, download the PDF. Wording and layout
// live in docs-core.js. Typing updates the preview in place, without a
// re-render, so the field keeps focus. jsPDF loads on the first download.
import { DOC_TYPES, FIELDS, docType, defaults, nextRef, buildDoc, docHtml, renderPdf, fileName, PAY_COINS, PAY_NETWORKS, normalizePayMethod, checkPayMethod, payMethods, payTitle, pickPayMethods } from "./docs-core.js";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
let jsPDFReady = null;
function loadJsPDF() {
  if (globalThis.jspdf?.jsPDF) return Promise.resolve(globalThis.jspdf.jsPDF);
  jsPDFReady ??= new Promise((resolve, reject) => {
    const sc = document.createElement("script");
    sc.src = new URL("vendor/jspdf.umd.min.js", import.meta.url).href;
    sc.onload = () => (globalThis.jspdf?.jsPDF ? resolve(globalThis.jspdf.jsPDF) : reject(new Error("PDF library didn't start.")));
    sc.onerror = () => { jsPDFReady = null; reject(new Error("Couldn't load the PDF library.")); };
    document.head.append(sc);
  });
  return jsPDFReady;
}

export function createDocs(ctx) {
  const { getState, save, log, render, modal, toast, $, e, header, panel, button, empty } = ctx;
  let active = "invoice";

  function ensure() {
    const st = getState();
    st.docs ??= {};
    st.docs.settings ??= { name: "Red Triangle Solutions" };
    st.docs.counters ??= {};
    st.docs.drafts ??= {};
    st.docs.history ??= [];
    return st.docs;
  }
  const draft = (type) => {
    const docs = ensure();
    docs.drafts[type] = { ...defaults(type, today()), ...(docs.drafts[type] || {}) };
    return docs.drafts[type];
  };
  const year = () => today().slice(0, 4);
  const preview = (type) => {
    const docs = ensure();
    return buildDoc(type, draft(type), docs.settings, nextRef(docType(type).prefix, year(), docs.counters).ref);
  };

  // Records a document can be filled from.
  function sources(kind) {
    const st = getState();
    if (kind === "client") return (st.clients || []).map((c) => ({ id: "c:" + c.id, label: c.name, fill: { client: c.name, clientType: c.type, pages: c.creators ? String(c.creators) : undefined, contact: c.owner && c.owner !== "Partner contact" ? c.owner : undefined } }));
    const team = (st.team || []).filter((m) => m.status !== "Inactive").map((m) => ({ id: "t:" + m.id, label: `${m.name} · team`, fill: { name: m.name } }));
    const hires = (st.applicants || []).filter((a) => ["Trial", "Hired"].includes(a.stage)).map((a) => ({ id: "a:" + a.ref, label: `${a.name} · ${a.stage.toLowerCase()}`, fill: { name: a.name, telegram: a.telegram ? "@" + a.telegram : undefined, country: a.country } }));
    return [...hires, ...team];
  }

  // Ticks for the saved wallets / bank accounts; the draft keeps "id,id".
  function payField(label, value) {
    const methods = payMethods(ensure().settings);
    if (!methods.length) return `<div class="field full doc-paywith"><span>${label}</span><div class="doc-paywith-empty">No wallet or bank account saved yet. <button type="button" class="text-btn" data-action="doc-pay">Add payment methods</button></div></div>`;
    const on = new Set(pickPayMethods(methods, value).map((m) => m.id));
    return `<fieldset class="field full doc-paywith"><legend>${label} <button type="button" class="text-btn" data-action="doc-pay">Manage</button></legend>${methods.map((m) => `<label class="doc-paywith-opt"><input type="checkbox" data-doc-pay="${e(m.id)}" ${on.has(m.id) ? "checked" : ""}><span class="pay-kind ${m.kind}">${m.kind === "crypto" ? "Crypto" : "Bank"}</span><span><strong>${e(payTitle(m))}</strong><small>${e(m.label || tail(m))}</small></span></label>`).join("")}</fieldset>`;
  }
  const tail = (m) => (m.kind === "crypto" ? `…${m.address.slice(-6)}` : m.accountNumber ? `Account …${m.accountNumber.slice(-4)}` : `IBAN …${m.iban.slice(-4)}`);

  function fieldHtml(type, [name, label, kind, , x = {}], value) {
    if (kind === "paymethods") return payField(label, value);
    const attrs = `name="${name}" data-doc-field="${name}" ${x.required ? "required" : ""} ${x.placeholder ? `placeholder="${e(x.placeholder)}"` : ""}`;
    const full = x.full || kind === "textarea" ? " full" : "";
    if (kind === "select") return `<label class="field${full}">${label}<select ${attrs}>${x.options.map((o) => `<option ${o === value ? "selected" : ""}>${e(o)}</option>`).join("")}</select></label>`;
    if (kind === "textarea") return `<label class="field${full}">${label}<textarea ${attrs} rows="${x.rows || 3}" maxlength="2000">${e(value)}</textarea></label>`;
    const input = kind === "money" || kind === "percent" ? `type="number" min="0" step="${x.step || "0.01"}" inputmode="decimal"` : kind === "number" ? `type="number" ${x.min !== undefined ? `min="${x.min}"` : ""} ${x.max ? `max="${x.max}"` : ""} step="${x.step || "1"}"` : `type="${kind}" maxlength="200"`;
    const unit = kind === "money" ? '<i class="unit">$</i>' : kind === "percent" ? '<i class="unit r">%</i>' : "";
    return `<label class="field${full}">${label}<span class="input-unit">${unit}<input ${input} ${attrs} value="${e(value)}"></span></label>`;
  }

  function view() {
    const docs = ensure();
    if (!docType(active)) active = "invoice";
    const t = docType(active);
    const d = draft(active);
    const pick = FIELDS[active].find((f) => f[4]?.pick)?.[4].pick;
    const src = pick ? sources(pick) : [];
    const groups = [...new Set(DOC_TYPES.map((x) => x.group))];
    const rail = groups.map((g) => `<div class="doc-group"><div class="doc-group-label">${g}</div>${DOC_TYPES.filter((x) => x.group === g).map((x) => `<button class="doc-pick ${x.id === active ? "active" : ""}" data-action="doc-type" data-id="${x.id}" aria-pressed="${x.id === active}"><span class="doc-code">${x.prefix}</span><span><strong>${x.label}</strong><small>${x.sub}</small></span></button>`).join("")}</div>`).join("");
    const doc = preview(active);
    const recent = docs.history.slice(0, 8);
    setTimeout(fitPages); // after render() puts this view in the page
    return `${header("Documents", "RTS paperwork in seconds: pick a document, fill it from a client or operator, download the PDF.", `${button("Payment methods", "doc-pay")}${button("Letterhead & signer", "doc-settings")}`)}
    <div class="docs-shell">
      <nav class="doc-rail" aria-label="Document types">${rail}</nav>
      <section class="panel doc-form-panel">
        <div class="panel-head"><div><h2>${t.label}</h2><p>${t.sub}</p></div><span class="doc-next">Next ref<br><strong id="doc-next-ref">${e(doc.ref)}</strong></span></div>
        <div class="panel-body">
        <form id="doc-form" class="form-grid doc-form" data-type="${active}" autocomplete="off">
          ${src.length ? `<label class="field full doc-fill">Fill from ${pick === "client" ? "a client" : "an operator"}<select data-action-change="doc-fill"><option value="">Choose…</option>${src.map((x) => `<option value="${e(x.id)}">${e(x.label)}</option>`).join("")}</select></label>` : ""}
          ${FIELDS[active].map((f) => fieldHtml(active, f, d[f[0]] ?? "")).join("")}
          <div class="field full doc-actions"><button class="primary" type="submit">Download PDF</button>${button("Clear form", "doc-reset", "secondary", 'type="button"')}</div>
        </form>
        <p class="doc-legal">Working templates written for RTS, not legal advice. Have a lawyer check the agreement and NDA wording once before first use.</p>
        </div>
      </section>
      <section class="doc-preview" aria-label="Preview"><div class="doc-preview-head"><span>Live preview</span><span>A4 · 210 × 297 mm</span></div><div id="doc-paper">${docHtml(doc)}</div></section>
    </div>
    ${panel("Recently generated", "Kept in this browser: the reference, who it's for and when.", recent.length ? `<div class="panel-body doc-history">${recent.map((r) => `<div class="doc-hist-row"><span class="doc-code">${e(docType(r.type)?.prefix || "")}</span><strong>${e(r.ref)}</strong><span>${e(docType(r.type)?.label || r.type)}</span><span class="muted">${e(r.to || "")}</span><time class="muted">${e(new Date(r.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }))}</time></div>`).join("")}</div>` : empty("Nothing yet. Generate a document and it shows up here."))}`;
  }

  function refreshPreview() {
    const paper = $("#doc-paper");
    if (paper) paper.innerHTML = docHtml(preview(active));
    fitPages();
  }

  // The preview is always whole A4 sheets: its height snaps up to the next
  // page, and fx.css draws a line at each 297 mm page edge.
  function fitPages() {
    const sheet = document.querySelector("#doc-paper .doc-paper");
    if (!sheet || !sheet.offsetWidth) return;
    sheet.style.minHeight = "";
    const pageH = (sheet.offsetWidth * 297) / 210;
    const pages = Math.max(1, Math.ceil((sheet.scrollHeight - 2) / pageH));
    sheet.style.minHeight = `calc(${pages} * 100cqi * 297 / 210)`;
    sheet.dataset.pages = pages;
  }

  function settingsModal() {
    const s = ensure().settings;
    const f = (label, name, ph = "", type = "text") => `<label class="field">${label}<input name="${name}" type="${type}" maxlength="160" value="${e(s[name] || "")}" placeholder="${e(ph)}"></label>`;
    modal("Letterhead & signer", `<form id="doc-settings-form" class="form-grid">
      ${f("Trading name", "name", "Red Triangle Solutions")}${f("Legal entity (if registered)", "legal", "e.g. Red Triangle Solutions Co., Ltd.")}
      ${f("Contact email", "email", "", "email")}${f("Telegram", "telegram", "@rts_ops")}
      ${f("Signer name", "signer", "Who signs for RTS")}${f("Signer title", "signerTitle", "Partner")}
      <label class="field full">Address<textarea name="address" rows="2" maxlength="300">${e(s.address || "")}</textarea></label>
      <label class="field full">Extra payment instructions (optional, printed under the payment methods)<textarea name="payment" rows="2" maxlength="600" placeholder="e.g. Send the transaction hash to ops@… after paying">${e(s.payment || "")}</textarea><small>Wallets and bank accounts go in <button type="button" class="text-btn" data-action="doc-pay">Payment methods</button>.</small></label>
      <div class="field full"><button class="primary" type="submit">Save letterhead</button></div></form>`);
  }

  // ── payment methods ──
  function payListModal() {
    const methods = (ensure().settings.payMethods || []).map(normalizePayMethod);
    const row = (m) => `<div class="pay-row"><span class="pay-kind ${m.kind}">${m.kind === "crypto" ? "Crypto" : "Bank"}</span><div class="pay-row-main"><strong>${e(payTitle(m))}</strong><small>${e([m.label, tail(m)].filter(Boolean).join(" · "))}</small>${checkPayMethod(m) ? `<small class="warning">${e(checkPayMethod(m))}</small>` : ""}</div>
      <button type="button" class="pay-default ${m.default ? "on" : ""}" data-action="doc-pay-default" data-id="${e(m.id)}" aria-pressed="${m.default}" title="Printed on new invoices unless you untick it">${m.default ? "Default" : "Make default"}</button>
      <button type="button" class="text-btn" data-action="doc-pay-edit" data-id="${e(m.id)}">Edit</button><button type="button" class="text-btn danger" data-action="doc-pay-remove" data-id="${e(m.id)}">Remove</button></div>`;
    modal("Payment methods", `<p class="muted pay-intro">Where clients send money. Each invoice prints the ones you tick on it; defaults are ticked for you. Saved in this browser.</p>
      <div class="pay-list">${methods.length ? methods.map(row).join("") : `<div class="pay-empty">Nothing saved yet. Most RTS invoices are paid in crypto: start with your USDT wallet.</div>`}</div>
      <div class="pay-add"><button type="button" class="primary" data-action="doc-pay-new" data-id="crypto">Add crypto wallet</button><button type="button" class="secondary" data-action="doc-pay-new" data-id="bank">Add bank account</button></div>`);
  }

  function payFormModal(kind, id, draftValues, error = "") {
    const saved = (ensure().settings.payMethods || []).find((m) => m.id === id);
    const m = normalizePayMethod(draftValues || saved || { kind, coin: "USDT", network: "TRON (TRC-20)", currency: "USD" });
    const f = (label, name, ph = "", x = "") => `<label class="field${x.includes("full") ? " full" : ""}">${label}<input name="${name}" maxlength="200" value="${e(m[name] || "")}" placeholder="${e(ph)}" ${x.replace("full", "")}></label>`;
    const list = (idl, opts) => `<datalist id="${idl}">${opts.map((o) => `<option value="${e(o)}"></option>`).join("")}</datalist>`;
    const body = m.kind === "crypto"
      ? `${f("Coin", "coin", "USDT", 'list="pay-coins" required')}${f("Network", "network", "TRON (TRC-20)", 'list="pay-nets" required')}
         ${f("Receiving address", "address", "Paste the wallet address", 'full required spellcheck="false" autocapitalize="off" class="mono"')}
         ${f("Memo / tag (only if your wallet needs one)", "memo")}${f("Nickname (only you see it)", "label", "e.g. Main USDT wallet")}
         <p class="field full pay-safe">Only the receiving address. Never a seed phrase or private key. Copy-paste it from the wallet and check the first and last 4 characters.</p>
         ${list("pay-coins", PAY_COINS)}${list("pay-nets", PAY_NETWORKS)}`
      : `${f("Bank name", "bankName", "e.g. Kasikornbank", "required")}${f("Account name", "accountName", "Name on the account", "required")}
         ${f("Account number", "accountNumber", "", 'spellcheck="false" class="mono"')}${f("SWIFT / BIC", "swift", "e.g. KASITHBK", 'spellcheck="false" class="mono"')}
         ${f("IBAN (if the bank uses one)", "iban", "", 'spellcheck="false" class="mono"')}${f("Routing / sort code (US / UK)", "routing", "", 'class="mono"')}
         ${f("Currency", "currency", "USD")}${f("Nickname (only you see it)", "label", "e.g. Thai THB account")}
         ${f("Bank address", "bankAddress", "Branch address, if clients need it", "full")}${f("Note on the invoice", "note", "e.g. Use the invoice number as the reference", "full")}`;
    modal(m.kind === "crypto" ? (saved ? "Edit crypto wallet" : "Add crypto wallet") : (saved ? "Edit bank account" : "Add bank account"),
      `<form id="doc-pay-form" class="form-grid" data-kind="${m.kind}" data-id="${e(saved?.id || "")}" autocomplete="off">
        ${error ? `<p class="field full pay-error" role="alert">${e(error)}</p>` : ""}${body}
        <label class="field full pay-check"><input type="checkbox" name="default" ${m.default || (!saved && !(ensure().settings.payMethods || []).length) ? "checked" : ""}> Default: tick it on new invoices</label>
        <div class="field full pay-actions"><button class="primary" type="submit">Save</button><button type="button" class="secondary" data-action="doc-pay">Back</button></div></form>`);
  }

  function savePayMethod(form, d) {
    const docs = ensure();
    const list = (docs.settings.payMethods ||= []);
    const id = form.dataset.id || `pm-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const m = normalizePayMethod({ ...d, kind: form.dataset.kind, id, default: d.default === "on" });
    const problem = checkPayMethod({ ...d, kind: form.dataset.kind });
    if (problem) { payFormModal(m.kind, form.dataset.id, m, problem); return; }
    const i = list.findIndex((x) => x.id === id);
    if (i >= 0) list[i] = m; else list.push(m);
    save(`${payTitle(m)} saved`);
    payListModal();
    render();
  }

  async function download() {
    const docs = ensure();
    const t = docType(active);
    const form = $("#doc-form");
    if (form && !form.reportValidity()) return;
    const n = nextRef(t.prefix, year(), docs.counters);
    const doc = buildDoc(active, draft(active), docs.settings, n.ref);
    try {
      const JsPDF = await loadJsPDF();
      renderPdf(doc, JsPDF).save(fileName(doc));
    } catch (err) {
      toast(`PDF not made: ${err.message}`);
      return;
    }
    docs.counters[n.key] = n.n; // a number is used only once the PDF exists
    docs.history.unshift({ ref: n.ref, type: active, to: doc.to[0] || "", at: new Date().toISOString() });
    docs.history = docs.history.slice(0, 40);
    log(`Generated ${t.label} ${n.ref}`);
    save(`${n.ref} downloaded`);
    render();
  }

  function onClick(action, id) {
    if (action === "doc-type") { if (docType(id)) { active = id; render(); } return true; }
    if (action === "doc-settings") { settingsModal(); return true; }
    if (action === "doc-pay") { payListModal(); return true; }
    if (action === "doc-pay-new") { payFormModal(id === "bank" ? "bank" : "crypto"); return true; }
    if (action === "doc-pay-edit") { const m = (ensure().settings.payMethods || []).find((x) => x.id === id); if (m) payFormModal(m.kind, id); return true; }
    if (action === "doc-pay-default") {
      const m = (ensure().settings.payMethods || []).find((x) => x.id === id);
      if (m) { m.default = !m.default; save(); payListModal(); render(); }
      return true;
    }
    if (action === "doc-pay-remove") {
      const docs = ensure();
      const m = (docs.settings.payMethods || []).find((x) => x.id === id);
      if (m && confirm(`Remove ${payTitle(normalizePayMethod(m))}? Invoices already downloaded keep it.`)) {
        docs.settings.payMethods = docs.settings.payMethods.filter((x) => x.id !== id);
        save("Payment method removed");
        payListModal();
        render();
      }
      return true;
    }
    if (action === "doc-reset") { ensure().drafts[active] = {}; save(); render(); return true; }
    return false;
  }
  function onSubmit(form, d) {
    if (form.id === "doc-form") { download(); return true; }
    if (form.id === "doc-pay-form") { savePayMethod(form, d); return true; }
    if (form.id === "doc-settings-form") {
      const docs = ensure();
      // Keep the saved payment methods: this form only holds the letterhead.
      docs.settings = { ...docs.settings, ...Object.fromEntries(Object.entries(d).map(([k, v]) => [k, String(v).trim()])) };
      $("#modal").close();
      save("Letterhead saved");
      render();
      return true;
    }
    return false;
  }
  function onInput(el) {
    if (!el.closest?.("#doc-form")) return false;
    if (el.dataset.docField) {
      draft(active)[el.dataset.docField] = el.value;
      refreshPreview();
      return true;
    }
    if (el.dataset.docPay !== undefined) {
      draft(active).payWith = [...document.querySelectorAll("#doc-form [data-doc-pay]")].filter((x) => x.checked).map((x) => x.dataset.docPay).join(",") || "none";
      refreshPreview();
      return true;
    }
    return true;
  }
  function onChange(el) {
    if (el.matches?.('[data-action-change="doc-fill"]')) {
      const pick = FIELDS[active].find((f) => f[4]?.pick)?.[4].pick;
      const hit = sources(pick).find((x) => x.id === el.value);
      if (hit) {
        const dr = draft(active);
        for (const [k, v] of Object.entries(hit.fill)) if (v !== undefined && FIELDS[active].some((f) => f[0] === k)) dr[k] = v;
        save();
        render();
        toast(`Filled from ${hit.label.split(" · ")[0]}`);
      }
      return true;
    }
    if (el.closest?.("#doc-form") && (el.dataset.docField || el.dataset.docPay !== undefined)) { save(); return true; }
    return false;
  }
  return { view, onClick, onSubmit, onInput, onChange };
}
