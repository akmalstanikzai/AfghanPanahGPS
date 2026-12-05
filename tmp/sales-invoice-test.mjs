// <define:import.meta.env>
var define_import_meta_env_default = {};

// src/features/sales/SalesPage.jsx
import { useEffect, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Plus, Printer, FileText, X } from "lucide-react";

// src/lib/recoveryState.js
function readRecoveryState(location) {
  const query = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.replace(/^#/, ""));
  const error = hash.get("error_description") || query.get("error_description") || hash.get("error") || query.get("error") || "";
  return { active: query.get("auth") === "recovery" || query.get("type") === "recovery" || hash.get("type") === "recovery" || Boolean(error), error };
}
function markRecoveryUrl(location, history) {
  const url = new URL(location.href);
  url.searchParams.set("auth", "recovery");
  history.replaceState({}, "", url.pathname + url.search + url.hash);
}

// src/lib/supabase.js
import { createClient } from "@supabase/supabase-js";
var recoveryState = typeof window === "undefined" ? { active: false, error: "" } : readRecoveryState(window.location);
if (recoveryState.active && typeof window !== "undefined") markRecoveryUrl(window.location, window.history);
var supabaseUrl = define_import_meta_env_default.VITE_SUPABASE_URL;
var supabasePublishableKey = define_import_meta_env_default.VITE_SUPABASE_PUBLISHABLE_KEY;
var supabase = supabaseUrl && supabasePublishableKey ? createClient(supabaseUrl, supabasePublishableKey) : null;
if (supabase) supabase.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") {
    recoveryState.active = true;
    recoveryState.error = "";
    if (typeof window !== "undefined") markRecoveryUrl(window.location, window.history);
  }
});

// src/lib/allRows.js
async function allRows(query) {
  const rows = [];
  try {
    query = query.order("id");
    for (let offset = 0; ; offset += 1e3) {
      const { data, error } = await query.range(offset, offset + 999);
      if (error) return { data: null, error };
      rows.push(...data);
      if (data.length < 1e3) return { data: rows, error: null };
    }
  } catch (error) {
    return { data: null, error };
  }
}

// src/lib/stock.js
var stockKey = (row) => row.kind + ":" + String(row.kind === "device" ? row.device_imei : row.sim_number).trim();
function stockBalances(stock, assignments, sales = []) {
  const map = /* @__PURE__ */ new Map();
  for (const row of stock) {
    const key = stockKey(row), old = map.get(key);
    map.set(key, { ...row, quantity: row.kind === "device" ? 1 : Number(row.quantity) + (old?.quantity || 0), recordedQuantity: Number(row.quantity) + (old?.recordedQuantity || 0), assigned: 0, sold: 0 });
  }
  for (const row of assignments) {
    const key = stockKey(row);
    if (!map.has(key)) map.set(key, { ...row, quantity: 0, assigned: 0, sold: 0 });
    map.get(key).assigned += Number(row.quantity);
  }
  for (const row of sales) {
    const key = stockKey({ ...row, kind: "device" });
    if (!map.has(key)) map.set(key, { ...row, kind: "device", quantity: 0, assigned: 0, sold: 0 });
    map.get(key).sold += Number(row.quantity);
  }
  return [...map.values()].map((row) => ({ ...row, available: row.quantity - row.assigned - row.sold }));
}

