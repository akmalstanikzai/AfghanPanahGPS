// <define:import.meta.env>
var define_import_meta_env_default = {};

// src/features/reporting/MinistryEditor.jsx
import { useState } from "react";

// src/lib/ministry.js
function ministryBranchId(contract, technicians = []) {
  const d = contract.contract_data || {};
  return contract.branch_id || d.branch_id || technicians.find((t) => t.id === (contract.technician_id || d.technician_id))?.branch_id || "main";
}
var persian = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
function solarParts(date) {
  return Object.fromEntries(persian.formatToParts(/* @__PURE__ */ new Date(date + "T12:00:00Z")).filter((p) => ["year", "month", "day"].includes(p.type)).map((p) => [p.type, Number(p.value)]));
}
function solarDate(date) {
  const p = solarParts(date);
  return `${p.year}/${String(p.month).padStart(2, "0")}/${String(p.day).padStart(2, "0")}`;
}
var shift = (date, n) => new Date(Date.parse(date + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
function ministryRange(anchor, period) {
  let start = anchor, end = anchor;
  if (period === "weekly") {
    const weekday = (/* @__PURE__ */ new Date(anchor + "T12:00:00Z")).getUTCDay();
    start = shift(anchor, -((weekday + 1) % 7));
    end = shift(start, 5);
  } else if (["monthly", "yearly"].includes(period)) {
    const p = solarParts(anchor), same = (d) => {
      const q = solarParts(d);
      return q.year === p.year && (period === "yearly" || q.month === p.month);
    };
    while (same(shift(start, -1))) start = shift(start, -1);
    while (same(shift(end, 1))) end = shift(end, 1);
  }
  return { start, end };
}
var ministryColumns = ["number", "vehicle", "plate", "plateIssue", "sim", "company", "province", "new", "renewal", "engineer", "phone"];
var normalizeVehicleText = (value) => String(value || "").normalize("NFKC").replace(/[يى]/g, "\u06CC").replace(/ك/g, "\u06A9").replace(/[\u0640\u064b-\u065f\u0670\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/[\u200c\u200d]/g, " ").replace(/[۰-۹]/g, (c) => String("\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9".indexOf(c))).replace(/[٠-٩]/g, (c) => String("\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669".indexOf(c))).trim().toLowerCase();
function vehicleCategory(value) {
  const v = normalizeVehicleText(value);
  if (/تکسی|تاکسی|taxi/.test(v)) return "taxi";
  if (/شخصی|private/.test(v)) return "private";
  if (/لاری|لارۍ|truck|lorry|باربری|اکتروز|اکتروس|actros|ترانگو|trago/.test(v) || v === "\u0644") return "truck";
  if (/هایس|هايس|hiace/.test(v)) return "hiace";
  if (/کاستر|کوسټر|coaster/.test(v)) return "coaster";
  if (/(?:^|[^0-9])(?:580|404)(?:$|[^0-9])/.test(v)) return "bus";
  if (/بس|bus/.test(v) || v === "\u0628") return "regularBus";
  return "other";
}
function ministryTotals(rows) {
  const categoryOf = (r) => r.category === "regularBus" ? "other" : r.category;
  return ["bus", "truck", "coaster", "hiace", "taxi", "private", "other"].map((category) => ({ category, new: rows.filter((r) => categoryOf(r) === category && !r.renewal).length, renewal: rows.filter((r) => categoryOf(r) === category && r.renewal).length })).filter((r) => !["taxi", "private", "other"].includes(r.category) || r.new + r.renewal > 0);
}
function ministryContractVehicle(data) {
  const plate = normalizeVehicleText(data.plate_issue);
  const tokens = plate.match(/[\p{L}\p{N}]+/gu) || [];
  const specific = tokens.find((v) => /^(تکسی|تاکسی|شخصی|هایس|کاستر|کوسټر|404|580)$/u.test(v));
  const declared = specific || tokens.find((v) => /^(بس|لاری|ب|ل)$/u.test(v)) || "";
  const plateCategory = vehicleCategory(declared), modelCategory = vehicleCategory(data.vehicle_type);
  const resolved = ["taxi", "private"].includes(plateCategory) ? plateCategory : modelCategory !== "other" ? modelCategory : plateCategory;
  const category = resolved === "regularBus" ? "other" : resolved;
  return { vehicle: ministryVehicle(declared || data.vehicle_type, resolved), category };
}
function buildMinistryReport(filters, data) {
  const f = { ...filters, allTime: false, ministryPeriod: filters.ministryPeriod || "custom" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.start || "") || !/^\d{4}-\d{2}-\d{2}$/.test(f.end || "") || !Number.isFinite(Date.parse(f.start)) || !Number.isFinite(Date.parse(f.end)) || new Date(f.start).toISOString().slice(0, 10) !== f.start || new Date(f.end).toISOString().slice(0, 10) !== f.end || f.start > f.end) throw new Error("invalid");
  const { contracts = [], branches = [], technicians = [], companies = [] } = data;
  const rows = contracts.filter((c) => c.finance_active !== false && c.starts_on >= f.start && c.starts_on <= f.end && (!f.branchId || ministryBranchId(c, technicians) === f.branchId) && (!f.term || Number(c.contract_term_months) === Number(f.term))).sort((a, b) => a.starts_on.localeCompare(b.starts_on) || String(a.contract_number).localeCompare(String(b.contract_number))).map((c, i) => {
    const d = c.contract_data || {}, tech = technicians.find((t) => t.id === (c.technician_id || d.technician_id)), branch = branches.find((b) => b.id === ministryBranchId(c, technicians));
    return { number: i + 1, contract: c.contract_number, date: c.starts_on, ...ministryContractVehicle(d), plate: d.plate_number || "", plateIssue: ministryProvince(d.plate_issue), sim: d.sim_number || "", company: companies.find((x) => x.id === (c.transportation_company_id || d.transportation_company_id))?.name || d.company_name || "", province: branch?.branch_location || d.install_address || tech?.assigned_location || "", renewal: c.contract_operation === "update" || d.contract_type === "renewal" || d.history_action === "renewal", engineer: tech?.full_name || d.technician_name || "", phone: tech?.phone_number || d.technician_phone || "" };
  });
  return { kind: "ministry", templateVersion: 1, filters: f, generatedAt: (/* @__PURE__ */ new Date()).toISOString(), ministry: { companyName: f.ministryCompany || "\u0634\u0631\u06A9\u062A \u062E\u062F\u0645\u0627\u062A \u0631\u062F\u06CC\u0627\u0628\u06CC \u0627\u0641\u063A\u0627\u0646 \u067E\u0646\u0627\u0647", representative: f.ministryRepresentative || "", phone: f.ministryPhone || "", rows }, summary: [], notes: [], sections: [] };
}
function ministryVehicle(value, category) {
  const text = String(value || "").replace(/[۰-۹]/g, (c) => String("\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9".indexOf(c))).replace(/ي/g, "\u06CC").trim();
  const resolved = category && category !== "other" ? category : vehicleCategory(text);
  return { taxi: "\u062A\u06A9\u0633\u06CC", private: "\u0634\u062E\u0635\u06CC", hiace: "\u0644", coaster: "\u0628", bus: "\u0628", regularBus: "\u0628", truck: "\u0644" }[resolved] || text;
}
function ministryProvince(value) {
  const text = String(value || "").replace(/ي/g, "\u06CC").replace(/ك/g, "\u06A9").replace(/[\u200c\u200d]/g, " ").trim();
  const provinces = ["\u06A9\u0627\u0628\u0644", "\u0647\u0631\u0627\u062A", "\u0641\u0631\u0627\u0647", "\u0628\u0644\u062E", "\u0642\u0646\u062F\u0647\u0627\u0631", "\u06A9\u0646\u062F\u0647\u0627\u0631", "\u0646\u0646\u06AF\u0631\u0647\u0627\u0631", "\u0644\u063A\u0645\u0627\u0646", "\u06A9\u0646\u0631", "\u0646\u0648\u0631\u0633\u062A\u0627\u0646", "\u0628\u062F\u062E\u0634\u0627\u0646", "\u062A\u062E\u0627\u0631", "\u06A9\u0646\u062F\u0632", "\u0628\u063A\u0644\u0627\u0646", "\u0633\u0645\u0646\u06AF\u0627\u0646", "\u0633\u0631\u067E\u0644", "\u062C\u0648\u0632\u062C\u0627\u0646", "\u0641\u0627\u0631\u06CC\u0627\u0628", "\u0628\u0627\u062F\u063A\u06CC\u0633", "\u063A\u0648\u0631", "\u0628\u0627\u0645\u06CC\u0627\u0646", "\u062F\u0627\u06CC\u06A9\u0646\u062F\u06CC", "\u0627\u0631\u0632\u06AF\u0627\u0646", "\u0632\u0627\u0628\u0644", "\u063A\u0632\u0646\u06CC", "\u067E\u06A9\u062A\u06CC\u0627", "\u067E\u06A9\u062A\u06CC\u06A9\u0627", "\u062E\u0648\u0633\u062A", "\u0644\u0648\u06AF\u0631", "\u0648\u0631\u062F\u06A9", "\u067E\u0631\u0648\u0627\u0646", "\u06A9\u0627\u067E\u06CC\u0633\u0627", "\u067E\u0646\u062C\u0634\u06CC\u0631", "\u0646\u06CC\u0645\u0631\u0648\u0632", "\u0647\u0644\u0645\u0646\u062F"];
  return provinces.find((p) => text.includes(p)) || text.replace(/^(?:[لپت]\s*[.،:\-]?\s+|ولایت\s+)/, "").replace(/[^\p{L}\s]/gu, "").trim();
}

// src/lib/ministryText.js
var labels = {
  taxi: ["Taxi", "\u062A\u06A9\u0633\u06CC", "\u067C\u06A9\u0633\u064A"],
  private: ["Private car", "\u0634\u062E\u0635\u06CC", "\u0634\u062E\u0635\u064A"],
  edit: ["Edit report", "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u06AF\u0632\u0627\u0631\u0634", "\u0631\u0627\u067E\u0648\u0631 \u0633\u0645 \u06A9\u0693\u0626"],
  update: ["Update report preview", "\u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u067E\u06CC\u0634\u200C\u0646\u0645\u0627\u06CC\u0634 \u06AF\u0632\u0627\u0631\u0634", "\u062F \u0631\u0627\u067E\u0648\u0631 \u0645\u062E\u06A9\u062A\u0646\u0647 \u062A\u0627\u0632\u0647 \u06A9\u0693\u0626"],
  cancelEdit: ["Cancel changes", "\u0644\u063A\u0648 \u062A\u063A\u06CC\u06CC\u0631\u0627\u062A", "\u0628\u062F\u0644\u0648\u0646\u0648\u0646\u0647 \u0644\u063A\u0648\u0647 \u06A9\u0693\u0626"],
  editHelp: ["Edit any column below, update the preview, then save the revised report. Original system records stay unchanged.", "\u0647\u0631 \u0633\u062A\u0648\u0646 \u0631\u0627 \u0648\u06CC\u0631\u0627\u06CC\u0634 \u06A9\u0646\u06CC\u062F\u060C \u067E\u06CC\u0634\u200C\u0646\u0645\u0627\u06CC\u0634 \u0631\u0627 \u0628\u0647\u200C\u0631\u0648\u0632 \u06A9\u0631\u062F\u0647 \u0648 \u06AF\u0632\u0627\u0631\u0634 \u0627\u0635\u0644\u0627\u062D\u200C\u0634\u062F\u0647 \u0631\u0627 \u0630\u062E\u06CC\u0631\u0647 \u06A9\u0646\u06CC\u062F. \u062B\u0628\u062A\u200C\u0647\u0627\u06CC \u0627\u0635\u0644\u06CC \u0633\u06CC\u0633\u062A\u0645 \u062A\u063A\u06CC\u06CC\u0631 \u0646\u0645\u06CC\u200C\u06A9\u0646\u0646\u062F.", "\u0644\u0627\u0646\u062F\u06D0 \u0647\u0631 \u0633\u062A\u0648\u0646 \u0633\u0645 \u06A9\u0693\u0626\u060C \u0645\u062E\u06A9\u062A\u0646\u0647 \u062A\u0627\u0632\u0647 \u06A9\u0693\u0626 \u0627\u0648 \u0631\u0627\u067E\u0648\u0631 \u062E\u0648\u0646\u062F\u064A \u06A9\u0693\u0626. \u0627\u0635\u0644\u064A \u062B\u0628\u062A\u0648\u0646\u0647 \u0646\u0647 \u0628\u062F\u0644\u06D0\u0696\u064A."],
  invalidRows: ["Row numbers must be unique positive whole numbers.", "\u0634\u0645\u0627\u0631\u0647 \u0633\u0637\u0631\u0647\u0627 \u0628\u0627\u06CC\u062F \u0627\u0639\u062F\u0627\u062F \u0635\u062D\u06CC\u062D \u0645\u062B\u0628\u062A \u0648 \u06CC\u06A9\u062A\u0627 \u0628\u0627\u0634\u0646\u062F.", "\u062F \u0642\u0637\u0627\u0631 \u0634\u0645\u06D0\u0631\u06D0 \u0628\u0627\u06CC\u062F \u0645\u062B\u0628\u062A\u06D0 \u0627\u0648 \u0628\u06D0 \u0633\u0627\u0631\u064A \u0628\u0634\u067E\u0693\u06D0 \u0634\u0645\u06D0\u0631\u06D0 \u0648\u064A."],
  noMatchingRecords: ["No installations match this branch and date range. Check the selected dates and branch.", "\u0647\u06CC\u0686 \u0646\u0635\u0628\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC \u0648 \u0645\u062D\u062F\u0648\u062F\u0647 \u062A\u0627\u0631\u06CC\u062E \u0645\u0637\u0627\u0628\u0642\u062A \u0646\u062F\u0627\u0631\u062F. \u062A\u0627\u0631\u06CC\u062E \u0648 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC \u0631\u0627 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F.", "\u062F \u062F\u06D0 \u0685\u0627\u0646\u06AB\u06D0 \u0627\u0648 \u0646\u06D0\u067C\u0648 \u0644\u067E\u0627\u0631\u0647 \u0646\u0635\u0628\u0648\u0646\u0647 \u0646\u0634\u062A\u0647. \u067C\u0627\u06A9\u0644 \u0634\u0648\u06D0 \u0646\u06D0\u067C\u06D0 \u0627\u0648 \u0685\u0627\u0646\u06AB\u0647 \u0648\u06AB\u0648\u0631\u0626."],
  ministry: ["Ministry reports", "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627\u06CC \u0648\u0632\u0627\u0631\u062A", "\u062F \u0648\u0632\u0627\u0631\u062A \u0631\u0627\u067E\u0648\u0631\u0648\u0646\u0647"],
  period: ["Reporting period", "\u062F\u0648\u0631\u0647 \u06AF\u0632\u0627\u0631\u0634", "\u062F \u0631\u0627\u067E\u0648\u0631 \u0645\u0648\u062F\u0647"],
  weekly: ["Weekly", "\u0647\u0641\u062A\u06AF\u06CC", "\u0627\u0648\u0648\u0646\u06CC\u0632"],
  monthly: ["Monthly", "\u0645\u0627\u0647\u0627\u0646\u0647", "\u0645\u06CC\u0627\u0634\u062A\u0646\u06CC"],
  yearly: ["Yearly", "\u0633\u0627\u0644\u0627\u0646\u0647", "\u06A9\u0644\u0646\u06CC"],
  custom: ["Custom dates", "\u062A\u0627\u0631\u06CC\u062E \u062F\u0644\u062E\u0648\u0627\u0647", "\u062E\u067E\u0644\u06D0 \u0646\u06D0\u067C\u06D0"],
  anchor: ["Select a date in the period", "\u0627\u0646\u062A\u062E\u0627\u0628 \u06CC\u06A9 \u062A\u0627\u0631\u06CC\u062E \u062F\u0631 \u062F\u0648\u0631\u0647", "\u067E\u0647 \u0645\u0648\u062F\u0647 \u06A9\u06D0 \u06CC\u0648\u0647 \u0646\u06D0\u067C\u0647 \u0648\u067C\u0627\u06A9\u0626"],
  calendarHelp: ["Solar Hijri months and years; weeks run Saturday\u2013Thursday. Date inputs use the Gregorian calendar.", "\u0645\u0627\u0647 \u0648 \u0633\u0627\u0644 \u0647\u062C\u0631\u06CC \u0634\u0645\u0633\u06CC\u061B \u0647\u0641\u062A\u0647 \u0627\u0632 \u0634\u0646\u0628\u0647 \u062A\u0627 \u067E\u0646\u062C\u0634\u0646\u0628\u0647. \u0648\u0631\u0648\u062F\u06CC \u062A\u0627\u0631\u06CC\u062E \u0628\u0647 \u0645\u06CC\u0644\u0627\u062F\u06CC \u0627\u0633\u062A.", "\u0647\u062C\u0631\u064A \u0644\u0645\u0631\u06CC\u0632\u06D0 \u0645\u06CC\u0627\u0634\u062A\u06D0 \u0627\u0648 \u06A9\u0644\u0648\u0646\u0647\u061B \u0627\u0648\u0648\u0646\u06CD \u0644\u0647 \u0634\u0646\u0628\u06D0 \u062A\u0631 \u067E\u0646\u062C\u0634\u0646\u0628\u06D0. \u062F \u0646\u06D0\u067C\u06D0 \u062F\u0627\u062E\u0644\u0648\u0644 \u0645\u06CC\u0644\u0627\u062F\u064A \u062F\u064A."],
  companyName: ["Installing company", "\u0634\u0631\u06A9\u062A \u0646\u0635\u0628\u200C\u06A9\u0646\u0646\u062F\u0647", "\u0646\u0635\u0628 \u06A9\u0648\u0648\u0646\u06A9\u06CC \u0634\u0631\u06A9\u062A"],
  representative: ["Company representative", "\u0645\u0633\u0624\u0648\u0644 \u0634\u0631\u06A9\u062A", "\u062F \u0634\u0631\u06A9\u062A \u0645\u0633\u0624\u0648\u0644"],
  phone: ["Phone number", "\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633", "\u062F \u062A\u0644\u06CC\u0641\u0648\u0646 \u0634\u0645\u06D0\u0631\u0647"],
  review: ["Review report details", "\u0628\u0631\u0631\u0633\u06CC \u062C\u0632\u0626\u06CC\u0627\u062A \u06AF\u0632\u0627\u0631\u0634", "\u062F \u0631\u0627\u067E\u0648\u0631 \u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0648\u06AB\u0648\u0631\u0626"],
  reviewHelp: ["Check installation provinces and vehicle categories before saving. Blank fields indicate missing system data.", "\u0648\u0644\u0627\u06CC\u062A \u0646\u0635\u0628 \u0648 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0648\u0627\u0633\u0637\u0647 \u0631\u0627 \u0642\u0628\u0644 \u0627\u0632 \u0630\u062E\u06CC\u0631\u0647 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F. \u0641\u06CC\u0644\u062F \u062E\u0627\u0644\u06CC \u0628\u0647 \u0645\u0639\u0646\u06CC \u0646\u0628\u0648\u062F \u0645\u0639\u0644\u0648\u0645\u0627\u062A \u062F\u0631 \u0633\u06CC\u0633\u062A\u0645 \u0627\u0633\u062A.", "\u0644\u0647 \u062E\u0648\u0646\u062F\u064A \u06A9\u0648\u0644\u0648 \u0645\u062E\u06A9\u06D0 \u062F \u0646\u0635\u0628 \u0648\u0644\u0627\u06CC\u062A\u0648\u0646\u0647 \u0627\u0648 \u062F \u0648\u0633\u0627\u06CC\u0637\u0648 \u0689\u0648\u0644\u0648\u0646\u0647 \u0648\u06AB\u0648\u0631\u0626. \u062A\u0634 \u0645\u0639\u0644\u0648\u0645\u0627\u062A \u067E\u0647 \u0633\u06CC\u0633\u062A\u0645 \u06A9\u06D0 \u062F \u0645\u0639\u0644\u0648\u0645\u0627\u062A\u0648 \u0646\u0634\u062A\u0648\u0627\u0644\u06CC \u069A\u064A\u064A."],
  number: ["No.", "\u0634\u0645\u0627\u0631\u0647", "\u0634\u0645\u06D0\u0631\u0647"],
  vehicle: ["Vehicle type", "\u0646\u0648\u0639\u06CC\u062A \u0648\u0627\u0633\u0637\u0647", "\u062F \u0648\u0627\u0633\u0637\u06D0 \u0689\u0648\u0644"],
  plate: ["Plate number", "\u0646\u0645\u0628\u0631 \u067E\u0644\u06CC\u062A", "\u062F \u067E\u0644\u06D0\u067C \u0634\u0645\u06D0\u0631\u0647"],
  plateIssue: ["Plate issued in", "\u0645\u062D\u0644 \u0635\u062F\u0648\u0631 \u067E\u0644\u06CC\u062A", "\u062F \u067E\u0644\u06D0\u067C \u062F \u0635\u062F\u0648\u0631 \u0681\u0627\u06CC"],
  sim: ["Installed device SIM number", "\u0634\u0645\u0627\u0631\u0647 \u0633\u06CC\u0645\u06A9\u0627\u0631\u062A \u0622\u0644\u0647 \u0646\u0635\u0628 \u0634\u062F\u0647", "\u062F \u0646\u0635\u0628 \u0634\u0648\u06D0 \u0648\u0633\u06CC\u0644\u06D0 \u0633\u06CC\u0645 \u0634\u0645\u06D0\u0631\u0647"],
  company: ["Transportation company", "\u0646\u0627\u0645 \u0634\u0631\u06A9\u062A \u062A\u0631\u0627\u0646\u0633\u067E\u0648\u0631\u062A\u06CC", "\u062A\u0631\u0627\u0646\u0633\u067E\u0648\u0631\u062A\u064A \u0634\u0631\u06A9\u062A"],
  province: ["Installation province", "\u0645\u062D\u0644 \u0646\u0635\u0628 (\u0648\u0644\u0627\u06CC\u062A)", "\u062F \u0646\u0635\u0628 \u0648\u0644\u0627\u06CC\u062A"],
  contractType: ["Contract type", "\u0646\u0648\u0639 \u0642\u0631\u0627\u0631 \u062F\u0627\u062F", "\u062F \u062A\u0693\u0648\u0646 \u0689\u0648\u0644"],
  new: ["New", "\u062C\u062F\u06CC\u062F", "\u0646\u0648\u06CC"],
  renewal: ["Renewal", "\u062A\u0645\u062F\u06CC\u062F", "\u062A\u0645\u062F\u06CC\u062F"],
  engineerGroup: ["Installing GPS engineer", "\u0645\u0634\u062E\u0635\u0627\u062A \u0627\u0646\u062C\u0646\u06CC\u0631 \u0646\u0635\u0628 \u06A9\u0646\u0646\u062F\u0647(G.P.S)", "\u062F GPS \u0646\u0635\u0628 \u06A9\u0648\u0648\u0646\u06A9\u064A \u0627\u0646\u062C\u0646\u06CC\u0631 \u0645\u0639\u0644\u0648\u0645\u0627\u062A"],
  engineer: ["Name", "\u0627\u0633\u0645", "\u0646\u0648\u0645"],
  total: ["Total", "\u0645\u062C\u0645\u0648\u0639", "\u067C\u0648\u0644"],
  grandTotal: ["Grand total", "\u0645\u062C\u0645\u0648\u0639 \u06A9\u0644", "\u067C\u0648\u0644\u067C\u0627\u0644"],
  representativeGroup: ["Installing company representative", "\u0645\u0634\u062E\u0635\u0627\u062A \u0645\u0633\u0624\u0644 \u0634\u0631\u06A9\u062A \u0646\u0635\u0628 \u06A9\u0646\u0646\u062F\u0647", "\u062F \u0646\u0635\u0628 \u06A9\u0648\u0648\u0646\u06A9\u064A \u0634\u0631\u06A9\u062A \u062F \u0645\u0633\u0624\u0648\u0644 \u0645\u0639\u0644\u0648\u0645\u0627\u062A"],
  signature: ["Stamp and signature", "\u0645\u0647\u0631 \u0648 \u0627\u0645\u0636\u0623", "\u0645\u0647\u0631 \u0627\u0648 \u0644\u0627\u0633\u0644\u06CC\u06A9"],
  bus: ["580\u2013404", "580-404", "580-404"],
  truck: ["Truck", "\u0644\u0627\u0631\u06CC", "\u0644\u0627\u0631\u06CD"],
  coaster: ["Coaster", "\u06A9\u0627\u0633\u062A\u0631", "\u06A9\u0648\u0633\u067C\u0631"],
  hiace: ["Hiace", "\u0647\u0627\u06CC\u0633", "\u0647\u0627\u06CC\u0633"],
  other: ["Other / unclassified", "\u0633\u0627\u06CC\u0631 / \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC\u200C\u0646\u0634\u062F\u0647", "\u0646\u0648\u0631 / \u0646\u0647 \u0648\u06D0\u0634\u0644 \u0634\u0648\u064A"],
  date: ["Date", "\u062A\u0627\u0631\u06CC\u062E", "\u0646\u06D0\u067C\u0647"],
  titleWeekly: ["Weekly GPS installation report across provinces", "\u0631\u0627\u067E\u0648\u0631 \u0647\u0641\u062A\u06AF\u06CC \u0627\u0632 \u0646\u0635\u0628 \u062F\u0633\u062A\u06AF\u0627\u0647(G.P.S) \u062F\u0631 \u0648\u0644\u0627\u06CC\u0627\u062A \u06A9\u0634\u0648\u0631", "\u067E\u0647 \u0648\u0644\u0627\u06CC\u062A\u0648\u0646\u0648 \u06A9\u06D0 \u062F GPS \u0646\u0635\u0628 \u0627\u0648\u0648\u0646\u06CC\u0632 \u0631\u0627\u067E\u0648\u0631"],
  titleMonthly: ["Monthly GPS installation report across provinces", "\u0631\u0627\u067E\u0648\u0631 \u0645\u0627\u0647\u0627\u0646\u0647 \u0627\u0632 \u0646\u0635\u0628 \u062F\u0633\u062A\u06AF\u0627\u0647(G.P.S) \u062F\u0631 \u0648\u0644\u0627\u06CC\u0627\u062A \u06A9\u0634\u0648\u0631", "\u067E\u0647 \u0648\u0644\u0627\u06CC\u062A\u0648\u0646\u0648 \u06A9\u06D0 \u062F GPS \u0646\u0635\u0628 \u0645\u06CC\u0627\u0634\u062A\u0646\u06CC \u0631\u0627\u067E\u0648\u0631"],
  titleYearly: ["Yearly GPS installation report across provinces", "\u0631\u0627\u067E\u0648\u0631 \u0633\u0627\u0644\u0627\u0646\u0647 \u0627\u0632 \u0646\u0635\u0628 \u062F\u0633\u062A\u06AF\u0627\u0647(G.P.S) \u062F\u0631 \u0648\u0644\u0627\u06CC\u0627\u062A \u06A9\u0634\u0648\u0631", "\u067E\u0647 \u0648\u0644\u0627\u06CC\u062A\u0648\u0646\u0648 \u06A9\u06D0 \u062F GPS \u0646\u0635\u0628 \u06A9\u0644\u0646\u06CC \u0631\u0627\u067E\u0648\u0631"],
  titleCustom: ["GPS installation report across provinces", "\u0631\u0627\u067E\u0648\u0631 \u0627\u0632 \u0646\u0635\u0628 \u062F\u0633\u062A\u06AF\u0627\u0647(G.P.S) \u062F\u0631 \u0648\u0644\u0627\u06CC\u0627\u062A \u06A9\u0634\u0648\u0631", "\u067E\u0647 \u0648\u0644\u0627\u06CC\u062A\u0648\u0646\u0648 \u06A9\u06D0 \u062F GPS \u0646\u0635\u0628 \u0631\u0627\u067E\u0648\u0631"],
  category: ["Summary category", "\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u062E\u0644\u0627\u0635\u0647", "\u062F \u0644\u0646\u0689\u06CC\u0632 \u0689\u0644\u0647"]
};
var ministryText = (language) => Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, v[{ en: 0, fa: 1, ps: 2 }[language] ?? 0]]));
var ministryTitle = (t, period) => t[{ weekly: "titleWeekly", monthly: "titleMonthly", yearly: "titleYearly", custom: "titleCustom" }[period] || "titleCustom"];