// src/lib/salesText.js
var labels = {
  sales: ["Sales", "\u0641\u0631\u0648\u0634\u0627\u062A", "\u067E\u0644\u0648\u0631\u0646\u06D0"],
  list: ["Sales list", "\u0641\u0647\u0631\u0633\u062A \u0641\u0631\u0648\u0634\u0627\u062A", "\u062F \u067E\u0644\u0648\u0631\u0646\u0648 \u0644\u06D0\u0633\u062A"],
  add: ["New sale", "\u0641\u0631\u0648\u0634 \u062C\u062F\u06CC\u062F", "\u0646\u0648\u06D0 \u067E\u0644\u0648\u0631\u0646\u0647"],
  invoice: ["Invoice", "\u0628\u0644 \u0641\u0631\u0648\u0634", "\u062F \u067E\u0644\u0648\u0631 \u0628\u0644"],
  invoice_number: ["Invoice number", "\u0634\u0645\u0627\u0631\u0647 \u0628\u0644", "\u062F \u0628\u0644 \u0634\u0645\u06D0\u0631\u0647"],
  sale_date: ["Date", "\u062A\u0627\u0631\u06CC\u062E", "\u0646\u06D0\u067C\u0647"],
  customer_name: ["Customer name", "\u0646\u0627\u0645 \u062E\u0631\u06CC\u062F\u0627\u0631", "\u062F \u067E\u06D0\u0631\u0648\u062F\u0648\u0646\u06A9\u064A \u0646\u0648\u0645"],
  company_name: ["Company name", "\u0646\u0627\u0645 \u0634\u0631\u06A9\u062A", "\u062F \u0634\u0631\u06A9\u062A \u0646\u0648\u0645"],
  phone_number: ["Phone number", "\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633", "\u062F \u062A\u0644\u06CC\u0641\u0648\u0646 \u0634\u0645\u06D0\u0631\u0647"],
  email: ["Email", "\u0627\u06CC\u0645\u06CC\u0644", "\u0628\u0631\u06CC\u069A\u0646\u0627\u0644\u06CC\u06A9"],
  address: ["Address", "\u0622\u062F\u0631\u0633", "\u067E\u062A\u0647"],
  product_name: ["Product name", "\u0646\u0627\u0645 \u062C\u0646\u0633", "\u062F \u062A\u0648\u06A9\u064A \u0646\u0648\u0645"],
  device_imei: ["Device IMEI", "IMEI \u062F\u0633\u062A\u06AF\u0627\u0647", "\u062F \u0648\u0633\u06CC\u0644\u06D0 IMEI"],
  quantity: ["Quantity", "\u062A\u0639\u062F\u0627\u062F", "\u0634\u0645\u06D0\u0631"],
  unit_price: ["Unit price (AFN)", "\u0642\u06CC\u0645\u062A \u0641\u06CC \u0648\u0627\u062D\u062F (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u062F \u0648\u0627\u062D\u062F \u0628\u06CC\u0647 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  subtotal: ["Subtotal (AFN)", "\u0645\u062C\u0645\u0648\u0639 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u067C\u0648\u0644\u067C\u0627\u0644 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  issuer_name: ["Your company name", "\u0646\u0627\u0645 \u0634\u0631\u06A9\u062A \u0634\u0645\u0627", "\u0633\u062A\u0627\u0633\u0648 \u062F \u0634\u0631\u06A9\u062A \u0646\u0648\u0645"],
  issuer_phone: ["Your company phone", "\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u0634\u0631\u06A9\u062A \u0634\u0645\u0627", "\u0633\u062A\u0627\u0633\u0648 \u062F \u0634\u0631\u06A9\u062A \u062A\u0644\u06CC\u0641\u0648\u0646"],
  issuer_email: ["Your company email", "\u0627\u06CC\u0645\u06CC\u0644 \u0634\u0631\u06A9\u062A \u0634\u0645\u0627", "\u0633\u062A\u0627\u0633\u0648 \u062F \u0634\u0631\u06A9\u062A \u0628\u0631\u06CC\u069A\u0646\u0627\u0644\u06CC\u06A9"],
  issuer_address: ["Your company address", "\u0622\u062F\u0631\u0633 \u0634\u0631\u06A9\u062A \u0634\u0645\u0627", "\u0633\u062A\u0627\u0633\u0648 \u062F \u0634\u0631\u06A9\u062A \u067E\u062A\u0647"],
  issuer: ["Company details for invoice", "\u0645\u0634\u062E\u0635\u0627\u062A \u0634\u0631\u06A9\u062A \u0628\u0631\u0627\u06CC \u0628\u0644", "\u062F \u0628\u0644 \u0644\u067E\u0627\u0631\u0647 \u062F \u0634\u0631\u06A9\u062A \u0645\u0639\u0644\u0648\u0645\u0627\u062A"],
  signature: ["Authorized signature", "\u0627\u0645\u0636\u0627\u06CC \u0634\u062E\u0635 \u0628\u0627\u0635\u0644\u0627\u062D\u06CC\u062A", "\u062F \u0628\u0627\u0635\u0644\u0627\u062D\u06CC\u062A\u0647 \u06A9\u0633 \u0644\u0627\u0633\u0644\u06CC\u06A9"],
  save: ["Save sale & generate invoice", "\u0630\u062E\u06CC\u0631\u0647 \u0641\u0631\u0648\u0634 \u0648 \u062A\u0648\u0644\u06CC\u062F \u0628\u0644", "\u067E\u0644\u0648\u0631\u0646\u0647 \u062E\u0648\u0646\u062F\u064A \u0627\u0648 \u0628\u0644 \u062C\u0648\u0693 \u06A9\u0693\u0626"],
  cancel: ["Cancel", "\u0644\u063A\u0648", "\u0644\u063A\u0648\u0647"],
  print: ["Print / Save PDF", "\u0686\u0627\u067E / \u0630\u062E\u06CC\u0631\u0647 PDF", "\u0686\u0627\u067E / PDF \u062E\u0648\u0646\u062F\u064A \u06A9\u0693\u0626"],
  close: ["Close", "\u0628\u0633\u062A\u0646", "\u062A\u0693\u0644"],
  select: ["Select available device", "\u062F\u0633\u062A\u06AF\u0627\u0647 \u0645\u0648\u062C\u0648\u062F \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F", "\u0634\u062A\u0647 \u0648\u0633\u06CC\u0644\u0647 \u0648\u067C\u0627\u06A9\u0626"],
  available: ["Available", "\u0645\u0648\u062C\u0648\u062F", "\u0634\u062A\u0647"],
  automatic: ["Generated automatically when saved", "\u0647\u0646\u06AF\u0627\u0645 \u0630\u062E\u06CC\u0631\u0647 \u062E\u0648\u062F\u06A9\u0627\u0631 \u062A\u0648\u0644\u06CC\u062F \u0645\u06CC\u200C\u0634\u0648\u062F", "\u062F \u062E\u0648\u0646\u062F\u064A \u06A9\u0648\u0644\u0648 \u067E\u0631 \u0645\u0647\u0627\u0644 \u062C\u0648\u0693\u06D0\u0696\u064A"],
  empty: ["No sales found.", "\u0641\u0631\u0648\u0634 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F.", "\u067E\u0644\u0648\u0631\u0646\u0647 \u0648\u0646\u0647 \u0645\u0648\u0646\u062F\u0644 \u0634\u0648\u0647."],
  search: ["Search sales", "\u062C\u0633\u062A\u062C\u0648\u06CC \u0641\u0631\u0648\u0634\u0627\u062A", "\u067E\u0644\u0648\u0631\u0646\u06D0 \u0648\u0644\u067C\u0648\u0626"],
  insufficient: ["This device does not have enough available stock. Refresh and check the quantity.", "\u0645\u0648\u062C\u0648\u062F\u06CC \u0627\u06CC\u0646 \u062F\u0633\u062A\u06AF\u0627\u0647 \u06A9\u0627\u0641\u06CC \u0646\u06CC\u0633\u062A. \u0635\u0641\u062D\u0647 \u0648 \u062A\u0639\u062F\u0627\u062F \u0631\u0627 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F.", "\u062F \u062F\u06D0 \u0648\u0633\u06CC\u0644\u06D0 \u0645\u0648\u062C\u0648\u062F\u064A \u0628\u0633\u0646\u0647 \u0646\u0647 \u06A9\u0648\u064A. \u067E\u0627\u06BC\u0647 \u062A\u0627\u0632\u0647 \u0627\u0648 \u0634\u0645\u06D0\u0631 \u0648\u06AB\u0648\u0631\u0626."],
  loading: ["Loading\u2026", "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC\u2026", "\u0628\u0627\u0631\u06D0\u0696\u064A\u2026"],
  buyer: ["Bill to", "\u062E\u0631\u06CC\u062F\u0627\u0631", "\u067E\u06D0\u0631\u0648\u062F\u0648\u0646\u06A9\u06CC"],
  sold: ["Sold", "\u0641\u0631\u0648\u062E\u062A\u0647\u200C\u0634\u062F\u0647", "\u067E\u0644\u0648\u0631\u0644 \u0634\u0648\u064A"],
  invalid: ["Complete the required fields and check quantity and price.", "\u0641\u06CC\u0644\u062F\u0647\u0627\u06CC \u0636\u0631\u0648\u0631\u06CC\u060C \u062A\u0639\u062F\u0627\u062F \u0648 \u0642\u06CC\u0645\u062A \u0631\u0627 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F.", "\u0627\u0693\u06CC\u0646 \u0645\u0639\u0644\u0648\u0645\u0627\u062A\u060C \u0634\u0645\u06D0\u0631 \u0627\u0648 \u0628\u06CC\u0647 \u0648\u06AB\u0648\u0631\u0626."]
};
var salesText = (language) => Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, v[{ en: 0, fa: 1, ps: 2 }[language] ?? 0]]));