// src/lib/ministryEdits.js
function reviseMinistryReport(report, ministry, sourceId = null, now = (/* @__PURE__ */ new Date()).toISOString()) {
  const numbers = /* @__PURE__ */ new Set();
  for (const row of ministry.rows) {
    const number = Number(row.number);
    if (!Number.isSafeInteger(number) || number < 1 || numbers.has(number)) throw new Error("invalidRows");
    numbers.add(number);
  }
  return {
    ...structuredClone(report),
    generatedAt: now,
    revisedFrom: sourceId || report.revisedFrom || null,
    revision: Number(report.revision || 0) + 1,
    filters: { ...report.filters, ministryCompany: ministry.companyName, ministryRepresentative: ministry.representative, ministryPhone: ministry.phone },
    ministry: { ...structuredClone(ministry), rows: ministry.rows.map((row) => ({ ...row, number: Number(row.number) })) }
  };
}

// src/features/reporting/MinistryEditor.jsx
import { jsx, jsxs } from "react/jsx-runtime";
function MinistryEditor({ report, language, sourceId, onUpdate, disabled }) {
  const t = ministryText(language), [draft, setDraft] = useState(null), [error, setError] = useState("");
  const change = (index, key, value) => setDraft((current) => ({ ...current, rows: current.rows.map((row, i) => i === index ? { ...row, [key]: value, ...key === "vehicle" ? { category: vehicleCategory(value) === "regularBus" ? "other" : vehicleCategory(value) } : {} } : row) }));
  if (!draft) return /* @__PURE__ */ jsx("div", { className: "border-b p-4", children: /* @__PURE__ */ jsx("button", { disabled, className: "secondary-button", onClick: () => {
    setDraft(structuredClone(report.ministry));
    setError("");
  }, children: t.edit }) });
  return /* @__PURE__ */ jsxs("div", { className: "border-b p-4", children: [
    /* @__PURE__ */ jsx("h3", { className: "text-lg font-bold", children: t.edit }),
    /* @__PURE__ */ jsx("p", { className: "my-3 text-sm text-brand-slate", children: t.editHelp }),
    error && /* @__PURE__ */ jsx("p", { role: "alert", className: "mb-3 text-red-700", children: t[error] }),
    /* @__PURE__ */ jsx("div", { className: "mb-4 grid gap-3 sm:grid-cols-3", children: ["companyName", "representative", "phone"].map((key) => /* @__PURE__ */ jsxs("label", { className: "text-sm font-semibold", children: [
      t[key],
      /* @__PURE__ */ jsx("input", { className: "input mt-2 px-3", value: draft[key] || "", onChange: (e) => setDraft({ ...draft, [key]: e.target.value }) })
    ] }, key)) }),
    /* @__PURE__ */ jsx("div", { className: "max-h-[32rem] overflow-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "sticky top-0 bg-slate-100", children: /* @__PURE__ */ jsx("tr", { children: [...ministryColumns, "category"].map((key) => /* @__PURE__ */ jsx("th", { className: "p-3 text-start", children: t[key] }, key)) }) }),
      /* @__PURE__ */ jsx("tbody", { children: draft.rows.map((row, index) => /* @__PURE__ */ jsx("tr", { children: [...ministryColumns, "category"].map((key) => /* @__PURE__ */ jsx("td", { className: "border-b p-1", children: ["new", "renewal"].includes(key) ? /* @__PURE__ */ jsx("input", { type: "radio", name: "contract-type-" + index, "aria-label": t[key] + " " + row.number, checked: key === "renewal" ? !!row.renewal : !row.renewal, onChange: () => change(index, "renewal", key === "renewal") }) : key === "category" ? /* @__PURE__ */ jsx("select", { className: "input min-w-36 px-2", "aria-label": t.category, value: row.category === "regularBus" ? "other" : row.category, onChange: (e) => change(index, key, e.target.value), children: ["bus", "truck", "coaster", "hiace", "taxi", "private", "other"].map((k) => /* @__PURE__ */ jsx("option", { value: k, children: t[k] }, k)) }) : /* @__PURE__ */ jsx("input", { className: "input px-2 " + (key === "number" ? "w-20" : "min-w-36"), "aria-label": t[key] + " " + (index + 1), type: key === "number" ? "number" : "text", min: key === "number" ? 1 : void 0, step: key === "number" ? 1 : void 0, value: row[key] ?? "", onChange: (e) => change(index, key, e.target.value) }) }, key)) }, index)) })
    ] }) }),
    /* @__PURE__ */ jsxs("div", { className: "mt-4 flex gap-3", children: [
      /* @__PURE__ */ jsx("button", { disabled, className: "primary-button", onClick: () => {
        try {
          onUpdate(reviseMinistryReport(report, draft, sourceId));
          setDraft(null);
        } catch (e) {
          setError(e.message);
        }
      }, children: t.update }),
      /* @__PURE__ */ jsx("button", { className: "secondary-button", onClick: () => {
        setDraft(null);
        setError("");
      }, children: t.cancelEdit })
    ] })
  ] });
}

// src/lib/ministryTemplate.json
var ministryTemplate_default = {
  A32: "\u0646\u0648\u062A: \u0627\u0632 \u0634\u0631\u06A9\u062A \u0647\u0627\u06CC \u0645\u062D\u062A\u0631\u0645(G.P.S)\u062E\u0648\u0627\u0647\u0634\u0645\u0646\u062F\u06CC\u0645 \u06A9\u0647 \u062F\u0631 \u0632\u0645\u0627\u0646 \u062E\u0627\u0646\u0647 \u067E\u0631\u06CC \u0641\u0648\u0631\u0645 \u06AF\u0632\u0627\u0631\u0634\u060C \u0645\u0648\u0627\u0631\u062F \u0632\u06CC\u0631 \u0631\u0627 \u062F\u0631 \u0646\u0638\u0631 \u062F\u0627\u0634\u062A\u0647 \u0628\u0627\u0634\u0646\u062F:",
  B33: "\u0641\u0648\u0631\u0645 \u0645\u06A9\u0645\u0644 \u0648 \u062F\u0642\u06CC\u0642 \u062E\u0627\u0646\u0647 \u067E\u0631\u06CC \u06AF\u0631\u062F\u062F",
  B34: "\u062F\u0631 \u0642\u0633\u0645\u062A \u0645\u062D\u0644 \u0646\u0635\u0628 \u0627\u0633\u0645 \u0648\u0644\u0627\u06CC\u062A \u0631\u0633\u0627\u0646\u062F\u0647 \u0634\u0648\u062F \u0646\u0647 \u0634\u0647\u0631 \u0648 \u0645\u0631\u06A9\u0632 \u0648\u0644\u0627\u06CC\u062A",
  B35: "\u062F\u0631 \u0648\u0633\u0627\u06CC\u0637 \u0628\u0627\u0631\u0628\u0631\u06CC \u06A9\u0627\u0641\u06CC \u0627\u0633\u062A \u0646\u0648\u0639\u06CC\u062A \u0648\u0627\u0633\u0637\u0647 \u062A\u0646\u0647\u0627(\u0644\u0627\u0631\u06CC) \u0630\u06A9\u0631 \u0634\u0648\u062F",
  B36: "\u062F\u0631 \u0642\u0633\u0645\u062A \u0628\u0627\u0644\u0627\u06CC \u0641\u0648\u0631\u0645 \u0646\u0627\u0645 \u0648 \u0644\u0648\u06AF\u0648 \u0634\u0631\u06A9\u062A \u0646\u0635\u0628 \u06A9\u0646\u0646\u062F\u0647 \u062D\u062A\u0645\u06CC \u0648 \u0644\u0627\u0632\u0645\u06CC \u0627\u0633\u062A",
  A37: "\u0646\u0648\u062A: \u0641\u0648\u0631\u0645 \u0647\u0630\u0627\u0631\u0627 \u0647\u0645\u0647 \u0631\u0648\u0632\u0647 \u0628\u0639\u062F\u0627\u0632 \u062E\u0627\u0646\u0647 \u067E\u0631\u06CC \u0648 \u062A\u0627\u0626\u06CC\u062F \u0627\u0632\u0637\u0631\u0641 \u0634\u0631\u06A9\u062A\u060C \u062F\u0631 \u0642\u0627\u0644\u0628 \u0641\u0627\u06CC\u0644(pdf & excel) \u0628\u0647 \u0634\u0645\u0627\u0631\u0647 \u0648\u0627\u062A\u0633\u0628(0747022447) \u0645\u062F\u06CC\u0631\u06CC\u062A \u0639\u0645\u0648\u0645\u06CC \u067E\u06CC\u06AF\u06CC\u0631\u06CC \u0648 \u062A\u0637\u0628\u06CC\u0642 \u0633\u06CC\u0633\u062A\u0645(G.P.S) \u0627\u0631\u0633\u0627\u0644 \u0646\u0645\u0627\u0626\u06CC\u062F\u060C \u0642\u0627\u0628\u0644 \u0630\u06A9\u0631 \u0627\u0633\u062A \u06AF\u0632\u0627\u0631\u0634 \u0627\u0632 \u0646\u0635\u0628 \u0631\u0648\u0632\u0627\u0646\u0647 \u0641\u0631\u062F\u0627\u06CC \u0622\u0646 \u0631\u0648\u0632 \u0627\u0644\u06CC \u0633\u0627\u0639\u062A 10 \u0628\u062C\u0647 \u0642\u0628\u0644 \u0627\u0632 \u0638\u0647\u0631 \u0634\u0631\u06CC\u06A9 \u0633\u0627\u062E\u062A\u0647 \u0634\u0648\u062F \u062F\u0631\u0635\u0648\u0631\u062A \u062A\u0627\u062E\u06CC\u0631 \u0639\u0630\u0631 \u067E\u0630\u06CC\u0631\u0641\u062A\u0647 \u0646\u0645\u06CC \u0634\u0648\u062F."
};

// src/features/reporting/MinistryDocument.jsx
import { Fragment, jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var ministryCss = `.ministry-document{font-family:Calibri,Arial,sans-serif;color:#000;background:#fff;padding:0;max-width:1000px;margin:auto;overflow-x:auto}.ministry-document table{width:100%;min-width:740px;border-collapse:collapse;table-layout:fixed;font-size:11px;line-height:1.15}.ministry-document td,.ministry-document th{border:1px solid #000;padding:1px 2px;text-align:center;vertical-align:middle;overflow-wrap:break-word;background:#fff;color:#000;letter-spacing:normal;text-transform:none}.ministry-document .orange>th,.ministry-document .orange>td{background:#ff4802;color:#fff;font-weight:bold}.ministry-document .ministry-brand{height:70px;position:relative;padding:0}.ministry-document h1{font-size:19px;text-align:center;margin:8px 180px;font-weight:bold;line-height:1.3}.ministry-document .ministry-logo{position:absolute;left:10%;top:16px;width:175px;height:auto}.ministry-document .ministry-title{font-size:11px;font-weight:bold}.ministry-document .ministry-detail td{height:18px}.ministry-document .ministry-summary td,.ministry-document .ministry-summary th{height:18px;padding:1px 2px}.ministry-document .ministry-notes td{text-align:right;font-size:10px;padding:2px}.ministry-document .ministry-notes tr:last-child td{height:48px;vertical-align:bottom}.ministry-document .ministry-summary{break-inside:avoid}.ministry-document tr{break-inside:avoid}.ministry-document thead{display:table-header-group}@page{size:A4 portrait;margin:5mm}@media print{.ministry-document{max-width:none;overflow:visible;print-color-adjust:exact;-webkit-print-color-adjust:exact}.ministry-document table{min-width:0;font-size:8px}.ministry-document td,.ministry-document th{padding:1px}.ministry-document .ministry-brand{height:55px}.ministry-document h1{font-size:14px;margin:6px 150px}.ministry-document .ministry-logo{width:140px;top:12px;left:8%}.ministry-document .ministry-title{font-size:9px}.ministry-document .ministry-detail td,.ministry-document .ministry-summary td,.ministry-document .ministry-summary th{height:14px}.ministry-document .ministry-notes td{font-size:8px;padding:1px}}`;
function MinistryDocument({ report, language }) {
  const t = ministryText(language), m = report.ministry, totals = ministryTotals(m.rows);
  return /* @__PURE__ */ jsx2("article", { className: "ministry-document", dir: language === "en" ? "ltr" : "rtl", children: /* @__PURE__ */ jsxs2("table", { children: [
    /* @__PURE__ */ jsx2("colgroup", { children: [5.5, 9.6, 8.5, 10, 13.6, 22.7, 8, 5.3, 5.3, 14.8, 16.1].map((w, i) => /* @__PURE__ */ jsx2("col", { style: { width: w / 119.4 * 100 + "%" } }, i)) }),
    /* @__PURE__ */ jsxs2("thead", { children: [
      /* @__PURE__ */ jsx2("tr", { children: /* @__PURE__ */ jsxs2("td", { colSpan: 11, className: "ministry-brand", children: [
        /* @__PURE__ */ jsx2("img", { className: "ministry-logo", src: (define_import_meta_env_default.BASE_URL || "/") + "ministry-logo.png", alt: "" }),
        /* @__PURE__ */ jsx2("h1", { children: m.companyName })
      ] }) }),
      /* @__PURE__ */ jsx2("tr", { className: "orange", children: /* @__PURE__ */ jsx2("td", { colSpan: 11, className: "ministry-title", children: ministryTitle(t, report.filters.ministryPeriod) }) }),
      /* @__PURE__ */ jsxs2("tr", { className: "orange", children: [
        /* @__PURE__ */ jsx2("td", { colSpan: 7, children: t[report.filters.ministryPeriod] || t.custom }),
        /* @__PURE__ */ jsxs2("td", { colSpan: 4, children: [
          t.date,
          ": ",
          /* @__PURE__ */ jsxs2("bdi", { children: [
            solarDate(report.filters.start),
            " \u2014 ",
            solarDate(report.filters.end)
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs2("tr", { className: "orange", children: [
        ["number", "vehicle", "plate", "plateIssue", "sim", "company", "province"].map((k) => /* @__PURE__ */ jsx2("th", { rowSpan: 2, children: t[k] }, k)),
        /* @__PURE__ */ jsx2("th", { colSpan: 2, children: t.contractType }),
        /* @__PURE__ */ jsx2("th", { colSpan: 2, children: t.engineerGroup })
      ] }),
      /* @__PURE__ */ jsx2("tr", { className: "orange", children: ["new", "renewal", "engineer", "phone"].map((k) => /* @__PURE__ */ jsx2("th", { children: t[k] }, k)) })
    ] }),
    /* @__PURE__ */ jsx2("tbody", { className: "ministry-detail", children: Array.from({ length: m.rows.length }, (_, i) => {
      const r = m.rows[i];
      return /* @__PURE__ */ jsx2("tr", { children: r ? [r.number, ministryVehicle(r.vehicle, r.category), r.plate, ministryProvince(r.plateIssue), r.sim, r.company, r.province, r.renewal ? "" : "\u221A", r.renewal ? "\u221A" : "", r.engineer, r.phone].map((v, j) => /* @__PURE__ */ jsx2("td", { children: /* @__PURE__ */ jsx2("bdi", { children: v }) }, j)) : Array.from({ length: 11 }, (_2, j) => /* @__PURE__ */ jsx2("td", { children: "\xA0" }, j)) }, i);
    }) }),
    /* @__PURE__ */ jsxs2("tbody", { className: "ministry-summary", children: [
      /* @__PURE__ */ jsxs2("tr", { children: [
        /* @__PURE__ */ jsx2("th", { colSpan: 2, children: t.vehicle }),
        /* @__PURE__ */ jsx2("th", { children: t.new }),
        /* @__PURE__ */ jsx2("th", { children: t.renewal }),
        /* @__PURE__ */ jsx2("th", { children: t.total }),
        /* @__PURE__ */ jsx2("th", { colSpan: 6, children: t.representativeGroup })
      ] }),
      totals.map((r, i) => /* @__PURE__ */ jsxs2("tr", { children: [
        /* @__PURE__ */ jsx2("td", { colSpan: 2, children: t[r.category] }),
        /* @__PURE__ */ jsx2("td", { children: r.new }),
        /* @__PURE__ */ jsx2("td", { children: r.renewal }),
        /* @__PURE__ */ jsx2("td", { children: r.new + r.renewal }),
        i === 0 ? /* @__PURE__ */ jsxs2(Fragment, { children: [
          /* @__PURE__ */ jsx2("td", { colSpan: 2, children: t.engineer }),
          /* @__PURE__ */ jsx2("td", { colSpan: 4, children: t.phone })
        ] }) : i === 1 ? /* @__PURE__ */ jsxs2(Fragment, { children: [
          /* @__PURE__ */ jsx2("td", { colSpan: 2, children: m.representative }),
          /* @__PURE__ */ jsx2("td", { colSpan: 4, children: /* @__PURE__ */ jsx2("bdi", { children: m.phone }) })
        ] }) : /* @__PURE__ */ jsx2("td", { colSpan: 6, children: i === 2 ? t.signature : "" })
      ] }, r.category)),
      /* @__PURE__ */ jsxs2("tr", { children: [
        /* @__PURE__ */ jsx2("th", { colSpan: 4, children: t.grandTotal }),
        /* @__PURE__ */ jsx2("th", { children: m.rows.length }),
        /* @__PURE__ */ jsx2("td", { colSpan: 6 })
      ] })
    ] }),
    /* @__PURE__ */ jsxs2("tbody", { className: "ministry-notes", children: [
      /* @__PURE__ */ jsx2("tr", { children: /* @__PURE__ */ jsx2("td", { colSpan: 11, children: ministryTemplate_default.A32 }) }),
      ["B33", "B34", "B35", "B36"].map((k, i) => /* @__PURE__ */ jsxs2("tr", { children: [
        /* @__PURE__ */ jsx2("td", { children: i + 1 }),
        /* @__PURE__ */ jsx2("td", { colSpan: 10, children: ministryTemplate_default[k] })
      ] }, k)),
      /* @__PURE__ */ jsx2("tr", { children: /* @__PURE__ */ jsx2("td", { colSpan: 11, children: ministryTemplate_default.A37 }) })
    ] })
  ] }) });
}

// src/lib/ministryLayout.json
var ministryLayout_default = { styles: [{ font: { name: "Calibri", size: 11, bold: false, color: { argb: "FF000000" } }, border: {}, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 12, bold: false, color: { argb: "FF000000" } }, border: {}, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 12, bold: false, color: { argb: "FF000000" } }, border: {}, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 12, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Bahij Nassim", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 16, bold: true, color: { argb: "FF000000" } }, border: {}, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFFFF" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFFFF" } } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFF4802" } } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 11, bold: false, color: { argb: "FF000000" } }, border: {}, alignment: { horizontal: "right", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "medium", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "medium", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: false, color: { argb: "FF000000" } }, border: { top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFFFF" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "medium", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true }, fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFFFF" } } }, { font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 11, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 8, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "center", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 11, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true } }, { font: { name: "Calibri", size: 11, bold: false, color: { argb: "FF000000" } }, border: { left: { style: "thin", color: { argb: "FF000000" } }, right: { style: "thin", color: { argb: "FF000000" } }, top: { style: "thin", color: { argb: "FF000000" } }, bottom: { style: "thin", color: { argb: "FF000000" } } }, alignment: { horizontal: "right", vertical: "middle", wrapText: true } }], rows: { "1": { height: 55.2, cells: { A: 20, B: 20, C: 20, D: 20, E: 20, F: 20, G: 20, H: 20, I: 20, J: 20, K: 20 } }, "2": { height: 15, cells: { A: 31, B: 32, C: 32, D: 32, E: 32, F: 32, G: 32, H: 32, I: 32, J: 32, K: 33 } }, "3": { height: 15, cells: { A: 34, B: 35, C: 35, D: 35, E: 35, F: 35, G: 36, H: 43, I: 35, J: 35, K: 44 } }, "4": { height: 27.75, cells: { A: 27, B: 29, C: 29, D: 29, E: 41, F: 29, G: 29, H: 29, I: 29, J: 29, K: 45 } }, "5": { height: 27.75, cells: { A: 28, B: 30, C: 30, D: 30, E: 42, F: 30, G: 30, H: 14, I: 14, J: 14, K: 15 } }, "6": { height: 15.6, cells: { A: 9, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "7": { height: 16.2, cells: { A: 18, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "8": { height: 15.6, cells: { A: 19, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "9": { height: 16.2, cells: { A: 18, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "10": { height: 15.6, cells: { A: 19, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "11": { height: 16.2, cells: { A: 18, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "12": { height: 15.6, cells: { A: 19, B: 63, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "13": { height: 16.2, cells: { A: 18, B: 63, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "14": { height: 15.6, cells: { A: 19, B: 63, C: 65, D: 63, E: 63, F: 64, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "15": { height: 16.2, cells: { A: 18, B: 63, C: 65, D: 63, E: 63, F: 64, G: 63, H: 12, I: 3, J: 13, K: 17 } }, "16": { height: 15.6, cells: { A: 19, B: 63, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "17": { height: 16.2, cells: { A: 18, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "18": { height: 15.6, cells: { A: 19, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "19": { height: 16.2, cells: { A: 18, B: 3, C: 66, D: 63, E: 63, F: 63, G: 63, H: 12, I: 3, J: 16, K: 17 } }, "20": { height: 15.6, cells: { A: 19, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 12, J: 16, K: 17 } }, "21": { height: 16.2, cells: { A: 18, B: 3, C: 65, D: 63, E: 63, F: 64, G: 63, H: 12, I: 12, J: 16, K: 17 } }, "22": { height: 15.6, cells: { A: 19, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, H: 12, I: 12, J: 16, K: 17 } }, "23": { height: 16.2, cells: { A: 18, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, I: 12, J: 16, K: 17 } }, "24": { height: 15.6, cells: { A: 19, B: 3, C: 66, D: 63, E: 63, F: 64, G: 63, I: 12, J: 16, K: 17 } }, "25": { height: 16.2, cells: { A: 18, B: 3, C: 65, D: 63, E: 63, F: 63, G: 63, I: 12, J: 16, K: 17 } }, "26": { height: 16.2, cells: { A: 23, B: 24, C: 60, D: 60, E: 61, F: 62, G: 62, H: 37, I: 37, J: 37, K: 38 } }, "27": { height: 15.6, cells: { A: 25, B: 26, C: 10, D: 10, E: 4, F: 39, G: 22, H: 22, I: 22, J: 22, K: 40 } }, "28": { height: 15.75, cells: { A: 21, B: 22, C: 7, D: 7, E: 8, F: 39, G: 22, H: 22, I: 22, J: 22, K: 40 } }, "29": { height: 15.75, cells: { A: 21, B: 22, C: 7, D: 7, E: 8, F: 39, G: 22, H: 22, I: 22, J: 22, K: 40 } }, "30": { height: 15.75, cells: { A: 21, B: 22, C: 7, D: 7, E: 8, F: 39, G: 22, H: 22, I: 22, J: 22, K: 40 } }, "31": { height: 15.75, cells: { A: 58, B: 59, C: 59, D: 46, E: 11, F: 46, G: 47, H: 47, I: 47, J: 47, K: 48 } }, "32": { height: 15.75, cells: { A: 50, B: 51, C: 51, D: 51, E: 51, F: 52, G: 52, H: 52, I: 52, J: 52, K: 53 } }, "33": { height: 15.75, cells: { A: 5, B: 54, C: 54, D: 54, E: 54, F: 54, G: 54, H: 54, I: 54, J: 54, K: 55 } }, "34": { height: 15.75, cells: { A: 5, B: 54, C: 54, D: 54, E: 54, F: 54, G: 54, H: 54, I: 54, J: 54, K: 55 } }, "35": { height: 15.75, cells: { A: 5, B: 54, C: 54, D: 54, E: 54, F: 54, G: 54, H: 54, I: 54, J: 54, K: 55 } }, "36": { height: 15.75, cells: { A: 6, B: 56, C: 56, D: 56, E: 56, F: 56, G: 56, H: 56, I: 56, J: 56, K: 57 } }, "37": { height: 45.75, cells: { A: 49, B: 49, C: 49, D: 49, E: 49, F: 49, G: 49, H: 49, I: 49, J: 49, K: 49 } } }, merges: ["F30:K30", "F31:K31", "A37:K37", "A32:K32", "B33:K33", "B34:K34", "B35:K35", "B36:K36", "A30:B30", "A31:D31", "H27:K27", "E4:E5", "H3:K3", "F29:K29", "J4:K4", "F28:G28", "H28:K28", "A1:K1", "A29:B29", "A26:B26", "A27:B27", "A28:B28", "A4:A5", "B4:B5", "C4:C5", "F4:F5", "G4:G5", "D4:D5", "H4:I4", "A2:K2", "A3:G3", "F26:K26", "F27:G27"], widths: [5.5546875, 9.6640625, 8.5546875, 10, 13.6640625, 22.77734375, 8, 5.33203125, 5.33203125, 14.88671875, 16.109375] };

// src/lib/ministryExcel.js
async function createMinistryWorkbook(report, language, logoBuffer) {
  const { default: ExcelJS } = await import("exceljs"), wb = new ExcelJS.Workbook(), t = ministryText(language), m = report.ministry, totals = ministryTotals(m.rows), extraCategory = totals.length - 4;
  const sheet = wb.addWorksheet("Ministry", { views: [{ rightToLeft: language !== "en", showGridLines: false }], pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: "1:5", margins: { left: 0.2, right: 0.2, top: 0.25, bottom: 0.25, header: 0.1, footer: 0.1 } } });
  ministryLayout_default.widths.forEach((width, i) => {
    sheet.getColumn(i + 1).width = width;
  });
  const dataCount = m.rows.length, delta = dataCount - 20;
  const targetRow = (r) => r <= 25 ? r : r + delta + (r >= 31 ? extraCategory : 0);
  for (let r = 1; r <= 37; r++) {
    if (r >= 6 && r <= 25) continue;
    const dest = targetRow(r), source = ministryLayout_default.rows[r];
    sheet.getRow(dest).height = source.height;
    for (const [col, style] of Object.entries(source.cells)) sheet.getCell(col + dest).style = structuredClone(ministryLayout_default.styles[style]);
  }
  for (let i = 0; i < dataCount; i++) {
    const r = i + 6, source = ministryLayout_default.rows[i % 2 ? 7 : 6];
    sheet.getRow(r).height = 25;
    for (const [col, style] of Object.entries(source.cells)) sheet.getCell(col + r).style = structuredClone(ministryLayout_default.styles[style]);
  }
  for (const merge of ministryLayout_default.merges) {
    const moved = merge.replace(/(\d+)/g, (n) => String(targetRow(Number(n))));
    sheet.mergeCells(moved);
  }
  const set = (cell, value) => {
    sheet.getCell(cell).value = value;
  };
  set("A1", m.companyName);
  set("A2", ministryTitle(t, report.filters.ministryPeriod));
  set("A3", t[report.filters.ministryPeriod] || t.custom);
  set("H3", `${t.date}: ${solarDate(report.filters.start)} \u2013 ${solarDate(report.filters.end)}`);
  sheet.getRow(3).height = 28;
  for (const [cell, key] of Object.entries({ A4: "number", B4: "vehicle", C4: "plate", D4: "plateIssue", E4: "sim", F4: "company", G4: "province", H4: "contractType", J4: "engineerGroup", H5: "new", I5: "renewal", J5: "engineer", K5: "phone" })) set(cell, t[key]);
  m.rows.forEach((row, i) => {
    const values = [row.number, ministryVehicle(row.vehicle, row.category), row.plate, ministryProvince(row.plateIssue), row.sim, row.company, row.province, row.renewal ? "" : "\u221A", row.renewal ? "\u221A" : "", row.engineer, row.phone];
    values.forEach((v, j) => {
      const cell = sheet.getCell(i + 6, j + 1);
      cell.value = v;
      if ([2, 3, 4, 10].includes(j)) cell.numFmt = "@";
    });
  });
  const footer = 26 + delta;
  for (const [col, key] of [["A", "vehicle"], ["C", "new"], ["D", "renewal"], ["E", "total"], ["F", "representativeGroup"]]) set(col + footer, t[key]);
  set("F" + (footer + 1), t.engineer);
  set("H" + (footer + 1), t.phone);
  set("F" + (footer + 2), m.representative);
  set("H" + (footer + 2), m.phone);
  sheet.getCell("H" + (footer + 2)).numFmt = "@";
  set("F" + (footer + 3), t.signature);
  totals.forEach((r, i) => {
    const row = footer + i + 1;
    if (i >= 4) {
      sheet.getRow(row).height = ministryLayout_default.rows[30].height;
      sheet.mergeCells(`A${row}:B${row}`);
      for (let c = 1; c <= 11; c++) sheet.getCell(row, c).style = structuredClone(sheet.getCell(row - 1, c).style);
      sheet.mergeCells(`F${row}:K${row}`);
    }
    set("A" + row, t[r.category]);
    set("C" + row, r.new);
    set("D" + row, r.renewal);
    set("E" + row, { formula: `SUM(C${row}:D${row})`, result: r.new + r.renewal });
  });
  const grand = targetRow(31);
  set("A" + grand, t.grandTotal);
  set("E" + grand, { formula: `SUM(E${footer + 1}:E${footer + totals.length})`, result: m.rows.length });
  for (const [cell, value] of Object.entries(ministryTemplate_default)) {
    const col = cell.replace(/\d/g, ""), r = targetRow(Number(cell.replace(/\D/g, "")));
    set(col + r, value);
  }
  for (let i = 0; i < 4; i++) set("A" + targetRow(33 + i), i + 1);
  sheet.getRow(targetRow(32)).height = 25;
  sheet.getRow(targetRow(37)).height = 65;
  sheet.pageSetup.printArea = `A1:K${targetRow(37)}`;
  if (logoBuffer) {
    const id = wb.addImage({ buffer: logoBuffer, extension: "png" });
    sheet.addImage(id, { tl: { col: 7, row: 0.15 }, ext: { width: 195, height: 42 } });
  }
  wb.calcProperties.fullCalcOnLoad = true;
  return wb;
}
async function exportMinistry(report, language) {
  const response = await fetch(define_import_meta_env_default.BASE_URL + "ministry-logo.png");
  if (!response.ok) throw new Error("Company logo could not be loaded.");
  const wb = await createMinistryWorkbook(report, language, await response.arrayBuffer()), buffer = await wb.xlsx.writeBuffer(), url = URL.createObjectURL(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `ministry-${report.filters.ministryPeriod}-${report.filters.start}-${report.filters.end}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}

// src/features/reporting/ReportingPage.jsx
import { useEffect, useRef, useState as useState2 } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as XLSX from "xlsx";
import { BarChart3, FileText, Download, Printer, Save, ArrowLeft } from "lucide-react";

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

// src/lib/contractFinance.js
var moneyCents = (value) => Math.round(Number(String(value ?? 0).replace(/,/g, "")) * 100);
var grossAmount = (contract) => Number(String(contract.contract_data?.total_amount_number || 0).replace(/[^0-9.]/g, "")) || 0;
var netAmount = (contract) => Math.max(moneyCents(grossAmount(contract)) - moneyCents(contract.discount_amount || 0), 0) / 100;

// src/lib/serviceMonths.js
function serviceMonths(contract) {
  const saved = Number(contract?.contract_data?.service_months);
  if (Number.isInteger(saved) && saved > 0) return saved;
  const start = new Date(contract?.starts_on), end = new Date(contract?.expires_on);
  if (Number.isFinite(+start) && Number.isFinite(+end) && end > start) {
    const months2 = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
    if (months2 > 0) return months2;
  }
  const term = Number(contract?.contract_term_months);
  return Number.isInteger(term) && term > 0 ? term : 12;
}

// src/lib/branchCommission.js
function branchCommission(branch, contract) {
  const renewal = contract.contract_operation === "update" || ["renewal", "extension"].includes(contract.contract_data?.contract_type) || contract.contract_data?.history_action === "renewal";
  const months2 = serviceMonths(contract);
  const key = (renewal ? "update" : "install") + (months2 === 12 ? "_one_year" : "_six_month");
  if (contract.finance_active === false) return 0;
  const amount = branch[key + "_amount"];
  return Math.round((amount != null ? Number(amount) : netAmount(contract) * Number(branch[key + "_percentage"] || 0) / 100) * 100) / 100;
}

// src/features/finance/financeLedger.js
var cents = (value) => Math.round(Number(String(value ?? 0).replace(/,/g, "")) * 100);
var totalOf = (contract, branches) => {
  const net = cents(netAmount(contract));
  if (!contract.branch_id) return net;
  const branch = branches.find((item) => item.id === contract.branch_id);
  return Math.max(net - cents(branch ? branchCommission(branch, contract) : 0), 0);
};
function financeBalances(contracts, records, branches, technicians) {
  const groups = /* @__PURE__ */ new Map();
  for (const contract of contracts.filter((c) => c.payment_responsibility !== "company" && c.finance_active !== false)) {
    const ownerType = contract.branch_id ? "branch" : "technician";
    const ownerId = contract.branch_id || contract.technician_id;
    if (!ownerId || !(totalOf(contract, branches) > 0)) continue;
    const key = `${ownerType}:${ownerId}`;
    if (!groups.has(key)) groups.set(key, { ownerId, ownerType, ownerName: ownerType === "branch" ? branches.find((x) => x.id === ownerId)?.branch_name : technicians.find((x) => x.id === ownerId)?.full_name, contracts: [], total: 0, received: 0, remaining: 0 });
    const group = groups.get(key);
    const total = totalOf(contract, branches);
    const commission = ownerType === "branch" ? Math.max(cents(netAmount(contract)) - total, 0) : 0;
    group.contracts.push({ contract, ownerId, ownerType, total, commission, received: 0, remaining: total });
    group.total += total;
  }
  const credits = [];
  for (const record of records.filter((x) => x.record_type === "collection")) {
    const contract = contracts.find((x) => x.id === record.contract_id);
    if (contract?.payment_responsibility === "company" || contract?.finance_active === false || record.recipient_type === "company") continue;
    const key = contract ? contract.branch_id ? `branch:${contract.branch_id}` : `technician:${contract.technician_id}` : record.branch_id ? `branch:${record.branch_id}` : `technician:${record.technician_id}`;
    const group = groups.get(key);
    if (!group) continue;
    const amount = cents(record.amount);
    group.received += amount;
    const row = group.contracts.find((x) => x.contract.id === record.contract_id);
    if (row) {
      const applied = Math.min(amount, Math.max(row.total - row.received, 0));
      row.received += applied;
      if (amount > applied) credits.push({ group, record, amount: amount - applied });
    } else credits.push({ group, record, amount });
  }
  for (const credit of credits) {
    const paidAt = credit.record.created_at || (credit.record.record_date ? credit.record.record_date + "T23:59:59.999Z" : null);
    const eligible = credit.group.contracts.filter((row) => !row.contract.created_at || paidAt && Date.parse(row.contract.created_at) <= Date.parse(paidAt)).sort((a, b) => String(a.contract.created_at || "").localeCompare(String(b.contract.created_at || "")) || a.contract.id.localeCompare(b.contract.id));
    for (const row of eligible) {
      const applied = Math.min(Math.max(row.total - row.received, 0), credit.amount);
      row.received += applied;
      credit.amount -= applied;
      if (credit.amount <= 0) break;
    }
  }
  for (const group of groups.values()) {
    group.remaining = 0;
    for (const row of group.contracts) {
      row.remaining = Math.max(row.total - row.received, 0) / 100;
      group.remaining += row.remaining;
      row.total /= 100;
      row.commission /= 100;
      row.received /= 100;
    }
    group.remaining = Math.round(group.remaining * 100) / 100;
    group.total /= 100;
    group.received /= 100;
  }
  return [...groups.values()];
}

// src/lib/expenseCategories.js
var expenseCategories = [
  "Salaries & Wages",
  "Office Rent",
  "Utilities",
  "Internet & Communication",
  "Transportation",
  "Fuel",
  "Office Supplies",
  "Equipment & Maintenance",
  "Software & Subscriptions",
  "Marketing & Advertising",
  "Travel & Accommodation",
  "Meals & Hospitality",
  "Government Fees & Taxes",
  "Bank & Transfer Fees",
  "Vehicle Expenses",
  "Technical / Installation Expenses",
  "Inventory / Purchases",
  "Professional Services",
  "Training & Development",
  "Miscellaneous Expenses"
];
var defaultExpenseCategory = "Miscellaneous Expenses";
function validExpenseCategories(values) {
  return Array.isArray(values) && values.every((value) => expenseCategories.includes(value));
}

// src/lib/reporting.js
var reportKinds = ["today", "installations", "ministry", "salary", "inventory", "branch", "company", "expenses", "income"];
var localToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kabul", year: "numeric", month: "2-digit", day: "2-digit" }).format(/* @__PURE__ */ new Date());
var validReportDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
var sum = (rows, key) => Math.round(rows.reduce((n, r) => n + Number(r[key] || 0), 0) * 100) / 100;
var dateOf = (c) => String(c.starts_on || c.contract_data?.starts_on || "").slice(0, 10);
var isInstall = (c) => c.finance_active !== false && c.contract_operation !== "update" && !["renewal", "extension"].includes(c.contract_data?.contract_type) && c.contract_data?.history_action !== "renewal";
var months = (c) => {
  const selected = Number(String(c.contract_data?.service_months ?? "").replace(/[۰-۹]/g, (d) => "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9".indexOf(d)).replace(/[٠-٩]/g, (d) => "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669".indexOf(d)));
  if (Number.isInteger(selected) && selected > 0) return selected;
  const stored = Number(c.contract_term_months);
  if (Number.isInteger(stored) && stored > 0) return stored;
  if (!c.starts_on || !c.expires_on) return 0;
  const start = new Date(c.starts_on), end = new Date(c.expires_on);
  if (!Number.isFinite(+start) || !Number.isFinite(+end) || end <= start) return 0;
  return (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
};
function buildReport(kind, filters, data) {
  if (kind === "ministry") return buildMinistryReport(filters, data);
  if (!reportKinds.includes(kind)) throw new Error("invalid");
  const f = { ...filters };
  if (kind === "today") {
    f.start = localToday();
    f.end = f.start;
    f.allTime = false;
  }
  if (!f.allTime && (!validReportDate(f.start) || !validReportDate(f.end) || f.start > f.end)) throw new Error("invalid");
  if (kind === "salary" && !/^\d{4}-(0[1-9]|1[0-2])$/.test(f.month || "")) throw new Error("invalid");
  if (kind === "expenses" && !validExpenseCategories(f.expenseCategories || [])) throw new Error("invalid");
  const within = (d) => !!d && (f.allTime || d >= f.start && d <= f.end);
  const { contracts = [], branches = [], technicians = [], employees = [], companies = [], accounts = [], finance = [], expenses = [], stock = [], bd = [], bs = [], td = [], ts = [], sales = [] } = data;
  const branchName = (id) => id ? branches.find((b) => b.id === id)?.branch_name || "\u2014" : "@mainOffice";
  const techName = (id) => technicians.find((t) => t.id === id)?.full_name || "\u2014";
  const companyId = (c) => c.transportation_company_id || c.contract_data?.transportation_company_id;
  const active = contracts.filter((c) => c.finance_active !== false);
  const officeAmount = (c) => {
    const branch = branches.find((b) => b.id === c.branch_id);
    const commission = c.payment_responsibility !== "company" && branch ? branchCommission(branch, c) : 0;
    return Math.max(moneyCents(netAmount(c)) - moneyCents(commission), 0) / 100;
  };
  let installed = contracts.filter(isInstall).filter((c) => within(dateOf(c)));
  if (f.branchId) installed = installed.filter((c) => (c.branch_id || "main") === f.branchId);
  if (f.term) installed = installed.filter((c) => months(c) === Number(f.term));
  if (kind === "company") {
    if (!companies.some((c) => c.id === f.companyId)) throw new Error("invalid");
    installed = installed.filter((c) => companyId(c) === f.companyId);
  }
  if (kind === "branch" && !branches.some((b) => b.id === f.branchId)) throw new Error("invalid");
  const contractRows = (items) => items.map((c) => ({ date: dateOf(c), contract: c.contract_number, plate: c.contract_data?.plate_number || "\u2014", branchName: branchName(c.branch_id), technician: techName(c.technician_id), term: months(c), imei: c.contract_data?.imei || "", sim: c.contract_data?.sim_number || "", companyName: companies.find((x) => x.id === companyId(c))?.name || c.contract_data?.company_name || "", amountAfterCommission: officeAmount(c), discountAmount: Number(c.discount_amount || 0) })).sort((a, b) => a.date.localeCompare(b.date));
  const installRows = contractRows(installed);
  const report = { kind, filters: f, generatedAt: (/* @__PURE__ */ new Date()).toISOString(), summary: [], notes: [], sections: [] };
  const section = (title, columns, rows) => report.sections.push({ title, columns, rows });
  if (["today", "installations", "ministry", "company", "branch"].includes(kind)) {
    report.summary.push(["count", installed.length], ["year", installed.filter((c) => months(c) === 12).length], ["halfYear", installed.filter((c) => months(c) === 6).length]);
    report.notes.push(kind === "branch" ? "branchContractsNote" : "installationNote");
    if (kind === "company") report.summary.push(["companyName", companies.find((c) => c.id === f.companyId).name]);
    if (f.branchId) report.summary.push(["branchName", branchName(f.branchId === "main" ? null : f.branchId)]);
    const groups = /* @__PURE__ */ new Map();
    for (const row of installRows) {
      const group = groups.get(row.branchName) || { branchName: row.branchName, count: 0, year: 0, halfYear: 0 };
      group.count++;
      if (row.term === 12) group.year++;
      if (row.term === 6) group.halfYear++;
      groups.set(row.branchName, group);
    }
    section("byBranch", ["branchName", "count", "year", "halfYear"], [...groups.values()]);
    section("details", ["date", "contract", "plate", "branchName", "technician", "term", "imei", "sim", "companyName", "amountAfterCommission", "discountAmount"], installRows);
    if (kind === "branch") {
      const renewed = active.filter((c) => !isInstall(c) && within(dateOf(c)) && c.branch_id === f.branchId && (!f.term || months(c) === Number(f.term)));
      report.summary.push(["renewals", renewed.length], ["renewalYear", renewed.filter((c) => months(c) === 12).length], ["renewalHalfYear", renewed.filter((c) => months(c) === 6).length]);
      section("renewalDetails", ["date", "contract", "plate", "branchName", "technician", "term", "imei", "sim", "companyName"], contractRows(renewed));
    }
    if (kind === "ministry") report.notes.push("ministryNote");
  }
  if (kind === "salary") {
    const employee = employees.find((e) => e.id === f.employeeId);
    if (!employee) throw new Error("invalid");
    const payments = finance.filter((r) => r.record_type === "salary" && r.employee_id === employee.id).sort((a, b) => a.record_date.localeCompare(b.record_date));
    const paid = sum(payments.filter((r) => r.record_date.startsWith(f.month)), "amount");
    report.summary = [["employee", employee.full_name], ["month", f.month], ["monthlySalary", Number(employee.salary || 0)], ["paid", paid], ["remaining", Math.max(Number(employee.salary || 0) - paid, 0)], ["totalPaid", sum(payments, "amount")]];
    report.notes.push("salaryNote");
    section("payments", ["date", "amount"], payments.map((r) => ({ date: r.record_date, amount: r.amount })));
  }
  if (kind === "inventory") {
    const rows = [];
    for (const r of stock) if (within(r.received_on)) rows.push({ date: r.received_on, kind: "@" + (r.kind === "device" ? "device" : "simCard"), movement: "@stockIn", model: r.device_model, brand: r.device_brand, imei: r.device_imei, provider: r.sim_provider_name, sim: r.sim_number, quantity: r.quantity, responsible: "@mainOffice" });
    for (const [list, itemKind, owner] of [[bd, "device", "branch"], [bs, "simCard", "branch"], [td, "device", "technician"], [ts, "simCard", "technician"]]) for (const r of list) if (within(r.assigned_on)) rows.push({ date: r.assigned_on, kind: "@" + itemKind, movement: "@assigned", model: r.device_model, imei: r.device_imei, provider: r.sim_provider_name, sim: r.sim_number, quantity: r.quantity, responsible: owner === "branch" ? branchName(r.branch_id) : techName(r.technician_id), branchName: owner === "branch" ? branchName(r.branch_id) : "", technician: owner === "technician" ? techName(r.technician_id) : "" });
    for (const r of sales) if (within(r.sale_date)) rows.push({ date: r.sale_date, kind: "@device", movement: "@sold", model: r.product_name, imei: r.device_imei, quantity: r.quantity, responsible: r.customer_name });
    report.summary = [["devicesAdded", sum(rows.filter((r) => r.kind === "@device" && r.movement === "@stockIn"), "quantity")], ["simsAdded", sum(rows.filter((r) => r.kind === "@simCard" && r.movement === "@stockIn"), "quantity")], ["devicesAssigned", sum(rows.filter((r) => r.kind === "@device" && r.movement === "@assigned"), "quantity")], ["simsAssigned", sum(rows.filter((r) => r.kind === "@simCard" && r.movement === "@assigned"), "quantity")]];
    section("details", ["date", "kind", "movement", "model", "brand", "imei", "provider", "sim", "quantity", "responsible", "branchName", "technician"], rows.sort((a, b) => a.date.localeCompare(b.date)));
  }
  if (kind === "branch" && f.mode === "finance") {
    const branch = branches.find((b) => b.id === f.branchId), end = f.allTime ? "9999-12-31" : f.end;
    const through = active.filter((c) => dateOf(c) <= end), records = finance.filter((r) => r.record_date <= end);
    const group = financeBalances(through, records, branches, technicians).find((g) => g.ownerType === "branch" && g.ownerId === branch.id);
    const branchContracts = active.filter((c) => c.branch_id === branch.id && within(dateOf(c)));
    const receipts = finance.filter((r) => r.record_type === "collection" && r.recipient_type !== "company" && within(r.record_date) && (contracts.find((c) => c.id === r.contract_id)?.branch_id || r.branch_id) === branch.id && contracts.find((c) => c.id === r.contract_id)?.payment_responsibility !== "company");
    const commission = branchContracts.reduce((n, c) => {
      const allocation = finance.filter((r) => r.record_type === "contract_allocation" && r.contract_id === c.id);
      if (allocation.length) return n + sum(allocation, "branch_share");
      return n + branchCommission(branch, c);
    }, 0);
    report.summary.push(["received", sum(receipts, "amount")], ["commission", Math.round(commission * 100) / 100], ["closing", group?.remaining || 0]);
    report.notes.push("commissionNote", "periodNote");
    section("payments", ["date", "contract", "amount"], receipts.map((r) => ({ date: r.record_date, contract: contracts.find((c) => c.id === r.contract_id)?.contract_number || "", amount: r.amount })));
  }
  if (kind === "expenses") {
    const selected = f.expenseCategories || [];
    const rows = expenses.filter((r) => within(r.expense_date) && (!selected.length || selected.includes(r.category || defaultExpenseCategory))).map((r) => ({ date: r.expense_date, category: r.category || defaultExpenseCategory, reason: r.reason, responsible: r.branch_id ? branchName(r.branch_id) : r.technician_id ? techName(r.technician_id) : r.employee_id ? employees.find((e) => e.id === r.employee_id)?.full_name || "\u2014" : "@mainOffice", amount: Number(r.amount) })).sort((a, b) => a.date.localeCompare(b.date));
    report.summary = [["total", sum(rows, "amount")]];
    section("details", ["date", "category", "reason", "responsible", "amount"], rows);
  }
  if (kind === "income") {
    const contractById = new Map(contracts.map((c) => [c.id, c]));
    const accountById = new Map(accounts.map((a) => [a.id, a.account_name]));
    const rows = finance.filter((r) => ["collection", "income"].includes(r.record_type) && within(r.record_date)).map((r) => {
      const contract = contractById.get(r.contract_id);
      const source = r.record_type === "income" ? "@otherIncomeSource" : contract ? "@contractPayment" : r.branch_id ? "@branchIncome" : r.technician_id ? "@technicianIncome" : "@contractPayment";
      const sourceDetail = contract ? contract.contract_number : r.note || (r.branch_id ? branchName(r.branch_id) : r.technician_id ? techName(r.technician_id) : "\u2014");
      return { date: r.record_date, source, sourceDetail, plate: contract?.contract_data?.plate_number || "", accountName: accountById.get(r.account_id) || "@unassignedAccount", amount: Number(r.amount) };
    }).sort((a, b) => a.date.localeCompare(b.date) || a.sourceDetail.localeCompare(b.sourceDetail));
    const byAccount = /* @__PURE__ */ new Map();
    for (const row of rows) {
      const group = byAccount.get(row.accountName) || { accountName: row.accountName, receiptCount: 0, amount: 0 };
      group.receiptCount += 1;
      group.amount = Math.round((group.amount + row.amount) * 100) / 100;
      byAccount.set(row.accountName, group);
    }
    const firstPaymentByContract = /* @__PURE__ */ new Map();
    for (const r of finance) if (r.record_type === "collection" && r.contract_id && r.record_date) {
      const first = firstPaymentByContract.get(r.contract_id);
      if (!first || r.record_date < first) firstPaymentByContract.set(r.contract_id, r.record_date);
    }
    const paidContractIds = new Set([...firstPaymentByContract].filter(([, date]) => within(date)).map(([id]) => id));
    const contractIncomeRows = contracts.filter((c) => paidContractIds.has(c.id) && c.finance_active !== false).map((c) => {
      return { date: firstPaymentByContract.get(c.id), contract: c.contract_number, plate: c.contract_data?.plate_number || "", branchName: c.branch_id ? branchName(c.branch_id) : "@mainOffice", amountAfterCommission: officeAmount(c), amountReceived: sum(finance.filter((r) => r.record_type === "collection" && r.contract_id === c.id && within(r.record_date)), "amount") };
    }).sort((a, b) => String(a.contract).localeCompare(String(b.contract)));
    const contractIncome = sum(contractIncomeRows, "amountAfterCommission");
    const otherIncome = sum(rows.filter((r) => r.source === "@otherIncomeSource"), "amount");
    report.summary = [["totalIncome", Math.round((contractIncome + otherIncome) * 100) / 100], ["contractIncome", contractIncome], ["otherIncome", otherIncome], ["actualReceived", sum(rows, "amount")]];
    report.notes.push("incomeNote");
    section("byAccount", ["accountName", "receiptCount", "amount"], [...byAccount.values()]);
    section("contractIncomeDetails", ["date", "contract", "plate", "branchName", "amountAfterCommission", "amountReceived"], contractIncomeRows);
    section("details", ["date", "source", "sourceDetail", "plate", "accountName", "amount"], rows);
  }
  return report;
}

// src/lib/reportText.js
var labels2 = {
  categories: ["Categories", "\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC\u200C\u0647\u0627", "\u06A9\u067C\u06AB\u0648\u0631\u06CD"],
  allCategories: ["All categories", "\u062A\u0645\u0627\u0645 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC\u200C\u0647\u0627", "\u067C\u0648\u0644\u06D0 \u06A9\u067C\u06AB\u0648\u0631\u06CD"],
  category: ["Category", "\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC", "\u06A9\u067C\u06AB\u0648\u0631\u064A"],
  actualReceived: ["Money actually received (AFN)", "\u067E\u0648\u0644 \u0648\u0627\u0642\u0639\u0627\u064B \u062F\u0631\u06CC\u0627\u0641\u062A\u200C\u0634\u062F\u0647 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u067E\u0647 \u0631\u069A\u062A\u06CC\u0627 \u062A\u0631\u0644\u0627\u0633\u0647 \u0634\u0648\u06D0 \u067E\u06CC\u0633\u06D0 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  contractIncomeDetails: ["Paid contract values", "\u0627\u0631\u0632\u0634 \u0642\u0631\u0627\u0631\u062F\u0627\u062F\u0647\u0627\u06CC \u062F\u0627\u0631\u0627\u06CC \u067E\u0631\u062F\u0627\u062E\u062A", "\u062F \u062A\u0627\u062F\u06CC\u06D0 \u0644\u0631\u0648\u0646\u06A9\u0648 \u062A\u0693\u0648\u0646\u0648\u0646\u0648 \u0627\u0631\u0632\u069A\u062A"],
  amountAfterCommission: ["Contract amount after discount and branch commission (AFN)", "\u0642\u0631\u0627\u0631\u062F\u0627\u062F \u0628\u0639\u062F \u0627\u0632 \u062A\u062E\u0641\u06CC\u0641 \u0648 \u06A9\u0645\u06CC\u0634\u0646 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u062F \u062A\u062E\u0641\u06CC\u0641 \u0627\u0648 \u0685\u0627\u0646\u06AB\u06D0 \u0644\u0647 \u06A9\u0645\u06D0\u0634\u0646 \u0648\u0631\u0648\u0633\u062A\u0647 \u062A\u0693\u0648\u0646 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  amountReceived: ["Received in selected period (AFN)", "\u062F\u0631\u06CC\u0627\u0641\u062A\u06CC \u062F\u0631 \u062F\u0648\u0631\u0647 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u067E\u0647 \u067C\u0627\u06A9\u0644\u06D0 \u0645\u0648\u062F\u0647 \u06A9\u06D0 \u062A\u0631\u0644\u0627\u0633\u0647 \u0634\u0648\u06D0 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  amountAfterDiscount: ["Contract amount after discount (AFN)", "\u0645\u0628\u0644\u063A \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u0628\u0639\u062F \u0627\u0632 \u062A\u062E\u0641\u06CC\u0641 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u062F \u062A\u062E\u0641\u06CC\u0641 \u0648\u0631\u0648\u0633\u062A\u0647 \u062F \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u0645\u0628\u0644\u063A (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  income: ["Income report", "\u06AF\u0632\u0627\u0631\u0634 \u0639\u0648\u0627\u06CC\u062F", "\u062F \u0639\u0648\u0627\u06CC\u062F\u0648 \u0631\u0627\u067E\u0648\u0631"],
  totalIncome: ["Contract value after commission plus other income (AFN)", "\u0627\u0631\u0632\u0634 \u0642\u0631\u0627\u0631\u062F\u0627\u062F\u0647\u0627 \u0628\u0639\u062F \u0627\u0632 \u06A9\u0645\u06CC\u0634\u0646 \u0628\u0647\u200C\u0639\u0644\u0627\u0648\u0647 \u0633\u0627\u06CC\u0631 \u0639\u0648\u0627\u06CC\u062F (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u062F \u06A9\u0645\u06D0\u0634\u0646 \u0648\u0631\u0648\u0633\u062A\u0647 \u062F \u062A\u0693\u0648\u0646\u0648\u0646\u0648 \u0627\u0631\u0632\u069A\u062A \u0627\u0648 \u0646\u0648\u0631 \u0639\u0648\u0627\u06CC\u062F (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  contractIncome: ["Paid contracts after branch commission (AFN)", "\u0642\u0631\u0627\u0631\u062F\u0627\u062F\u0647\u0627\u06CC \u062F\u0627\u0631\u0627\u06CC \u067E\u0631\u062F\u0627\u062E\u062A \u0628\u0639\u062F \u0627\u0632 \u06A9\u0645\u06CC\u0634\u0646 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u062F \u062A\u0627\u062F\u06CC\u06D0 \u0644\u0631\u0648\u0646\u06A9\u064A \u062A\u0693\u0648\u0646\u0648\u0646\u0647 \u062F \u0685\u0627\u0646\u06AB\u06D0 \u0644\u0647 \u06A9\u0645\u06D0\u0634\u0646 \u0648\u0631\u0648\u0633\u062A\u0647 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  otherIncome: ["Other income (AFN)", "\u0633\u0627\u06CC\u0631 \u0639\u0648\u0627\u06CC\u062F (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u0646\u0648\u0631 \u0639\u0648\u0627\u06CC\u062F (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  otherIncomeSource: ["Other income", "\u0633\u0627\u06CC\u0631 \u0639\u0648\u0627\u06CC\u062F", "\u0646\u0648\u0631 \u0639\u0648\u0627\u06CC\u062F"],
  contractPayment: ["Contract payment", "\u067E\u0631\u062F\u0627\u062E\u062A \u0642\u0631\u0627\u0631\u062F\u0627\u062F", "\u062F \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u062A\u0627\u062F\u06CC\u0647"],
  source: ["Income source", "\u0645\u0646\u0628\u0639 \u0639\u0648\u0627\u06CC\u062F", "\u062F \u0639\u0648\u0627\u06CC\u062F\u0648 \u0633\u0631\u0686\u06CC\u0646\u0647"],
  sourceDetail: ["Contract / reason / payer", "\u0642\u0631\u0627\u0631\u062F\u0627\u062F / \u062F\u0644\u06CC\u0644 / \u067E\u0631\u062F\u0627\u062E\u062A\u200C\u06A9\u0646\u0646\u062F\u0647", "\u0642\u0631\u0627\u0631\u062F\u0627\u062F / \u0644\u0627\u0645\u0644 / \u062A\u0627\u062F\u06CC\u0647 \u06A9\u0648\u0648\u0646\u06A9\u06CC"],
  accountName: ["Account received into", "\u062D\u0633\u0627\u0628 \u062F\u0631\u06CC\u0627\u0641\u062A\u200C\u06A9\u0646\u0646\u062F\u0647", "\u062A\u0631\u0644\u0627\u0633\u0647 \u06A9\u0648\u0648\u0646\u06A9\u06CC \u062D\u0633\u0627\u0628"],
  receiptCount: ["Receipts", "\u062A\u0639\u062F\u0627\u062F \u062F\u0631\u06CC\u0627\u0641\u062A\u06CC\u200C\u0647\u0627", "\u062F \u062A\u0631\u0644\u0627\u0633\u0647 \u0634\u0648\u0648 \u0634\u0645\u06D0\u0631"],
  byAccount: ["Income by account", "\u0639\u0648\u0627\u06CC\u062F \u0628\u0647 \u062A\u0641\u06A9\u06CC\u06A9 \u062D\u0633\u0627\u0628", "\u062F \u062D\u0633\u0627\u0628 \u0644\u0647 \u0645\u062E\u06D0 \u0639\u0648\u0627\u06CC\u062F"],
  originalAmount: ["Contract amount before discount (AFN)", "\u0645\u0628\u0644\u063A \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u0642\u0628\u0644 \u0627\u0632 \u062A\u062E\u0641\u06CC\u0641 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u062F \u062A\u062E\u0641\u06CC\u0641 \u0645\u062E\u06A9\u06D0 \u062F \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u0645\u0628\u0644\u063A (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  discountAmount: ["Discount given (AFN)", "\u062A\u062E\u0641\u06CC\u0641 \u062F\u0627\u062F\u0647\u200C\u0634\u062F\u0647 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u0648\u0631\u06A9\u0693\u0644 \u0634\u0648\u06CC \u062A\u062E\u0641\u06CC\u0641 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  branchIncome: ["Branch payment", "\u067E\u0631\u062F\u0627\u062E\u062A \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC", "\u062F \u0685\u0627\u0646\u06AB\u06D0 \u062A\u0627\u062F\u06CC\u0647"],
  technicianIncome: ["Technician payment", "\u067E\u0631\u062F\u0627\u062E\u062A \u062A\u062E\u0646\u06CC\u06A9\u0631", "\u062F \u062A\u062E\u0646\u06CC\u06A9\u0631 \u062A\u0627\u062F\u06CC\u0647"],
  unassignedAccount: ["No account recorded", "\u062D\u0633\u0627\u0628 \u062B\u0628\u062A \u0646\u0634\u062F\u0647", "\u062D\u0633\u0627\u0628 \u0646\u0647 \u062F\u06CC \u062B\u0628\u062A \u0634\u0648\u06CC"],
  incomeNote: ["Contracts whose first payment is in the selected period show their full value after discount and branch commission, even if partly paid. Account totals and receipt details show money actually received. Transfers and opening balances are excluded.", "\u0642\u0631\u0627\u0631\u062F\u0627\u062F\u0647\u0627\u06CC\u06CC \u06A9\u0647 \u0627\u0648\u0644\u06CC\u0646 \u067E\u0631\u062F\u0627\u062E\u062A\u200C\u0634\u0627\u0646 \u062F\u0631 \u062F\u0648\u0631\u0647 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u0627\u0633\u062A \u0628\u0627 \u0645\u0628\u0644\u063A \u06A9\u0627\u0645\u0644 \u0628\u0639\u062F \u0627\u0632 \u062A\u062E\u0641\u06CC\u0641 \u0648 \u06A9\u0645\u06CC\u0634\u0646 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC \u0646\u0634\u0627\u0646 \u062F\u0627\u062F\u0647 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F\u060C \u062D\u062A\u06CC \u0627\u06AF\u0631 \u067E\u0631\u062F\u0627\u062E\u062A \u0642\u0633\u0645\u06CC \u0628\u0627\u0634\u062F. \u062C\u0645\u0639 \u062D\u0633\u0627\u0628\u200C\u0647\u0627 \u0648 \u062C\u0632\u0626\u06CC\u0627\u062A \u062F\u0631\u06CC\u0627\u0641\u062A\u06CC \u0641\u0642\u0637 \u067E\u0648\u0644 \u0648\u0627\u0642\u0639\u0627\u064B \u062F\u0631\u06CC\u0627\u0641\u062A\u200C\u0634\u062F\u0647 \u0631\u0627 \u0646\u0634\u0627\u0646 \u0645\u06CC\u200C\u062F\u0647\u0646\u062F. \u0627\u0646\u062A\u0642\u0627\u0644\u0627\u062A \u0648 \u0645\u0627\u0646\u062F\u0647 \u0622\u063A\u0627\u0632\u06CC\u0646 \u0634\u0627\u0645\u0644 \u0646\u06CC\u0633\u062A\u0646\u062F.", "\u0647\u063A\u0647 \u062A\u0693\u0648\u0646\u0648\u0646\u0647 \u0686\u06D0 \u0644\u0648\u0645\u0693\u06CD \u062A\u0627\u062F\u06CC\u0647 \u06CC\u06D0 \u067E\u0647 \u067C\u0627\u06A9\u0644\u06D0 \u0645\u0648\u062F\u0647 \u06A9\u06D0 \u0634\u0648\u06D0 \u062F \u062A\u062E\u0641\u06CC\u0641 \u0627\u0648 \u0685\u0627\u0646\u06AB\u06D0 \u062F \u06A9\u0645\u06D0\u0634\u0646 \u0648\u0631\u0648\u0633\u062A\u0647 \u067E\u0647 \u0628\u0634\u067E\u0693 \u0627\u0631\u0632\u069A\u062A \u069A\u0648\u062F\u0644 \u06A9\u06D0\u0696\u064A\u060C \u06A9\u0647 \u0685\u0647 \u0647\u0645 \u062A\u0627\u062F\u06CC\u0647 \u062C\u0632\u0648\u064A \u0648\u064A. \u062F \u062D\u0633\u0627\u0628\u0648\u0646\u0648 \u067C\u0648\u0644\u067C\u0627\u0644 \u0627\u0648 \u062F \u0631\u0633\u06CC\u062F\u0648\u0646\u0648 \u062C\u0632\u06CC\u0627\u062A \u06CC\u0648\u0627\u0632\u06D0 \u062A\u0631\u0644\u0627\u0633\u0647 \u0634\u0648\u06D0 \u067E\u06CC\u0633\u06D0 \u069A\u064A\u064A. \u0627\u0646\u062A\u0642\u0627\u0644\u0648\u0646\u0647 \u0627\u0648 \u0644\u0648\u0645\u0693\u0646\u06CC \u0628\u06CC\u0644\u0627\u0646\u0633 \u0646\u0647 \u0634\u0627\u0645\u0644\u06D0\u0696\u064A."],
  renewals: ["Renewals", "\u062A\u0645\u062F\u06CC\u062F\u0647\u0627", "\u062A\u0645\u062F\u06CC\u062F\u0648\u0646\u0647"],
  renewalYear: ["One-year renewals", "\u062A\u0645\u062F\u06CC\u062F\u0647\u0627\u06CC \u06CC\u06A9\u200C\u0633\u0627\u0644\u0647", "\u06CC\u0648 \u06A9\u0644\u0646 \u062A\u0645\u062F\u06CC\u062F\u0648\u0646\u0647"],
  renewalHalfYear: ["Six-month renewals", "\u062A\u0645\u062F\u06CC\u062F\u0647\u0627\u06CC \u0634\u0634\u200C\u0645\u0627\u0647\u0647", "\u0634\u067E\u0696 \u0645\u06CC\u0627\u0634\u062A\u0646\u064A \u062A\u0645\u062F\u06CC\u062F\u0648\u0646\u0647"],
  renewalDetails: ["Renewal contract details", "\u062C\u0632\u0626\u06CC\u0627\u062A \u0642\u0631\u0627\u0631\u062F\u0627\u062F\u0647\u0627\u06CC \u062A\u0645\u062F\u06CC\u062F\u06CC", "\u062F \u062A\u0645\u062F\u06CC\u062F \u0634\u0648\u06CC\u0648 \u062A\u0693\u0648\u0646\u0648\u0646\u0648 \u062C\u0632\u06CC\u0627\u062A"],
  branchContractsNote: ["Installations and renewals are listed separately using each contract\u2019s start date. Superseded records are excluded. Payment is not required for inclusion.", "\u0646\u0635\u0628\u200C\u0647\u0627 \u0648 \u062A\u0645\u062F\u06CC\u062F\u0647\u0627 \u0628\u0631 \u0627\u0633\u0627\u0633 \u062A\u0627\u0631\u06CC\u062E \u0622\u063A\u0627\u0632 \u0647\u0631 \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u062C\u062F\u0627\u06AF\u0627\u0646\u0647 \u062F\u0631\u062C \u0645\u06CC\u200C\u0634\u0648\u0646\u062F. \u0646\u0633\u062E\u0647\u200C\u0647\u0627\u06CC \u0642\u0628\u0644\u06CC \u0634\u0627\u0645\u0644 \u0646\u06CC\u0633\u062A\u0646\u062F. \u067E\u0631\u062F\u0627\u062E\u062A \u0634\u0631\u0637 \u062F\u0631\u062C \u062F\u0631 \u06AF\u0632\u0627\u0631\u0634 \u0646\u06CC\u0633\u062A.", "\u0646\u0635\u0628\u0648\u0646\u0647 \u0627\u0648 \u062A\u0645\u062F\u06CC\u062F\u0648\u0646\u0647 \u062F \u0647\u0631 \u062A\u0693\u0648\u0646 \u062F \u067E\u06CC\u0644 \u0646\u06D0\u067C\u06D0 \u0644\u0647 \u0645\u062E\u06D0 \u062C\u0644\u0627 \u069A\u0648\u062F\u0644 \u06A9\u06D0\u0696\u064A. \u067E\u062E\u0648\u0627\u0646\u06CD \u0646\u0633\u062E\u06D0 \u0646\u0647 \u0634\u0627\u0645\u0644\u06D0\u0696\u064A. \u062A\u0627\u062F\u06CC\u0647 \u062F \u0634\u0627\u0645\u0644\u06D0\u062F\u0648 \u0634\u0631\u0637 \u0646\u0647 \u062F\u0647."],
  reporting: ["Reporting", "\u06AF\u0632\u0627\u0631\u0634\u200C\u062F\u0647\u06CC", "\u0631\u0627\u067E\u0648\u0631\u0648\u0646\u0647"],
  dashboard: ["Report dashboard", "\u062F\u0627\u0634\u0628\u0648\u0631\u062F \u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627", "\u062F \u0631\u0627\u067E\u0648\u0631\u0648\u0646\u0648 \u0689\u0634\u0628\u0648\u0631\u0689"],
  today: ["Today installation report", "\u06AF\u0632\u0627\u0631\u0634 \u0646\u0635\u0628 \u0627\u0645\u0631\u0648\u0632", "\u062F \u0646\u0646 \u0648\u0631\u0681\u06D0 \u062F \u0646\u0635\u0628 \u0631\u0627\u067E\u0648\u0631"],
  installations: ["Total installation report", "\u06AF\u0632\u0627\u0631\u0634 \u0645\u062C\u0645\u0648\u0639 \u0646\u0635\u0628\u200C\u0647\u0627", "\u062F \u067C\u0648\u0644\u0648 \u0646\u0635\u0628\u0648\u0646\u0648 \u0631\u0627\u067E\u0648\u0631"],
  ministry: ["Ministry weekly report", "\u06AF\u0632\u0627\u0631\u0634 \u0647\u0641\u062A\u06AF\u06CC \u0648\u0632\u0627\u0631\u062A", "\u062F \u0648\u0632\u0627\u0631\u062A \u0627\u0648\u0648\u0646\u06CC\u0632 \u0631\u0627\u067E\u0648\u0631"],
  salary: ["Salary report", "\u06AF\u0632\u0627\u0631\u0634 \u0645\u0639\u0627\u0634\u0627\u062A", "\u062F \u0645\u0639\u0627\u0634 \u0631\u0627\u067E\u0648\u0631"],
  inventory: ["Inventory report", "\u06AF\u0632\u0627\u0631\u0634 \u06AF\u062F\u0627\u0645", "\u062F \u06AB\u0648\u062F\u0627\u0645 \u0631\u0627\u067E\u0648\u0631"],
  branch: ["Branches report", "\u06AF\u0632\u0627\u0631\u0634 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC\u200C\u0647\u0627", "\u062F \u0685\u0627\u0646\u06AB\u0648 \u0631\u0627\u067E\u0648\u0631"],
  company: ["Transportation companies report", "\u06AF\u0632\u0627\u0631\u0634 \u0634\u0631\u06A9\u062A\u200C\u0647\u0627\u06CC \u062A\u0631\u0627\u0646\u0633\u067E\u0648\u0631\u062A\u06CC", "\u062F \u062A\u0631\u0627\u0646\u0633\u067E\u0648\u0631\u062A\u064A \u0634\u0631\u06A9\u062A\u0648\u0646\u0648 \u0631\u0627\u067E\u0648\u0631"],
  expenses: ["Expenses report", "\u06AF\u0632\u0627\u0631\u0634 \u0645\u0635\u0627\u0631\u0641", "\u062F \u0644\u06AB\u069A\u062A\u0648\u0646\u0648 \u0631\u0627\u067E\u0648\u0631"],
  generate: ["Generate report", "\u062A\u0648\u0644\u06CC\u062F \u06AF\u0632\u0627\u0631\u0634", "\u0631\u0627\u067E\u0648\u0631 \u062C\u0648\u0693 \u06A9\u0693\u0626"],
  history: ["Generated reports", "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627\u06CC \u062A\u0648\u0644\u06CC\u062F\u0634\u062F\u0647", "\u062C\u0648\u0693 \u0634\u0648\u064A \u0631\u0627\u067E\u0648\u0631\u0648\u0646\u0647"],
  save: ["Save report", "\u0630\u062E\u06CC\u0631\u0647 \u06AF\u0632\u0627\u0631\u0634", "\u0631\u0627\u067E\u0648\u0631 \u062E\u0648\u0646\u062F\u064A \u06A9\u0693\u0626"],
  saved: ["Report saved.", "\u06AF\u0632\u0627\u0631\u0634 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.", "\u0631\u0627\u067E\u0648\u0631 \u062E\u0648\u0646\u062F\u064A \u0634\u0648."],
  view: ["View", "\u0645\u0634\u0627\u0647\u062F\u0647", "\u0648\u06AB\u0648\u0631\u0626"],
  export: ["Export Excel", "\u062E\u0631\u0648\u062C\u06CC \u0627\u06A9\u0633\u0644", "\u0627\u06A9\u0633\u0644 \u0635\u0627\u062F\u0631 \u06A9\u0693\u0626"],
  print: ["Print / Save PDF", "\u0686\u0627\u067E / \u0630\u062E\u06CC\u0631\u0647 PDF", "\u0686\u0627\u067E / PDF \u062E\u0648\u0646\u062F\u064A \u06A9\u0693\u0626"],
  start: ["Start date", "\u062A\u0627\u0631\u06CC\u062E \u0622\u063A\u0627\u0632", "\u062F \u067E\u06CC\u0644 \u0646\u06D0\u067C\u0647"],
  end: ["End date", "\u062A\u0627\u0631\u06CC\u062E \u067E\u0627\u06CC\u0627\u0646", "\u062F \u067E\u0627\u06CC \u0646\u06D0\u067C\u0647"],
  allTime: ["All time", "\u062A\u0645\u0627\u0645 \u062F\u0648\u0631\u0647\u200C\u0647\u0627", "\u067C\u0648\u0644 \u0648\u062E\u062A"],
  all: ["All", "\u0647\u0645\u0647", "\u067C\u0648\u0644"],
  mainOffice: ["Main office", "\u062F\u0641\u062A\u0631 \u0645\u0631\u06A9\u0632\u06CC", "\u0645\u0631\u06A9\u0632\u064A \u062F\u0641\u062A\u0631"],
  branchName: ["Branch name", "\u0646\u0627\u0645 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC", "\u062F \u0685\u0627\u0646\u06AB\u06D0 \u0646\u0648\u0645"],
  employee: ["Employee", "\u06A9\u0627\u0631\u0645\u0646\u062F", "\u06A9\u0627\u0631\u06A9\u0648\u0648\u0646\u06A9\u06CC"],
  companyName: ["Company name", "\u0646\u0627\u0645 \u0634\u0631\u06A9\u062A", "\u062F \u0634\u0631\u06A9\u062A \u0646\u0648\u0645"],
  term: ["Contract term (months)", "\u0645\u062F\u062A \u0642\u0631\u0627\u0631\u062F\u0627\u062F (\u0645\u0627\u0647)", "\u062F \u062A\u0693\u0648\u0646 \u0645\u0648\u062F\u0647 (\u0645\u06CC\u0627\u0634\u062A\u06D0)"],
  month: ["Salary month", "\u0645\u0627\u0647 \u0645\u0639\u0627\u0634", "\u062F \u0645\u0639\u0627\u0634 \u0645\u06CC\u0627\u0634\u062A"],
  mode: ["Report type", "\u0646\u0648\u0639 \u06AF\u0632\u0627\u0631\u0634", "\u062F \u0631\u0627\u067E\u0648\u0631 \u0689\u0648\u0644"],
  finance: ["Finance report", "\u06AF\u0632\u0627\u0631\u0634 \u0645\u0627\u0644\u06CC", "\u0645\u0627\u0644\u064A \u0631\u0627\u067E\u0648\u0631"],
  date: ["Date", "\u062A\u0627\u0631\u06CC\u062E", "\u0646\u06D0\u067C\u0647"],
  plate: ["Plate number", "\u0646\u0645\u0628\u0631 \u067E\u0644\u06CC\u062A", "\u062F \u067E\u0644\u06D0\u067C \u0634\u0645\u06D0\u0631\u0647"],
  contract: ["Contract number", "\u0646\u0645\u0628\u0631 \u0642\u0631\u0627\u0631\u062F\u0627\u062F", "\u062F \u062A\u0693\u0648\u0646 \u0634\u0645\u06D0\u0631\u0647"],
  imei: ["Device IMEI", "IMEI \u062F\u0633\u062A\u06AF\u0627\u0647", "\u062F \u0648\u0633\u06CC\u0644\u06D0 IMEI"],
  sim: ["SIM number", "\u0634\u0645\u0627\u0631\u0647 \u0633\u06CC\u0645", "\u062F \u0633\u06CC\u0645 \u0634\u0645\u06D0\u0631\u0647"],
  technician: ["Technician", "\u062A\u062E\u0646\u06CC\u06A9\u0631", "\u062A\u062E\u0646\u06CC\u06A9\u0631"],
  count: ["Installations", "\u062A\u0639\u062F\u0627\u062F \u0646\u0635\u0628", "\u0646\u0635\u0628\u0648\u0646\u0647"],
  year: ["One-year contracts", "\u0642\u0631\u0627\u0631\u062F\u0627\u062F\u0647\u0627\u06CC \u06CC\u06A9\u200C\u0633\u0627\u0644\u0647", "\u06CC\u0648 \u06A9\u0644\u0646 \u062A\u0693\u0648\u0646\u0648\u0646\u0647"],
  halfYear: ["Six-month contracts", "\u0642\u0631\u0627\u0631\u062F\u0627\u062F\u0647\u0627\u06CC \u0634\u0634\u200C\u0645\u0627\u0647\u0647", "\u0634\u067E\u0696 \u0645\u06CC\u0627\u0634\u062A\u0646\u064A \u062A\u0693\u0648\u0646\u0648\u0646\u0647"],
  total: ["Total (AFN)", "\u0645\u062C\u0645\u0648\u0639 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u067C\u0648\u0644\u067C\u0627\u0644 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  paid: ["Paid (AFN)", "\u067E\u0631\u062F\u0627\u062E\u062A\u200C\u0634\u062F\u0647 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u0648\u0631\u06A9\u0693\u0644 \u0634\u0648\u064A (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  remaining: ["Remaining (AFN)", "\u0628\u0627\u0642\u06CC\u200C\u0645\u0627\u0646\u062F\u0647 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u067E\u0627\u062A\u06D0 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  monthlySalary: ["Monthly salary (AFN)", "\u0645\u0639\u0627\u0634 \u0645\u0627\u0647\u0627\u0646\u0647 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u0645\u06CC\u0627\u0634\u062A\u0646\u06CC \u0645\u0639\u0627\u0634 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  totalPaid: ["All salary payments (AFN)", "\u0645\u062C\u0645\u0648\u0639 \u067E\u0631\u062F\u0627\u062E\u062A \u0645\u0639\u0627\u0634 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u067C\u0648\u0644 \u0648\u0631\u06A9\u0693\u0644 \u0634\u0648\u064A \u0645\u0639\u0627\u0634\u0648\u0646\u0647 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  payments: ["Payment history", "\u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u067E\u0631\u062F\u0627\u062E\u062A\u200C\u0647\u0627", "\u062F \u062A\u0627\u062F\u06CC\u0627\u062A\u0648 \u062A\u0627\u0631\u06CC\u062E"],
  received: ["Received from branch (AFN)", "\u062F\u0631\u06CC\u0627\u0641\u062A\u06CC \u0627\u0632 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u0644\u0647 \u0685\u0627\u0646\u06AB\u06D0 \u062A\u0631\u0644\u0627\u0633\u0647 \u0634\u0648\u064A (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  commission: ["Commission (AFN)", "\u06A9\u0645\u06CC\u0634\u0646 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u06A9\u0645\u06D0\u0634\u0646 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  closing: ["Branch balance at end date (AFN)", "\u0645\u0627\u0646\u062F\u0647 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC \u062F\u0631 \u062A\u0627\u0631\u06CC\u062E \u067E\u0627\u06CC\u0627\u0646 (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u062F \u067E\u0627\u06CC \u0646\u06D0\u067C\u06D0 \u062F \u0685\u0627\u0646\u06AB\u06D0 \u067E\u0627\u062A\u06D0 \u067E\u06CC\u0633\u06D0 (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  amount: ["Amount (AFN)", "\u0645\u0628\u0644\u063A (\u0627\u0641\u063A\u0627\u0646\u06CC)", "\u0645\u0628\u0644\u063A (\u0627\u0641\u063A\u0627\u0646\u06CD)"],
  reason: ["Reason", "\u062F\u0644\u06CC\u0644", "\u0644\u0627\u0645\u0644"],
  responsible: ["Responsible for", "\u0645\u0633\u0624\u0648\u0644", "\u0645\u0633\u0624\u0648\u0644"],
  model: ["Device model", "\u0645\u062F\u0644 \u062F\u0633\u062A\u06AF\u0627\u0647", "\u062F \u0648\u0633\u06CC\u0644\u06D0 \u0645\u0627\u0689\u0644"],
  brand: ["Device brand", "\u0628\u0631\u0646\u062F \u062F\u0633\u062A\u06AF\u0627\u0647", "\u062F \u0648\u0633\u06CC\u0644\u06D0 \u0628\u0631\u0627\u0646\u0689"],
  provider: ["SIM provider", "\u0634\u0631\u06A9\u062A \u0633\u06CC\u0645", "\u062F \u0633\u06CC\u0645 \u0634\u0631\u06A9\u062A"],
  quantity: ["Quantity", "\u062A\u0639\u062F\u0627\u062F", "\u0634\u0645\u06D0\u0631"],
  movement: ["Movement", "\u0646\u0648\u0639 \u062D\u0631\u06A9\u062A", "\u062F \u062D\u0631\u06A9\u062A \u0689\u0648\u0644"],
  stockIn: ["Added to stock", "\u0627\u0641\u0632\u0648\u062F\u0647\u200C\u0634\u062F\u0647 \u0628\u0647 \u06AF\u062F\u0627\u0645", "\u06AB\u0648\u062F\u0627\u0645 \u062A\u0647 \u0627\u0636\u0627\u0641\u0647 \u0634\u0648\u064A"],
  assigned: ["Assigned", "\u062A\u062E\u0635\u06CC\u0635\u200C\u0634\u062F\u0647", "\u0633\u067E\u0627\u0631\u0644 \u0634\u0648\u064A"],
  sold: ["Sold", "\u0641\u0631\u0648\u062E\u062A\u0647\u200C\u0634\u062F\u0647", "\u067E\u0644\u0648\u0631\u0644 \u0634\u0648\u064A"],
  devicesAdded: ["Devices added", "\u062F\u0633\u062A\u06AF\u0627\u0647\u200C\u0647\u0627\u06CC \u0627\u0641\u0632\u0648\u062F\u0647\u200C\u0634\u062F\u0647", "\u0627\u0636\u0627\u0641\u0647 \u0634\u0648\u06D0 \u0648\u0633\u06CC\u0644\u06D0"],
  simsAdded: ["SIM cards added", "\u0633\u06CC\u0645\u200C\u0647\u0627\u06CC \u0627\u0641\u0632\u0648\u062F\u0647\u200C\u0634\u062F\u0647", "\u0627\u0636\u0627\u0641\u0647 \u0634\u0648\u064A \u0633\u06CC\u0645\u0648\u0646\u0647"],
  devicesAssigned: ["Devices assigned", "\u062F\u0633\u062A\u06AF\u0627\u0647\u200C\u0647\u0627\u06CC \u062A\u062E\u0635\u06CC\u0635\u200C\u0634\u062F\u0647", "\u0633\u067E\u0627\u0631\u0644 \u0634\u0648\u06D0 \u0648\u0633\u06CC\u0644\u06D0"],
  simsAssigned: ["SIM cards assigned", "\u0633\u06CC\u0645\u200C\u0647\u0627\u06CC \u062A\u062E\u0635\u06CC\u0635\u200C\u0634\u062F\u0647", "\u0633\u067E\u0627\u0631\u0644 \u0634\u0648\u064A \u0633\u06CC\u0645\u0648\u0646\u0647"],
  device: ["Device", "\u062F\u0633\u062A\u06AF\u0627\u0647", "\u0648\u0633\u06CC\u0644\u0647"],
  simCard: ["SIM card", "\u0633\u06CC\u0645\u200C\u06A9\u0627\u0631\u062A", "\u0633\u06CC\u0645 \u06A9\u0627\u0631\u062A"],
  kind: ["Item type", "\u0646\u0648\u0639 \u062C\u0646\u0633", "\u062F \u062A\u0648\u06A9\u064A \u0689\u0648\u0644"],
  byBranch: ["Installations by branch", "\u0646\u0635\u0628\u200C\u0647\u0627 \u0628\u0647 \u062A\u0641\u06A9\u06CC\u06A9 \u0646\u0645\u0627\u06CC\u0646\u062F\u06AF\u06CC", "\u062F \u0685\u0627\u0646\u06AB\u0648 \u0644\u0647 \u0645\u062E\u06D0 \u0646\u0635\u0628\u0648\u0646\u0647"],
  details: ["Details", "\u062C\u0632\u0626\u06CC\u0627\u062A", "\u062C\u0632\u06CC\u0627\u062A"],
  generated: ["Generated at", "\u062A\u0627\u0631\u06CC\u062E \u062A\u0648\u0644\u06CC\u062F", "\u062F \u062C\u0648\u0693\u06D0\u062F\u0648 \u0646\u06D0\u067C\u0647"],
  empty: ["No records in this report.", "\u062F\u0631 \u0627\u06CC\u0646 \u06AF\u0632\u0627\u0631\u0634 \u062B\u0628\u062A \u0645\u0648\u062C\u0648\u062F \u0646\u06CC\u0633\u062A.", "\u067E\u0647 \u062F\u06D0 \u0631\u0627\u067E\u0648\u0631 \u06A9\u06D0 \u062B\u0628\u062A \u0646\u0634\u062A\u0647."],
  invalid: ["Select the required entry and a valid date range.", "\u06AF\u0632\u06CC\u0646\u0647 \u0636\u0631\u0648\u0631\u06CC \u0648 \u0645\u062D\u062F\u0648\u062F\u0647 \u062A\u0627\u0631\u06CC\u062E \u0645\u0639\u062A\u0628\u0631 \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F.", "\u0627\u0693\u06CC\u0646 \u0645\u0648\u0631\u062F \u0627\u0648 \u0645\u0639\u062A\u0628\u0631\u06D0 \u0646\u06D0\u067C\u06D0 \u0648\u067C\u0627\u06A9\u0626."],
  loading: ["Loading\u2026", "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC\u2026", "\u0628\u0627\u0631\u06D0\u0696\u064A\u2026"],
  ministryNote: ["Draft data report. The official Ministry design has not been provided yet.", "\u06AF\u0632\u0627\u0631\u0634 \u0645\u0633\u0648\u062F\u0647 \u0627\u0637\u0644\u0627\u0639\u0627\u062A. \u0637\u0631\u062D \u0631\u0633\u0645\u06CC \u0648\u0632\u0627\u0631\u062A \u0647\u0646\u0648\u0632 \u0627\u0631\u0627\u0626\u0647 \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.", "\u062F \u0645\u0639\u0644\u0648\u0645\u0627\u062A\u0648 \u0645\u0633\u0648\u062F\u0647 \u0631\u0627\u067E\u0648\u0631. \u062F \u0648\u0632\u0627\u0631\u062A \u0631\u0633\u0645\u064A \u0689\u06CC\u0632\u0627\u06CC\u0646 \u0644\u0627 \u0646\u0647 \u062F\u06CC \u0648\u0631\u06A9\u0693\u0644 \u0634\u0648\u06CC."],
  installationNote: ["Installations use the contract start date. Renewals and superseded edits are excluded.", "\u0646\u0635\u0628\u200C\u0647\u0627 \u0628\u0631 \u0627\u0633\u0627\u0633 \u062A\u0627\u0631\u06CC\u062E \u0622\u063A\u0627\u0632 \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u0627\u0633\u062A. \u062A\u0645\u062F\u06CC\u062F\u0647\u0627 \u0648 \u0646\u0633\u062E\u0647\u200C\u0647\u0627\u06CC \u0642\u0628\u0644\u06CC \u0648\u06CC\u0631\u0627\u06CC\u0634\u200C\u0634\u062F\u0647 \u0634\u0627\u0645\u0644 \u0646\u06CC\u0633\u062A\u0646\u062F.", "\u0646\u0635\u0628\u0648\u0646\u0647 \u062F \u062A\u0693\u0648\u0646 \u062F \u067E\u06CC\u0644 \u0646\u06D0\u067C\u06D0 \u067E\u0631 \u0628\u0646\u0633\u067C \u062F\u064A. \u062A\u0645\u062F\u06CC\u062F\u0648\u0646\u0647 \u0627\u0648 \u067E\u062E\u0648\u0627\u0646\u06CD \u0633\u0645\u06D0 \u0634\u0648\u06D0 \u0646\u0633\u062E\u06D0 \u0646\u0647 \u0634\u0627\u0645\u0644\u06D0\u0696\u064A."],
  salaryNote: ["Remaining is for the selected month, using the employee\u2019s current monthly salary. Payment history includes all dates.", "\u0628\u0627\u0642\u06CC\u200C\u0645\u0627\u0646\u062F\u0647 \u0628\u0631\u0627\u06CC \u0645\u0627\u0647 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u0628\u0631 \u0627\u0633\u0627\u0633 \u0645\u0639\u0627\u0634 \u0645\u0627\u0647\u0627\u0646\u0647 \u0641\u0639\u0644\u06CC \u0627\u0633\u062A. \u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u0634\u0627\u0645\u0644 \u0647\u0645\u0647 \u067E\u0631\u062F\u0627\u062E\u062A\u200C\u0647\u0627 \u0627\u0633\u062A.", "\u067E\u0627\u062A\u06D0 \u0645\u0639\u0627\u0634 \u062F \u067C\u0627\u06A9\u0644\u06D0 \u0645\u06CC\u0627\u0634\u062A\u06D0 \u0627\u0648 \u0627\u0648\u0633\u0646\u064A \u0645\u06CC\u0627\u0634\u062A\u0646\u064A \u0645\u0639\u0627\u0634 \u067E\u0631 \u0628\u0646\u0633\u067C \u062F\u06CC. \u062A\u0627\u0631\u06CC\u062E\u0686\u0647 \u067C\u0648\u0644\u06D0 \u062A\u0627\u062F\u06CC\u06D0 \u069A\u064A\u064A."],
  commissionNote: ["Commission uses the fixed branch amount per contract when no recorded allocation exists; older percentage settings retain their original calculation. Closing balance follows Finance; company-owned debts are excluded.", "\u062F\u0631 \u0646\u0628\u0648\u062F \u062A\u062E\u0635\u06CC\u0635 \u062B\u0628\u062A\u200C\u0634\u062F\u0647\u060C \u06A9\u0645\u06CC\u0634\u0646 \u0628\u0631 \u0627\u0633\u0627\u0633 \u0645\u0628\u0644\u063A \u062B\u0627\u0628\u062A \u0647\u0631 \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u0627\u0633\u062A\u061B \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0641\u06CC\u0635\u062F\u06CC \u0642\u0628\u0644\u06CC \u062D\u0641\u0638 \u0645\u06CC\u200C\u0634\u0648\u062F. \u0645\u0627\u0646\u062F\u0647 \u0645\u0637\u0627\u0628\u0642 \u0628\u062E\u0634 \u0645\u0627\u0644\u06CC \u0627\u0633\u062A \u0648 \u0628\u062F\u0647\u06CC \u0634\u0631\u06A9\u062A\u200C\u0647\u0627 \u0634\u0627\u0645\u0644 \u0646\u06CC\u0633\u062A.", "\u06A9\u0647 \u062B\u0628\u062A \u0634\u0648\u06CC \u062A\u062E\u0635\u06CC\u0635 \u0646\u0647 \u0648\u064A\u060C \u06A9\u0645\u06D0\u0634\u0646 \u062F \u0647\u0631 \u062A\u0693\u0648\u0646 \u062F \u062B\u0627\u0628\u062A \u0645\u0628\u0644\u063A \u067E\u0631 \u0628\u0646\u0633\u067C \u062F\u06CC\u061B \u067E\u062E\u0648\u0627\u0646\u06CD \u0633\u0644\u0646\u06D0 \u0633\u0627\u062A\u0644 \u06A9\u06D0\u0696\u064A. \u067E\u0627\u062A\u06D0 \u067E\u06CC\u0633\u06D0 \u062F \u0645\u0627\u0644\u064A \u0628\u0631\u062E\u06D0 \u0645\u0637\u0627\u0628\u0642 \u062F\u064A\u061B \u062F \u0634\u0631\u06A9\u062A\u0648\u0646\u0648 \u067E\u0648\u0631\u0648\u0646\u0647 \u0646\u0647 \u0634\u0627\u0645\u0644\u06D0\u0696\u064A."],
  periodNote: ["Installations and receipts use the selected period. Closing balance includes all earlier unpaid contracts through the end date.", "\u0646\u0635\u0628\u200C\u0647\u0627 \u0648 \u062F\u0631\u06CC\u0627\u0641\u062A\u200C\u0647\u0627 \u0645\u0631\u0628\u0648\u0637 \u062F\u0648\u0631\u0647 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u0627\u0633\u062A. \u0645\u0627\u0646\u062F\u0647 \u0634\u0627\u0645\u0644 \u0642\u0631\u0627\u0631\u062F\u0627\u062F\u0647\u0627\u06CC \u067E\u0631\u062F\u0627\u062E\u062A\u200C\u0646\u0634\u062F\u0647 \u0642\u0628\u0644\u06CC \u062A\u0627 \u067E\u0627\u06CC\u0627\u0646 \u062F\u0648\u0631\u0647 \u0627\u0633\u062A.", "\u0646\u0635\u0628\u0648\u0646\u0647 \u0627\u0648 \u062A\u0631\u0644\u0627\u0633\u0647 \u0634\u0648\u06D0 \u067E\u06CC\u0633\u06D0 \u062F \u067C\u0627\u06A9\u0644\u06D0 \u0645\u0648\u062F\u06D0 \u062F\u064A. \u067E\u0627\u062A\u06D0 \u067E\u06CC\u0633\u06D0 \u062F \u067E\u0627\u06CC \u0646\u06D0\u067C\u06D0 \u062A\u0631 \u0645\u062E\u0647 \u067C\u0648\u0644 \u0646\u0627\u062A\u0627\u062F\u06CC\u0647 \u0634\u0648\u064A \u062A\u0693\u0648\u0646\u0648\u0646\u0647 \u0631\u0627\u0646\u063A\u0627\u0693\u064A."]
};
var reportText = (language) => Object.fromEntries(Object.entries(labels2).map(([k, v]) => [k, v[{ en: 0, fa: 1, ps: 2 }[language] ?? 0]]));

// src/features/reporting/ReportingPage.jsx
import { Fragment as Fragment2, jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
var tables = { contracts: "contracts", branches: "branches", technicians: "technicians", employees: "employees", companies: "transportation_companies", accounts: "money_accounts", finance: "finance_records", expenses: "expenses", stock: "inventory_stock", bd: "branch_device_assignments", bs: "branch_sim_assignments", td: "technician_device_assignments", ts: "technician_sim_assignments", sales: "sales" };
var defaults = () => ({ allTime: true, start: localToday(), end: localToday(), branchId: "", companyId: "", employeeId: "", term: "", month: localToday().slice(0, 7), mode: "installations", expenseCategories: [] });
function ExpenseCategoryFilter({ filters, setFilters, text }) {
  const selected = filters.expenseCategories || [];
  const toggle = (category) => setFilters({ ...filters, expenseCategories: selected.includes(category) ? selected.filter((value) => value !== category) : [...selected, category] });
  return /* @__PURE__ */ jsxs3("fieldset", { className: "sm:col-span-2 lg:col-span-3 rounded-xl border border-slate-200 p-4", children: [
    /* @__PURE__ */ jsx3("legend", { className: "px-2 text-sm font-semibold", children: text.categories }),
    /* @__PURE__ */ jsxs3("label", { className: "mb-3 flex items-center gap-2 font-semibold", children: [
      /* @__PURE__ */ jsx3("input", { type: "checkbox", checked: !selected.length, onChange: () => setFilters({ ...filters, expenseCategories: [] }) }),
      text.allCategories
    ] }),
    /* @__PURE__ */ jsx3("div", { className: "grid gap-2 sm:grid-cols-2 lg:grid-cols-3", children: expenseCategories.map((category) => /* @__PURE__ */ jsxs3("label", { className: "flex items-center gap-2 text-sm", children: [
      /* @__PURE__ */ jsx3("input", { type: "checkbox", checked: selected.includes(category), onChange: () => toggle(category) }),
      category
    ] }, category)) })
  ] });
}
var reportValue = (value, t) => typeof value === "string" && value.startsWith("@") ? t[value.slice(1)] || value.slice(1) : typeof value === "number" ? value.toLocaleString(void 0, { maximumFractionDigits: 2 }) : value ?? "\u2014";
var reportCss = `.report-document{font-family:Arial,sans-serif;color:#14243d;background:white;padding:30px}.report-document h1{font-size:27px;border-bottom:4px solid #ff7913;padding-bottom:16px}.report-document .report-meta{color:#64748b;font-size:12px}.report-document .report-summary{display:flex;flex-wrap:wrap;gap:16px;padding:20px 0}.report-document .report-summary>div{background:#f1f5f9;padding:12px;min-width:150px}.report-document .report-summary strong{display:block;font-size:20px;margin-top:8px}.report-document table{border-collapse:collapse;width:100%;font-size:12px}.report-document th{background:#14243d;color:white}.report-document td,.report-document th{padding:10px;border:1px solid #e2e8f0;text-align:start;overflow-wrap:anywhere}.report-document h2{font-size:18px;margin-top:26px}.report-document .report-scroll{overflow:auto}.report-document .report-note{font-size:12px;color:#64748b;margin:10px 0}@page{size:A4 landscape;margin:12mm}@media print{.report-document{padding:0}.report-document .report-scroll{overflow:visible}.report-document tr{break-inside:avoid}.report-document thead{display:table-header-group}}`;
function ReportDocument({ report, language }) {
  if (report.ministry) return /* @__PURE__ */ jsx3(MinistryDocument, { report, language });
  const t = reportText(language), f = report.filters;
  return /* @__PURE__ */ jsxs3("article", { className: "report-document", dir: language === "en" ? "ltr" : "rtl", children: [
    /* @__PURE__ */ jsx3("h1", { children: t[report.kind] }),
    /* @__PURE__ */ jsxs3("p", { className: "report-meta", children: [
      t.generated,
      ": ",
      report.generatedAt.replace("T", " ").slice(0, 19),
      " UTC"
    ] }),
    /* @__PURE__ */ jsxs3("p", { className: "report-meta", children: [
      report.kind === "salary" ? `${t.month}: ${f.month}` : f.allTime ? t.allTime : `${t.start}: ${f.start} \u2014 ${t.end}: ${f.end}`,
      f.term ? ` \xB7 ${t.term}: ${f.term}` : ""
    ] }),
    /* @__PURE__ */ jsx3("div", { className: "report-summary", children: report.summary.map(([key, value], i) => /* @__PURE__ */ jsxs3("div", { children: [
      t[key],
      /* @__PURE__ */ jsx3("strong", { children: reportValue(value, t) })
    ] }, i)) }),
    report.notes.map((key) => /* @__PURE__ */ jsx3("p", { className: "report-note", children: t[key] }, key)),
    report.sections.map((section, i) => /* @__PURE__ */ jsxs3("section", { children: [
      /* @__PURE__ */ jsxs3("h2", { children: [
        t[section.title],
        " (",
        section.rows.length,
        ")"
      ] }),
      /* @__PURE__ */ jsx3("div", { className: "report-scroll", children: /* @__PURE__ */ jsxs3("table", { children: [
        /* @__PURE__ */ jsx3("thead", { children: /* @__PURE__ */ jsx3("tr", { children: section.columns.map((key) => /* @__PURE__ */ jsx3("th", { children: t[key] }, key)) }) }),
        /* @__PURE__ */ jsx3("tbody", { children: section.rows.map((row, j) => /* @__PURE__ */ jsx3("tr", { children: section.columns.map((key) => /* @__PURE__ */ jsx3("td", { children: reportValue(row[key], t) }, key)) }, j)) })
      ] }) }),
      !section.rows.length && /* @__PURE__ */ jsx3("p", { children: t.empty })
    ] }, i))
  ] });
}
function printReport(report, language) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;left:-10000px;width:1200px;height:900px";
  document.body.appendChild(frame);
  frame.onload = () => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 6e4);
  };
  frame.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><title>Report</title><style>' + (report.ministry ? ministryCss : reportCss) + "</style></head><body>" + renderToStaticMarkup(/* @__PURE__ */ jsx3(ReportDocument, { report, language })) + "</body></html>";
}
async function exportReport(report, language) {
  if (report.ministry) return exportMinistry(report, language);
  const t = reportText(language), wb = XLSX.utils.book_new();
  const summary = [[t[report.kind]], [t.generated, report.generatedAt], [t.start, report.filters.allTime ? t.allTime : report.filters.start], [t.end, report.filters.allTime ? t.allTime : report.filters.end], ...report.summary.map(([key, v]) => [t[key], reportValue(v, t)]), ...report.notes.map((key) => [t[key]])];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), "Summary");
  report.sections.forEach((section, i) => {
    const sheet = XLSX.utils.aoa_to_sheet([section.columns.map((k) => t[k]), ...section.rows.map((row) => section.columns.map((k) => typeof row[k] === "number" ? row[k] : reportValue(row[k], t)))]);
    sheet["!cols"] = section.columns.map(() => ({ wch: 24 }));
    XLSX.utils.book_append_sheet(wb, sheet, `${i + 1} ${t[section.title]}`.slice(0, 31));
  });
  XLSX.writeFile(wb, `report-${report.kind}-${report.generatedAt.slice(0, 10)}.xlsx`);
}
function ReportingPage({ t: appText }) {
  const language = appText.language, t = { ...reportText(language), ministry: ministryText(language).ministry }, mt = ministryText(language), [kind, setKind] = useState2(null), [f, setF] = useState2(defaults), [history, setHistory] = useState2([]), [refs, setRefs] = useState2({ branches: [], employees: [], companies: [] }), [report, setReport] = useState2(null), [saved, setSaved] = useState2(false), [sourceId, setSourceId] = useState2(null), [busy, setBusy] = useState2(false), [loading, setLoading] = useState2(true), [error, setError] = useState2(""), [notice, setNotice] = useState2("");
  const lock = useRef(false);
  async function loadHistory() {
    const result = await allRows(supabase.from("generated_reports").select("id,report_type,filters,created_at").order("created_at", { ascending: false }));
    if (result.error) throw result.error;
    setHistory(result.data);
  }
  useEffect(() => {
    Promise.all([loadHistory(), ...["branches", "employees", "companies"].map(async (key) => {
      const result = await allRows(supabase.from(tables[key]).select("*"));
      if (result.error) throw result.error;
      setRefs((prev) => ({ ...prev, [key]: result.data }));
    })]).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  function choose(next) {
    const previous = history.find((r) => r.report_type === "ministry")?.filters || {};
    setKind(next);
    setReport(null);
    setSaved(false);
    setNotice("");
    setF({ ...defaults(), allTime: !["today", "ministry", "inventory", "expenses"].includes(next), ...next === "ministry" ? { ...ministryRange(localToday(), "weekly"), ministryPeriod: "weekly", anchor: localToday(), ministryCompany: previous.ministryCompany || "\u0634\u0631\u06A9\u062A \u062E\u062F\u0645\u0627\u062A \u0631\u062F\u06CC\u0627\u0628\u06CC \u0627\u0641\u063A\u0627\u0646 \u067E\u0646\u0627\u0647", ministryRepresentative: previous.ministryRepresentative || "", ministryPhone: previous.ministryPhone || "" } : {} });
  }
  async function generate(e) {
    e?.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const keys = kind === "salary" ? ["employees", "finance"] : kind === "inventory" ? ["stock", "bd", "bs", "td", "ts", "sales", "branches", "technicians"] : kind === "expenses" ? ["expenses", "branches", "technicians", "employees"] : kind === "income" ? ["finance", "contracts", "accounts", "branches", "technicians"] : ["contracts", "branches", "technicians", "companies", ...kind === "branch" && f.mode === "finance" ? ["finance"] : []];
      const result = await Promise.all(keys.map(async (key) => {
        const r = await allRows(supabase.from(tables[key]).select("*"));
        if (r.error) throw r.error;
        return [key, r.data];
      }));
      const generated = buildReport(kind, f, Object.fromEntries(result));
      setReport(generated);
      if (kind === "ministry" && !generated.ministry.rows.length) setNotice(mt.noMatchingRecords);
      setSourceId(null);
      setSaved(false);
    } catch (e2) {
      setError(e2.message === "invalid" ? t.invalid : e2.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (["today", "installations"].includes(kind)) generate();
  }, [kind]);
  async function save() {
    if (lock.current || !report) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const payload = { report_type: report.kind, filters: report.filters, snapshot: report };
      const query = supabase.from("generated_reports");
      const result = await (sourceId ? query.update(payload).eq("id", sourceId) : query.insert(payload)).select("id").single();
      if (result.error) throw result.error;
      setSourceId(result.data.id);
      setSaved(true);
      setNotice(t.saved);
      await loadHistory();
    } catch (e) {
      setError(e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function view(id) {
    setBusy(true);
    setError("");
    try {
      const result = await supabase.from("generated_reports").select("snapshot").eq("id", id).single();
      if (result.error) throw result.error;
      setReport(result.data.snapshot);
      setSourceId(id);
      setSaved(true);
      setNotice("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const select = (key, label, options, required = false) => /* @__PURE__ */ jsxs3("label", { className: "text-sm font-semibold", children: [
    t[label],
    /* @__PURE__ */ jsxs3("select", { required, className: "input mt-2 px-3", value: f[key], onChange: (e) => setF({ ...f, [key]: e.target.value }), children: [
      /* @__PURE__ */ jsx3("option", { value: "", children: required ? "\u2014" : t.all }),
      options.map(([id, name]) => /* @__PURE__ */ jsx3("option", { value: id, children: name }, id))
    ] })
  ] });
  return /* @__PURE__ */ jsxs3("section", { children: [
    /* @__PURE__ */ jsxs3("div", { className: "mb-6 flex items-center justify-between gap-4", children: [
      /* @__PURE__ */ jsx3("h1", { className: "text-3xl font-bold", children: kind ? t[kind] : t.dashboard }),
      kind && /* @__PURE__ */ jsxs3("button", { className: "secondary-button", disabled: busy, onClick: () => {
        setKind(null);
        setReport(null);
      }, children: [
        /* @__PURE__ */ jsx3(ArrowLeft, { size: 17 }),
        t.dashboard
      ] })
    ] }),
    error && /* @__PURE__ */ jsx3("p", { role: "alert", className: "mb-4 rounded-xl bg-red-50 p-4 text-red-700", children: error }),
    notice && /* @__PURE__ */ jsx3("p", { role: "status", className: "mb-4 text-green-700", children: notice }),
    !kind ? /* @__PURE__ */ jsx3("div", { className: "grid gap-4 sm:grid-cols-2 xl:grid-cols-3", children: reportKinds.map((key) => /* @__PURE__ */ jsxs3("button", { className: "group rounded-2xl border border-slate-100 bg-white p-6 text-start shadow-card transition hover:-translate-y-1 hover:border-orange-200", onClick: () => choose(key), children: [
      /* @__PURE__ */ jsx3(BarChart3, { size: 28, className: "mb-5 text-brand-orange" }),
      /* @__PURE__ */ jsx3("h2", { className: "text-lg font-bold", children: t[key] }),
      /* @__PURE__ */ jsxs3("p", { className: "mt-2 text-sm text-brand-slate", children: [
        t.history,
        ": ",
        history.filter((r) => r.report_type === key).length
      ] })
    ] }, key)) }) : /* @__PURE__ */ jsxs3(Fragment2, { children: [
      /* @__PURE__ */ jsxs3("form", { onSubmit: generate, className: "mb-6 rounded-2xl bg-white p-6 shadow-card", children: [
        /* @__PURE__ */ jsx3("h2", { className: "mb-4 text-xl font-bold", children: t.generate }),
        kind === "ministry" && /* @__PURE__ */ jsx3("p", { className: "mb-4 text-sm text-brand-slate", children: mt.calendarHelp }),
        /* @__PURE__ */ jsxs3("div", { className: "grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3", children: [
          kind === "ministry" && /* @__PURE__ */ jsxs3(Fragment2, { children: [
            /* @__PURE__ */ jsxs3("label", { className: "text-sm font-semibold", children: [
              mt.period,
              /* @__PURE__ */ jsx3("select", { className: "input mt-2 px-3", value: f.ministryPeriod, onChange: (e) => setF({ ...f, ministryPeriod: e.target.value, ...e.target.value === "custom" ? {} : ministryRange(f.anchor, e.target.value) }), children: ["weekly", "monthly", "yearly", "custom"].map((k) => /* @__PURE__ */ jsx3("option", { value: k, children: mt[k] }, k)) })
            ] }),
            f.ministryPeriod !== "custom" && /* @__PURE__ */ jsxs3("label", { className: "text-sm font-semibold", children: [
              mt.anchor,
              /* @__PURE__ */ jsx3("input", { type: "date", required: true, className: "input mt-2 px-3", value: f.anchor, onChange: (e) => {
                if (e.target.value) setF({ ...f, anchor: e.target.value, ...ministryRange(e.target.value, f.ministryPeriod) });
              } })
            ] }),
            [["ministryCompany", "companyName"], ["ministryRepresentative", "representative"], ["ministryPhone", "phone"]].map(([key, label]) => /* @__PURE__ */ jsxs3("label", { className: "text-sm font-semibold", children: [
              mt[label],
              /* @__PURE__ */ jsx3("input", { required: true, className: "input mt-2 px-3", value: f[key] || "", onChange: (e) => setF({ ...f, [key]: e.target.value }) })
            ] }, key))
          ] }),
          ["today", "installations", "ministry", "branch"].includes(kind) && select("branchId", "branchName", [...kind === "branch" ? [] : [["main", t.mainOffice]], ...refs.branches.map((b) => [b.id, b.branch_name])], kind === "branch"),
          ["today", "installations", "ministry", "branch", "company"].includes(kind) && select("term", "term", [["12", "12"], ["6", "6"]]),
          kind === "company" && select("companyId", "companyName", refs.companies.map((c) => [c.id, c.name]), true),
          kind === "salary" && /* @__PURE__ */ jsxs3(Fragment2, { children: [
            select("employeeId", "employee", refs.employees.map((e) => [e.id, `${e.full_name} (${e.employee_code || ""})`]), true),
            /* @__PURE__ */ jsxs3("label", { className: "text-sm font-semibold", children: [
              t.month,
              /* @__PURE__ */ jsx3("input", { required: true, type: "month", className: "input mt-2 px-3", value: f.month, onChange: (e) => setF({ ...f, month: e.target.value }) })
            ] })
          ] }),
          kind === "branch" && select("mode", "mode", [["installations", t.installations], ["finance", t.finance]], true),
          kind === "expenses" && /* @__PURE__ */ jsx3(ExpenseCategoryFilter, { filters: f, setFilters: setF, text: t }),
          !["salary", "today"].includes(kind) && /* @__PURE__ */ jsxs3(Fragment2, { children: [
            kind !== "ministry" && /* @__PURE__ */ jsxs3("label", { className: "flex items-center gap-2 py-3", children: [
              /* @__PURE__ */ jsx3("input", { type: "checkbox", checked: f.allTime, onChange: (e) => setF({ ...f, allTime: e.target.checked }) }),
              t.allTime
            ] }),
            !f.allTime && ["start", "end"].map((key) => /* @__PURE__ */ jsxs3("label", { className: "text-sm font-semibold", children: [
              t[key],
              /* @__PURE__ */ jsx3("input", { required: true, type: "date", className: "input mt-2 px-3", value: f[key], onChange: (e) => setF({ ...f, [key]: e.target.value, ...kind === "ministry" ? { ministryPeriod: "custom" } : {} }) })
            ] }, key))
          ] })
        ] }),
        /* @__PURE__ */ jsxs3("button", { className: "primary-button mt-5", disabled: busy || loading, children: [
          /* @__PURE__ */ jsx3(FileText, { size: 17 }),
          busy ? t.loading : t.generate
        ] })
      ] }),
      report && /* @__PURE__ */ jsxs3("div", { className: "mb-6 overflow-hidden rounded-2xl bg-white shadow-card", children: [
        /* @__PURE__ */ jsxs3("div", { className: "flex flex-wrap gap-3 border-b p-4", children: [
          /* @__PURE__ */ jsxs3("button", { disabled: busy || saved, className: "primary-button", onClick: save, children: [
            /* @__PURE__ */ jsx3(Save, { size: 17 }),
            saved ? t.saved : t.save
          ] }),
          /* @__PURE__ */ jsxs3("button", { className: "secondary-button", onClick: () => exportReport(report, language).catch((e) => setError(e.message)), children: [
            /* @__PURE__ */ jsx3(Download, { size: 17 }),
            t.export
          ] }),
          /* @__PURE__ */ jsxs3("button", { className: "secondary-button", onClick: () => printReport(report, language), children: [
            /* @__PURE__ */ jsx3(Printer, { size: 17 }),
            t.print
          ] })
        ] }),
        /* @__PURE__ */ jsx3("style", { children: report.ministry ? ministryCss : reportCss }),
        report.ministry && /* @__PURE__ */ jsx3(MinistryEditor, { report, language, sourceId, disabled: busy, onUpdate: (updated) => {
          setReport(updated);
          setSaved(false);
          setNotice("");
        } }, sourceId || report.generatedAt),
        /* @__PURE__ */ jsx3(ReportDocument, { report, language })
      ] }),
      /* @__PURE__ */ jsxs3("div", { className: "rounded-2xl bg-white p-6 shadow-card", children: [
        /* @__PURE__ */ jsx3("h2", { className: "mb-4 text-xl font-bold", children: t.history }),
        history.filter((r) => r.report_type === kind).map((r) => /* @__PURE__ */ jsxs3("div", { className: "flex flex-wrap items-center justify-between gap-3 border-t py-4", children: [
          /* @__PURE__ */ jsxs3("div", { children: [
            /* @__PURE__ */ jsxs3("p", { className: "font-semibold", children: [
              t[r.report_type],
              r.report_type === "ministry" ? " \xB7 " + (mt[r.filters.ministryPeriod] || mt.custom) : "",
              " \xB7 ",
              new Date(r.created_at).toLocaleString(language === "en" ? "en-GB" : language === "fa" ? "fa-AF" : "ps-AF")
            ] }),
            /* @__PURE__ */ jsx3("p", { className: "text-sm text-brand-slate", children: r.report_type === "salary" ? r.filters.month : r.filters.allTime ? t.allTime : `${r.filters.start} \u2014 ${r.filters.end}` })
          ] }),
          /* @__PURE__ */ jsx3("button", { disabled: busy, className: "secondary-button", onClick: () => view(r.id), children: t.view })
        ] }, r.id)),
        !history.some((r) => r.report_type === kind) && /* @__PURE__ */ jsx3("p", { className: "text-brand-slate", children: loading ? t.loading : t.empty })
      ] })
    ] })
  ] });
}
export {
  ReportDocument,
  ReportingPage as default,
  reportCss,
  reportValue
};