// src/features/sales/SalesPage.jsx
import { jsx, jsxs } from "react/jsx-runtime";
var buyerFields = ["customer_name", "company_name", "phone_number", "email", "address"];
var issuerFields = ["issuer_name", "issuer_phone", "issuer_email", "issuer_address"];
var number = (v) => Number(v || 0).toLocaleString(void 0, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
var invoiceCss = `body{margin:0;color:#14243d;font-family:Arial,sans-serif}*{box-sizing:border-box}.invoice{background:white;padding:42px;max-width:850px;margin:auto}.invoice header{border-bottom:5px solid #ff7913;display:flex;justify-content:space-between;gap:24px;padding-bottom:24px}.invoice h1{font-size:32px;margin:0 0 12px}.invoice h2{font-size:21px;margin:0 0 12px}.invoice p{line-height:1.6;margin:4px 0;overflow-wrap:anywhere}.invoice .muted{color:#64748b}.invoice .buyer{padding:26px 0}.invoice table{border-collapse:collapse;width:100%;margin:20px 0}.invoice th{background:#14243d;color:white;text-align:start;padding:14px}.invoice td{border-bottom:1px solid #e2e8f0;padding:16px 14px}.invoice .total{text-align:end;padding:20px;background:#fff3e8;font-size:22px;font-weight:bold}.invoice footer{margin-top:70px;border-top:1px solid #cbd5e1;padding-top:18px}.invoice .signature{width:240px;border-top:1px solid #14243d;padding-top:10px;margin:60px 0 35px}.invoice .contacts{font-size:12px;color:#64748b}@page{size:A4;margin:10mm}@media print{.invoice{padding:12px;max-width:none}tr,footer{break-inside:avoid}}`;
function SaleInvoice({ sale, language }) {
  const s = salesText(language);
  return /* @__PURE__ */ jsxs("article", { className: "invoice", dir: language === "en" ? "ltr" : "rtl", children: [
    /* @__PURE__ */ jsxs("header", { children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { children: sale.issuer_name }),
        /* @__PURE__ */ jsx("p", { className: "muted", children: sale.issuer_address }),
        /* @__PURE__ */ jsx("p", { dir: "ltr", children: sale.issuer_phone }),
        /* @__PURE__ */ jsx("p", { children: sale.issuer_email })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h2", { children: s.invoice }),
        /* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("b", { children: sale.invoice_number }) }),
        /* @__PURE__ */ jsxs("p", { children: [
          s.sale_date,
          ": ",
          sale.sale_date
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "buyer", children: [
      /* @__PURE__ */ jsx("h2", { children: s.buyer }),
      /* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("b", { children: sale.customer_name }) }),
      /* @__PURE__ */ jsx("p", { children: sale.company_name }),
      /* @__PURE__ */ jsx("p", { children: sale.address }),
      /* @__PURE__ */ jsx("p", { children: sale.phone_number }),
      /* @__PURE__ */ jsx("p", { children: sale.email })
    ] }),
    /* @__PURE__ */ jsxs("table", { children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: ["product_name", "quantity", "unit_price", "subtotal"].map((k) => /* @__PURE__ */ jsx("th", { children: s[k] }, k)) }) }),
      /* @__PURE__ */ jsx("tbody", { children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsxs("td", { children: [
          sale.product_name,
          /* @__PURE__ */ jsxs("p", { className: "muted", children: [
            "IMEI: ",
            sale.device_imei
          ] })
        ] }),
        /* @__PURE__ */ jsx("td", { children: sale.quantity }),
        /* @__PURE__ */ jsx("td", { children: number(sale.unit_price) }),
        /* @__PURE__ */ jsx("td", { children: number(sale.subtotal) })
      ] }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "total", children: [
      s.subtotal,
      ": ",
      number(sale.subtotal)
    ] }),
    /* @__PURE__ */ jsxs("footer", { children: [
      /* @__PURE__ */ jsx("div", { className: "signature", children: s.signature }),
      /* @__PURE__ */ jsxs("p", { className: "contacts", children: [
        sale.issuer_name,
        " \xB7 ",
        sale.issuer_phone,
        " \xB7 ",
        sale.issuer_email
      ] }),
      /* @__PURE__ */ jsx("p", { className: "contacts", children: sale.issuer_address })
    ] })
  ] });
}
function printInvoice(sale, language) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;left:-10000px;top:0;width:900px;height:1100px;";
  document.body.appendChild(frame);
  frame.onload = () => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 6e4);
  };
  frame.srcdoc = '<!doctype html><html lang="' + language + '"><head><meta charset="utf-8"><title>' + sale.invoice_number + "</title><style>" + invoiceCss + "</style></head><body>" + renderToStaticMarkup(/* @__PURE__ */ jsx(SaleInvoice, { sale, language })) + "</body></html>";
}
function SalesPage({ t }) {
  const s = salesText(t.language), [sales, setSales] = useState([]), [stock, setStock] = useState([]), [assignments, setAssignments] = useState([]), [form, setForm] = useState({ quantity: 1, unit_price: "" }), [open, setOpen] = useState(false), [invoice, setInvoice] = useState(null), [search, setSearch] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
  const lock = useRef(false);
  async function load() {
    setLoading(true);
    const result = await Promise.all(["sales", "inventory_stock", "branch_device_assignments", "technician_device_assignments"].map((table) => allRows(supabase.from(table).select("*"))));
    const failed = result.find((r) => r.error);
    if (failed) setError(failed.error.message);
    else {
      setSales(result[0].data.sort((a, b) => b.created_at.localeCompare(a.created_at)));
      setStock(result[1].data);
      setAssignments([...result[2].data, ...result[3].data].map((r) => ({ ...r, kind: "device" })));
    }
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);
  const available = stockBalances(stock, assignments, sales).filter((r) => r.kind === "device" && r.available > 0), selected = available.find((r) => r.device_imei === form.device_imei);
  function newSale() {
    const latest = sales[0] || {};
    setForm({ quantity: 1, unit_price: "", ...Object.fromEntries(issuerFields.map((k) => [k, latest[k] || ""])) });
    setOpen(true);
    setError("");
  }
  async function save(e) {
    e.preventDefault();
    if (lock.current) return;
    if (!selected || Number(form.quantity) > selected.available) return setError(s.insufficient);
    if (!Number.isSafeInteger(Number(form.quantity)) || Number(form.quantity) !== 1 || !Number.isFinite(Number(form.unit_price)) || Number(form.unit_price) < 0) return setError(s.invalid);
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const payload = { ...Object.fromEntries([...buyerFields, ...issuerFields].map((k) => [k, String(form[k] || "").trim()])), device_imei: form.device_imei, quantity: Number(form.quantity), unit_price: Number(form.unit_price) };
      const { data, error: error2 } = await supabase.from("sales").insert(payload).select().single();
      if (error2) throw error2;
      setInvoice(data);
      setOpen(false);
      await load();
    } catch (e2) {
      setError(e2.message.includes("INSUFFICIENT_DEVICE_STOCK") ? s.insufficient : e2.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const visible = sales.filter((r) => [r.invoice_number, r.customer_name, r.company_name, r.product_name, r.device_imei].join(" ").toLowerCase().includes(search.toLowerCase()));
  return /* @__PURE__ */ jsxs("section", { children: [
    /* @__PURE__ */ jsxs("div", { className: "mb-6 flex flex-wrap items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsx("h1", { className: "text-3xl font-bold", children: s.sales }),
      /* @__PURE__ */ jsxs("button", { className: "primary-button", disabled: loading, onClick: newSale, children: [
        /* @__PURE__ */ jsx(Plus, { size: 18 }),
        s.add
      ] })
    ] }),
    error && /* @__PURE__ */ jsx("p", { role: "alert", className: "mb-4 rounded-xl bg-red-50 p-4 text-red-700", children: error }),
    open && /* @__PURE__ */ jsxs("form", { onSubmit: save, className: "mb-6 rounded-2xl bg-white p-6 shadow-card", children: [
      /* @__PURE__ */ jsx("h2", { className: "text-xl font-bold", children: s.add }),
      /* @__PURE__ */ jsxs("p", { className: "my-4 text-sm text-brand-slate", children: [
        s.invoice_number,
        ": ",
        s.automatic
      ] }),
      /* @__PURE__ */ jsx("div", { className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3", children: buyerFields.map((k) => /* @__PURE__ */ jsxs("label", { className: "text-sm font-semibold", children: [
        s[k],
        /* @__PURE__ */ jsx("input", { required: ["customer_name", "phone_number"].includes(k), type: k === "email" ? "email" : k === "phone_number" ? "tel" : "text", className: "input mt-2 px-3", value: form[k] || "", onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
      ] }, k)) }),
      /* @__PURE__ */ jsxs("div", { className: "mt-6 grid gap-4 sm:grid-cols-3", children: [
        /* @__PURE__ */ jsxs("label", { className: "text-sm font-semibold", children: [
          s.product_name,
          /* @__PURE__ */ jsxs("select", { required: true, className: "input mt-2 px-3", value: form.device_imei || "", onChange: (e) => setForm({ ...form, device_imei: e.target.value }), children: [
            /* @__PURE__ */ jsx("option", { value: "", children: s.select }),
            available.map((r) => /* @__PURE__ */ jsxs("option", { value: r.device_imei, children: [
              r.device_brand,
              " ",
              r.device_model,
              " \xB7 ",
              r.device_imei,
              " \xB7 ",
              s.available,
              ": ",
              r.available
            ] }, r.device_imei))
          ] })
        ] }),
        ["quantity", "unit_price"].map((k) => /* @__PURE__ */ jsxs("label", { className: "text-sm font-semibold", children: [
          s[k],
          /* @__PURE__ */ jsx("input", { required: true, type: "number", className: "input mt-2 px-3", min: k === "quantity" ? 1 : 0, readOnly: k === "quantity", max: k === "quantity" ? 1 : void 0, step: k === "quantity" ? 1 : 0.01, value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
        ] }, k))
      ] }),
      /* @__PURE__ */ jsxs("p", { className: "my-5 rounded-xl bg-orange-50 p-4 text-xl font-bold", children: [
        s.subtotal,
        ": ",
        number(Number(form.quantity) * Number(form.unit_price))
      ] }),
      /* @__PURE__ */ jsx("h3", { className: "mb-4 border-t pt-5 font-bold", children: s.issuer }),
      /* @__PURE__ */ jsx("div", { className: "grid gap-4 sm:grid-cols-2", children: issuerFields.map((k) => /* @__PURE__ */ jsxs("label", { className: "text-sm font-semibold", children: [
        s[k],
        /* @__PURE__ */ jsx("input", { required: k !== "issuer_email", type: k === "issuer_email" ? "email" : "text", className: "input mt-2 px-3", value: form[k] || "", onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
      ] }, k)) }),
      /* @__PURE__ */ jsxs("div", { className: "mt-6 flex gap-3", children: [
        /* @__PURE__ */ jsx("button", { className: "primary-button", disabled: busy || loading, children: busy ? s.loading : s.save }),
        /* @__PURE__ */ jsx("button", { type: "button", className: "secondary-button", disabled: busy, onClick: () => setOpen(false), children: s.cancel })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "overflow-hidden rounded-2xl bg-white shadow-card", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap justify-between gap-3 p-5", children: [
        /* @__PURE__ */ jsxs("h2", { className: "text-xl font-bold", children: [
          s.list,
          " (",
          visible.length,
          ")"
        ] }),
        /* @__PURE__ */ jsx("input", { "aria-label": s.search, placeholder: s.search, className: "input max-w-xs px-3", value: search, onChange: (e) => setSearch(e.target.value) })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-sm", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: ["invoice_number", "sale_date", "customer_name", "product_name", "quantity", "subtotal", "invoice"].map((k) => /* @__PURE__ */ jsx("th", { className: "p-4 text-start", children: s[k] }, k)) }) }),
        /* @__PURE__ */ jsx("tbody", { children: visible.map((r) => /* @__PURE__ */ jsxs("tr", { className: "border-t", children: [
          ["invoice_number", "sale_date", "customer_name", "product_name", "quantity", "subtotal"].map((k) => /* @__PURE__ */ jsx("td", { className: "p-4", children: k === "subtotal" ? number(r[k]) : r[k] }, k)),
          /* @__PURE__ */ jsx("td", { className: "p-4", children: /* @__PURE__ */ jsxs("button", { className: "secondary-button", onClick: () => setInvoice(r), children: [
            /* @__PURE__ */ jsx(FileText, { size: 16 }),
            s.invoice
          ] }) })
        ] }, r.id)) })
      ] }) }),
      !visible.length && /* @__PURE__ */ jsx("p", { className: "p-10 text-center text-brand-slate", children: loading ? s.loading : s.empty })
    ] }),
    invoice && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 p-4", role: "dialog", "aria-modal": "true", "aria-label": s.invoice, children: /* @__PURE__ */ jsxs("div", { className: "mx-auto max-w-4xl", children: [
      /* @__PURE__ */ jsxs("div", { className: "sticky top-0 flex justify-end gap-3 rounded-t-xl bg-white p-4", children: [
        /* @__PURE__ */ jsxs("button", { className: "primary-button", onClick: () => printInvoice(invoice, t.language), children: [
          /* @__PURE__ */ jsx(Printer, { size: 17 }),
          s.print
        ] }),
        /* @__PURE__ */ jsxs("button", { className: "secondary-button", onClick: () => setInvoice(null), children: [
          /* @__PURE__ */ jsx(X, { size: 17 }),
          s.close
        ] })
      ] }),
      /* @__PURE__ */ jsx("style", { children: invoiceCss }),
      /* @__PURE__ */ jsx(SaleInvoice, { sale: invoice, language: t.language })
    ] }) })
  ] });
}
export {
  SaleInvoice,
  SalesPage as default,
  invoiceCss
};
