// src/lib/serviceMonths.js
function serviceMonths(contract) {
  const saved = Number(contract?.contract_data?.service_months);
  if (Number.isInteger(saved) && saved > 0) return saved;
  const start = new Date(contract?.starts_on), end = new Date(contract?.expires_on);
  if (Number.isFinite(+start) && Number.isFinite(+end) && end > start) {
    const months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
    if (months > 0) return months;
  }
  const term = Number(contract?.contract_term_months);
  return Number.isInteger(term) && term > 0 ? term : 12;
}

// src/components/ContractDocument.tsx
import React2 from "react";

// src/data/defaultContract.ts
var EMPTY_CONTRACT_TEMPLATE = {
  contract_number: "",
  contract_type: "new",
  starts_on: "",
  expires_on: "",
  contract_data: {
    contract_number: "",
    contract_type: "new",
    starts_on: "",
    expires_on: "",
    contract_start_status: "",
    // Financials
    device_price: "",
    service_fee: "",
    total_amount_words: "",
    total_amount_number: "",
    // Section 2
    imei: "",
    sim_number: "",
    warranty: "",
    device_type: "",
    monitoring_hours: "",
    coverage_area: "",
    network_connection: "",
    tracking_accuracy: "",
    app_tracking_online: false,
    sms_tracking_offline: false,
    // Section 3
    owner_name: "",
    owner_phone: "",
    nid: "",
    owner_address: "",
    driver_name: "",
    driver_phone: "",
    driver_route: "",
    driver_terminal: "",
    company_name: "",
    company_owner: "",
    company_phone: "",
    company_address: "",
    // Section 4
    plate_number: "",
    plate_issue: "",
    vehicle_type: "",
    vehicle_model: "",
    vehicle_color: "",
    capacity: "",
    chassis_number: "",
    // Section 5
    provider_name: "",
    provider_phone: "",
    provider_address: "",
    provider_date: "",
    technician_name: "",
    is_speed_multiplexer_installed: "",
    is_app_activated: "",
    technician_date: "",
    install_address: "",
    // Section 6
    inspector_name: "",
    inspector_role: "",
    inspector_date: "",
    system_approver_name: "",
    system_approver_date: ""
  }
};

// src/components/Logos.tsx
import React from "react";
var asset = (file) => `${"/"}assets/${file}`;
var png = (src, alt, size, className = "") => /* @__PURE__ */ React.createElement("img", { src, alt, width: size, height: size, className: `object-contain select-none shrink-0 ${className}`, style: { width: `${size}px`, height: `${size}px` } });
var MinistryLogo = ({ className = "", size = 52 }) => png(asset("motca_logo.png"), "Ministry of Transport and Civil Aviation", size, className);
var EmblemLogo = ({ className = "", size = 52 }) => png(asset("afghanistan_emblem.png"), "Emblem of the Islamic Emirate of Afghanistan", size, className);
var AfghanPanahLogo = ({ className = "", height = 82 }) => /* @__PURE__ */ React.createElement("img", { src: asset("afghan_panah_logo.png"), alt: "Afghan Panah GPS", width: Math.round(height * 4.787), height, className: `object-contain select-none shrink-0 ${className}`, style: { display: "block", width: `${height * 4.787}px`, height: `${height}px`, maxWidth: "none" } });

// src/lib/solarHijri.js
var persianDigits = "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9";
var afghanMonths = ["\u062D\u0645\u0644", "\u062B\u0648\u0631", "\u062C\u0648\u0632\u0627", "\u0633\u0631\u0637\u0627\u0646", "\u0627\u0633\u062F", "\u0633\u0646\u0628\u0644\u0647", "\u0645\u06CC\u0632\u0627\u0646", "\u0639\u0642\u0631\u0628", "\u0642\u0648\u0633", "\u062C\u062F\u06CC", "\u062F\u0644\u0648", "\u062D\u0648\u062A"];
var div = (a, b) => Math.floor(a / b);
var mod = (a, b) => a - Math.floor(a / b) * b;
function gregorianToSolarParts(gy, gm, gd) {
  const gDaysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const jDaysInMonth = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];
  let gy2 = gy - 1600;
  let gm2 = gm - 1;
  let gd2 = gd - 1;
  let gDayNo = 365 * gy2 + div(gy2 + 3, 4) - div(gy2 + 99, 100) + div(gy2 + 399, 400);
  for (let index = 0; index < gm2; index += 1) gDayNo += gDaysInMonth[index];
  if (gm2 > 1 && (gy % 4 === 0 && gy % 100 !== 0 || gy % 400 === 0)) gDayNo += 1;
  gDayNo += gd2;
  let jDayNo = gDayNo - 79;
  const jNp = div(jDayNo, 12053);
  jDayNo = mod(jDayNo, 12053);
  let jy = 979 + 33 * jNp + 4 * div(jDayNo, 1461);
  jDayNo = mod(jDayNo, 1461);
  if (jDayNo >= 366) {
    jy += div(jDayNo - 1, 365);
    jDayNo = mod(jDayNo - 1, 365);
  }
  let jm = 0;
  while (jm < 11 && jDayNo >= jDaysInMonth[jm]) {
    jDayNo -= jDaysInMonth[jm];
    jm += 1;
  }
  return { year: jy, month: jm + 1, day: jDayNo + 1 };
}
var pad = (value) => String(value).padStart(2, "0");
var localizeDigits = (value) => String(value).replace(/\d/g, (digit) => persianDigits[digit]);
function solarDateFromIso(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return gregorianToSolarParts(Number(match[1]), Number(match[2]), Number(match[3]));
}
function formatSolarHijri(value, { localized = true, monthName = false } = {}) {
  const date = solarDateFromIso(value);
  if (!date) return "";
  const formatted = monthName ? `${date.day} ${afghanMonths[date.month - 1]} ${date.year}` : `${date.year}/${pad(date.month)}/${pad(date.day)}`;
  return localized ? localizeDigits(formatted) : formatted;
}

// src/components/ContractDocument.tsx
var PROVIDER_OBLIGATIONS = [
  "\u0646\u0635\u0628 \u0628\u0647 \u0645\u0648\u0642\u0639 \u0648 \u062F\u0631\u0633\u062A \u0622\u0644\u0647 \u0631\u062F\u06CC\u0627\u0628 (G.P.S) \u0648 \u06A9\u062A\u0627\u0648\u062A\u060C \u062A\u0648\u0633\u0637 \u062A\u062E\u0646\u06CC\u06A9\u0631\u0627\u0646 \u0645\u0633\u0644\u06A9\u06CC \u062F\u0631 \u0648\u0627\u0633\u0637\u0647 \u0646\u0642\u0644\u06CC\u0647",
  "\u0646\u0635\u0628\u060C \u0641\u0639\u0627\u0644\u0633\u0627\u0632\u06CC \u0648 \u0622\u0645\u0648\u0632\u0634 \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0627\u0632 \u0627\u067E\u0644\u06CC\u06A9\u06CC\u0634\u0646 \u062F\u0633\u062A\u06AF\u0627\u0647 (\u062C\u06CC\u200C\u067E\u06CC\u200C\u0627\u0633) \u0628\u0631\u0627\u06CC \u0645\u0627\u0644\u06A9 \u0648\u0627\u0633\u0637\u0647",
  "\u062B\u0628\u062A \u0646\u0645\u0648\u062F\u0646 \u062A\u0645\u0627\u0645 \u0645\u0634\u062E\u0635\u0627\u062A \u0644\u0627\u0632\u0645 \u062F\u0631 \u0633\u06CC\u0633\u062A\u0645 (G.P.S)",
  "\u0641\u0639\u0627\u0644 \u0648 \u0627\u067E\u062F\u06CC\u062A \u0646\u06AF\u0647\u062F\u0627\u0634\u062A\u0646 \u0622\u0644\u0647 \u0631\u062F\u06CC\u0627\u0628 (G.P.S) \u06F2\u06F4 \u0633\u0627\u0639\u062A\u0647",
  "\u062B\u0628\u062A \u0646\u0645\u0648\u062F\u0646 \u0645\u0634\u062E\u0635\u0627\u062A \u0644\u0627\u0632\u0645 \u062C\u062F\u06CC\u062F \u062F\u0631 \u0635\u0648\u0631\u062A \u062A\u063A\u06CC\u06CC\u0631 \u0641\u0639\u0627\u0644\u06CC\u062A\u060C \u0648 \u062A\u063A\u06CC\u06CC\u0631 \u0645\u0627\u0644\u06A9\u06CC\u062A \u0648\u0627\u0633\u0637\u0647 \u0646\u0642\u0644\u06CC\u0647",
  "\u0647\u0645\u06A9\u0627\u0631\u06CC \u0644\u0627\u0632\u0645 \u0648 \u0645\u0648\u0642\u0639\u06CC\u062A \u06CC\u0627\u0628\u06CC \u062F\u0631 \u0635\u0648\u0631\u062A \u0645\u0641\u0642\u0648\u062F \u0634\u062F\u0646 \u0648\u0627\u0633\u0637\u0647 \u0646\u0642\u0644\u06CC\u0647",
  "\u062A\u0631\u0645\u06CC\u0645 \u0648 \u062D\u0644 \u0645\u0634\u06A9\u0644\u0627\u062A \u0628\u0639\u062F \u0627\u0632 \u0646\u0635\u0628 \u062F\u0633\u062A\u06AF\u0627\u0647 \u0631\u062F\u06CC\u0627\u0628 (GPS) \u062F\u0631 \u0648\u0633\u0627\u06CC\u0637 \u0646\u0642\u0644\u06CC\u0647 \u0637\u0648\u0631 \u0631\u0627\u06CC\u06AF\u0627\u0646",
  "\u0627\u06AF\u0631 \u062F\u0631 \u062C\u0631\u06CC\u0627\u0646 \u0648\u06CC\u0627 \u0628\u0631 \u0627\u062B\u0631 \u0646\u0635\u0628 \u0622\u0644\u0647 \u0631\u062F\u06CC\u0627\u0628 (GPS) \u062F\u0631 \u0648\u0627\u0633\u0637\u0647 \u0646\u0642\u0644\u06CC\u0647 \u0645\u0634\u062A\u0631\u06CC \u0647\u0631 \u0646\u0648\u0639 \u0639\u0627\u0631\u0636\u0647 \u0631\u062E \u062F\u0647\u062F \u0634\u0631\u06A9\u062A \u0645\u06A9\u0644\u0641 \u0628\u0647 \u0631\u0641\u0639 \u0639\u0627\u0631\u0636\u0647 \u06CC\u0627 \u067E\u0631\u062F\u0627\u062E\u062A \u062A\u0627\u0648\u0627\u0646 \u0645\u06CC\u0628\u0627\u0634\u062F.",
  "\u0627\u0637\u0644\u0627\u0639 \u0628\u0647 \u0645\u0648\u0642\u0639 \u0627\u0632 \u0628\u0631\u0648\u0632 \u0645\u0634\u06A9\u0644\u0627\u062A \u062A\u062E\u0646\u06CC\u06A9\u06CC \u062F\u0633\u062A\u06AF\u0627\u0647 \u0631\u062F\u06CC\u0627\u0628 \u0628\u0647 \u0645\u0634\u062A\u0631\u06CC",
  "\u0634\u0631\u06A9\u062A (\u062C\u06CC\u200C\u067E\u06CC\u200C\u0627\u0633) \u0628\u0627\u06CC\u062F \u0642\u0628\u0644 \u0627\u0632 \u0646\u0635\u0628 \u062F\u0633\u062A\u06AF\u0627\u0647 \u0631\u062F\u06CC\u0627\u0628 (\u062C\u06CC\u200C\u067E\u06CC\u200C\u0627\u0633)\u060C \u0633\u06CC\u0645\u200C\u06A9\u0627\u0631\u062A \u0631\u0627 \u0631\u0627\u062C\u0633\u062A\u0631 \u0648 \u062E\u062F\u0645\u0627\u062A \u0622\u0646 \u0631\u0627 \u0641\u0639\u0627\u0644 \u0648 \u062F\u0627\u062E\u0644 \u062F\u0633\u062A\u06AF\u0627\u0647 \u0631\u062F\u06CC\u0627\u0628 (\u062C\u06CC\u200C\u067E\u06CC\u200C\u0627\u0633)\u060C \u0642\u0631\u0627\u0631 \u062F\u0627\u062F\u0647 \u0648 \u0628\u0639\u062F \u0627\u0632 \u0622\u0646 \u062F\u0633\u062A\u06AF\u0627\u0647 \u0631\u062F\u06CC\u0627\u0628 (\u062C\u06CC \u067E\u06CC \u0627\u0633) \u0631\u0627 \u062F\u0631 \u0648\u0627\u0633\u0637\u0647 \u0646\u0642\u0644\u06CC\u0647 \u0646\u0635\u0628 \u0646\u0645\u0627\u06CC\u062F. \u0647\u0631\u06AF\u0627\u0647 \u0633\u06CC\u0645\u200C\u06A9\u0627\u0631\u062A \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0628\u0627\u0634\u062F\u060C \u0634\u0631\u06A9\u062A \u062C\u06CC \u067E\u06CC \u0627\u0633 \u0627\u062C\u0627\u0632\u0647 \u0646\u0635\u0628 \u062F\u0633\u062A\u06AF\u0627\u0647 \u0631\u062F\u06CC\u0627\u0628 (\u062C\u06CC\u200C\u067E\u06CC\u200C\u0627\u0633)\u060C \u0631\u0627 \u0646\u062F\u0627\u0631\u062F.",
  "\u0647\u0631\u06AF\u0627\u0647 \u0633\u06CC\u0645\u200C\u06A9\u0627\u0631\u062A \u062F\u0633\u062A\u06AF\u0627\u0647 \u0631\u062F\u06CC\u0627\u0628 (\u062C\u06CC\u200C\u067E\u06CC\u200C\u0627\u0633)\u060C \u0627\u0632 \u0633\u0648\u06CC \u0634\u0628\u06A9\u0647 \u0645\u062E\u0627\u0628\u0631\u0627\u062A\u06CC \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u06CC\u0627 \u0645\u0633\u062F\u0648\u062F \u06AF\u0631\u062F\u062F\u060C \u0634\u0631\u06A9\u062A \u062C\u06CC\u200C\u067E\u06CC\u200C\u0627\u0633 \u0645\u062A\u0639\u0647\u062F \u0627\u0633\u062A \u062F\u0631 \u06A9\u0648\u062A\u0627\u0647\u200C\u062A\u0631\u06CC\u0646 \u0632\u0645\u0627\u0646 \u0622\u0646 \u0631\u0627 \u062F\u0648\u0628\u0627\u0631\u0647 \u0641\u0639\u0627\u0644 \u06CC\u0627 \u0633\u06CC\u0645\u200C\u06A9\u0627\u0631\u062A \u062C\u062F\u06CC\u062F \u0631\u0627 \u0627\u062E\u0630 \u0648 \u0641\u0639\u0627\u0644 \u0646\u0645\u0627\u06CC\u062F.",
  "\u0627\u0631\u0627\u0626\u0647 \u062E\u062F\u0645\u0627\u062A \u0628\u0647 \u0622\u0646 \u0639\u062F\u0647 \u0648\u0633\u0627\u06CC\u0637 \u0646\u0642\u0644\u06CC\u0647 \u06A9\u0647 \u0642\u0628\u0644\u0627\u064B \u062F\u0633\u062A\u06AF\u0627\u0647 \u0631\u062F\u06CC\u0627\u0628 (\u062C\u06CC\u200C\u067E\u06CC\u200C\u0627\u0633) \u0628\u0647 \u0622\u0646 \u0646\u0635\u0628 \u0628\u0648\u062F\u0647 \u0648 \u0642\u0627\u0628\u0644\u06CC\u062A \u0631\u0627\u062C\u0633\u062A\u0631 \u0631\u0627 \u062F\u0627\u0631\u0627 \u0628\u0627\u0634\u062F."
];
var CLIENT_OBLIGATIONS = [
  { num: "1", text: "\u0645\u0634\u062A\u0631\u06CC \u0628\u0627\u06CC\u062F \u0642\u06CC\u0645\u062A \u0648 \u0641\u06CC\u0633 \u062E\u062F\u0645\u0627\u062A \u0634\u0634 \u0645\u0627\u0647 (GPS) \u0631\u0627 \u0637\u0648\u0631 \u0645\u0646\u0638\u0645 \u0648 \u0628\u0647 \u0645\u0648\u0642\u0639 \u067E\u0631\u062F\u0627\u062E\u062A \u0646\u0645\u0627\u06CC\u062F" },
  { num: "2", text: "\u0645\u0634\u062A\u0631\u06CC \u062D\u0642 \u0646\u062F\u0627\u0631\u062F \u06A9\u0647 \u062F\u0633\u062A\u06AF\u0627\u0647 (G.P.S) \u0631\u0627 \u062F\u0633\u062A\u06A9\u0627\u0631\u06CC \u0648\u06CC\u0627 \u0628\u0627\u0632 \u0646\u0645\u0627\u06CC\u062F \u062F\u0631 \u0645\u0648\u0642\u0639 \u0636\u0631\u0648\u0631\u062A \u0634\u0631\u06A9\u062A (G.P.S) \u0631\u0627 \u062F\u0631 \u062C\u0631\u06CC\u0627\u0646 \u0628\u06AF\u0630\u0627\u0631\u062F\u060C \u062F\u0631 \u0635\u0648\u0631\u062A \u062A\u062E\u0644\u0641 \u0645\u062C\u0631\u0645 \u067E\u0646\u062F\u0627\u0634\u062A\u0647 \u0645\u06CC\u0634\u0648\u062F." },
  { num: "3", text: "\u0645\u0634\u062A\u0631\u06CC \u0628\u0627\u06CC\u062F \u0628\u0639\u062F\u0627\u0632 \u0646\u0635\u0628 \u0646\u0645\u0648\u062F\u0646 \u0622\u0644\u0647 (G.P.S) \u062F\u0631 \u0648\u0627\u0633\u0637\u0647 \u062E\u0648\u06CC\u0634\u060C \u0627\u0632 \u0641\u0639\u0627\u0644 \u0628\u0648\u062F\u0646 \u0622\u0646 \u062F\u0631 \u0633\u06CC\u0633\u062A\u0645 (G.P.S) \u0627\u0637\u0645\u06CC\u0646\u0627\u0646 \u062D\u0627\u0635\u0644 \u0646\u0645\u0627\u06CC\u062F." },
  { num: "4", text: "\u0628\u0639\u062F\u0627\u0632 \u0646\u0635\u0628 \u0646\u0645\u0648\u062F\u0646 \u0622\u0644\u0647 (G.P.S) \u0645\u0634\u062A\u0631\u06CC \u0628\u0627\u06CC\u062F \u0648\u0627\u0633\u0637\u0647 \u062E\u0648\u06CC\u0634 \u0631\u0627 \u06A9\u0627\u0645\u0644\u0627\u064B \u0628\u0631\u0631\u0633\u06CC \u0646\u0645\u0627\u06CC\u062F\u060C \u0628\u0639\u062F\u0627\u0632 \u062D\u0635\u0648\u0644 \u0627\u0637\u0645\u06CC\u0646\u0627\u0646\u060C \u0634\u0631\u06A9\u062A (G.P.S) \u0645\u0633\u0624\u0644\u06CC\u062A \u062E\u0631\u0627\u0628\u06CC \u0648\u0627\u0633\u0637\u0647 \u0631\u0627 \u0646\u062F\u0627\u0631\u062F." },
  { num: "6", text: "\u0645\u0627\u0644\u06A9 \u0648\u0627\u0633\u0637\u0647 \u0646\u0642\u0644\u06CC\u0647 \u0645\u06A9\u0644\u0641 \u0627\u0633\u062A \u062A\u0627 \u0648\u0627\u0633\u0637\u0647 \u0646\u0642\u0644\u06CC\u0647 \u062E\u0648\u06CC\u0634 \u0631\u0627 \u0627\u0632 \u0637\u0631\u06CC\u0642 \u0633\u06CC\u0633\u062A\u0645 (GPS) \u0637\u0648\u0631 \u062F\u0648\u0627\u0645\u062F\u0627\u0631 \u06A9\u0646\u062A\u0631\u0648\u0644 \u0648 \u0646\u0638\u0627\u0631\u062A \u0646\u0645\u0627\u06CC\u062F\u060C \u062F\u0631 \u0635\u0648\u0631\u062A \u063A\u06CC\u0631 \u0641\u0639\u0627\u0644 \u0634\u062F\u0646 \u0648\u06CC\u0627 \u0628\u0631\u0648\u0632 \u0647\u0631\u0646\u0648\u0639 \u0645\u0634\u06A9\u0644\u0627\u062A \u062F\u0631 \u0622\u0644\u0647 \u0631\u062F\u06CC\u0627\u0628 (GPS) \u0628\u0627 \u0634\u0631\u06A9\u062A \u0645\u0631\u0628\u0648\u0637\u0647 \u062F\u0631 \u062A\u0645\u0627\u0633 \u0634\u0648\u062F\u060C \u062F\u0631 \u0635\u0648\u0631\u062A \u0639\u062F\u0645 \u0647\u0645\u06A9\u0627\u0631\u06CC \u0631\u06CC\u0627\u0633\u062A \u062E\u062F\u0645\u0627\u062A \u062A\u062E\u0646\u06CC\u06A9\u06CC \u0648\u0645\u0635\u0624\u0646\u06CC\u062A \u0631\u0627 \u062F\u0631 \u062C\u0631\u06CC\u0627\u0646 \u0646\u0645\u0627\u06CC\u062F." },
  { num: "7", text: "\u0647\u0631\u06AF\u0627\u0647 \u0645\u0627\u0644\u06A9 \u0648\u0627\u0633\u0637\u0647 \u0627\u0632 \u062E\u062F\u0645\u0627\u062A \u0634\u0631\u06A9\u062A (GPS) \u0631\u0627\u0636\u06CC \u0646\u0628\u0627\u0634\u062F\u060C \u0645\u06CC\u062A\u0648\u0627\u0646\u062F \u0641\u0648\u0631\u0645 \u062A\u0628\u062F\u06CC\u0644\u06CC \u062E\u062F\u0645\u0627\u062A (GPS) \u0631\u0627 \u0627\u0632 \u0634\u0639\u0628\u0627\u062A \u0645\u0631\u0628\u0648\u0637\u0647 \u0648\u0632\u0627\u0631\u062A \u0627\u062E\u0630 \u0648 \u062A\u06A9\u0645\u06CC\u0644 \u0646\u0645\u0627\u06CC\u062F \u0648 \u0628\u0627 \u0634\u0631\u06A9\u062A \u062F\u06CC\u06AF\u0631 \u062E\u062F\u0645\u0627\u062A (GPS) \u0631\u0627 \u0627\u062F\u0627\u0645\u0647 \u062F\u0647\u062F." },
  { num: "8", text: "\u0645\u0634\u062A\u0631 \u0645\u06A9\u0644\u0641 \u0627\u0633\u062A \u062A\u0627 \u0627\u0632 \u0647\u0631\u06AF\u0648\u0646\u0647 \u062A\u063A\u06CC\u06CC\u0631 \u0641\u0639\u0627\u0644\u06CC\u062A \u062A\u0631\u0627\u0646\u0633\u067E\u0648\u0631\u062A\u06CC \u0627\u0632 \u06CC\u06A9 \u0634\u0631\u06A9\u062A \u0628\u0647 \u0634\u0631\u06A9\u062A \u062A\u0631\u0627\u0646\u0633\u067E\u0648\u0631\u062A\u06CC \u062F\u06CC\u06AF\u0631 \u06CC\u0627 \u062A\u063A\u06CC\u06CC\u0631 \u0645\u0627\u0644\u06A9\u06CC\u062A (\u0641\u0631\u0648\u0634 \u0648\u0627\u0633\u0637\u0647) \u06CC\u0627 \u062A\u063A\u06CC\u06CC\u0631 \u0631\u0627\u0646\u0646\u062F\u0647\u060C \u0634\u0631\u06A9\u062A (G.P.S) \u0631\u0627 \u0627\u0637\u0644\u0627\u0639 \u062F\u0647\u062F \u062A\u0627 \u0645\u0634\u062E\u0635\u0627\u062A \u0622\u0646 \u062F\u0631 \u0633\u06CC\u0633\u062A\u0645 \u0627\u0635\u0644\u0627\u062D \u0648 \u062B\u0628\u062A \u06AF\u0631\u062F\u062F." },
  { num: "9", text: "\u0627\u0631\u0627\u0626\u0647 \u0645\u0639\u0644\u0648\u0645\u0627\u062A \u062F\u0642\u06CC\u0642 \u0648 \u0645\u0648\u062B\u0642 \u0628\u0647 \u0634\u0631\u06A9\u062A (GPS) \u062C\u0647\u062A \u062B\u0628\u062A \u0622\u0646 \u062F\u0631 \u0633\u06CC\u0633\u062A\u0645 (GPS)." }
];
var ContractDocument = ({
  contract = EMPTY_CONTRACT_TEMPLATE,
  id = "contract-printable-document"
}) => {
  const d = contract?.contract_data || EMPTY_CONTRACT_TEMPLATE.contract_data;
  const isNew = contract.contract_type === "new";
  return /* @__PURE__ */ React2.createElement(
    "div",
    {
      id,
      dir: "rtl",
      className: "contract-document mx-auto select-text text-black",
      style: {
        width: "100%",
        maxWidth: "1120px",
        color: "#000000",
        fontFamily: "'Vazirmatn', Arial, sans-serif"
      }
    },
    /* @__PURE__ */ React2.createElement(
      "div",
      {
        id: "contract-page-1",
        className: "contract-page relative bg-white p-3 sm:p-4 border-2 border-black shadow-lg mb-8 print:mb-0 print:shadow-none",
        style: {
          boxSizing: "border-box",
          width: "100%"
        }
      },
      /* @__PURE__ */ React2.createElement("div", { className: "flex h-[100px] items-center justify-between border-b-2 border-black pb-2 mb-1 px-5" }, /* @__PURE__ */ React2.createElement("div", { className: "flex shrink-0 justify-start items-center" }, /* @__PURE__ */ React2.createElement(AfghanPanahLogo, { height: 56 })), /* @__PURE__ */ React2.createElement("div", { className: "text-center flex-1 px-6" }, /* @__PURE__ */ React2.createElement("h1", { className: "text-2xl sm:text-3xl md:text-[32px] font-black tracking-tight leading-tight m-0" }, /* @__PURE__ */ React2.createElement("span", { className: "text-black" }, "\u0627\u0641\u063A\u0627\u0646 "), /* @__PURE__ */ React2.createElement("span", { className: "text-[#e00613] font-black" }, "\u067E\u0646\u0627\u0647 "), /* @__PURE__ */ React2.createElement("span", { className: "text-black" }, "\u062F \u0645\u0648\u067C\u0631\u0648 \u062F \u0631\u062F\u06CC\u0627\u0628\u06CC \u0634\u0631\u06A9\u062A"))), /* @__PURE__ */ React2.createElement("div", { className: "flex shrink-0 items-center gap-2 justify-end" }, /* @__PURE__ */ React2.createElement(EmblemLogo, { size: 84 }), /* @__PURE__ */ React2.createElement(MinistryLogo, { size: 88 }))),
      /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "flex items-center justify-between text-white font-black px-3 py-1 border-2 border-black mb-1.5 text-xs sm:text-sm",
          style: { backgroundColor: "#15803d" }
        },
        /* @__PURE__ */ React2.createElement("div", { className: "text-right font-black text-xs sm:text-sm whitespace-nowrap" }, "\u0636\u0645\u06CC\u0645\u0647 \u0634\u0645\u0627\u0631\u0647 (\u06F2)"),
        /* @__PURE__ */ React2.createElement("div", { className: "flex-1 text-center font-black tracking-wide" }, "\u0641\u0648\u0631\u0645 \u0646\u0635\u0628 \u062F\u0633\u062A\u06AF\u0627\u0647 \u0631\u062F\u06CC\u0627\u0628 \u062C\u06CC \u067E\u06CC \u0627\u0633 (GPS) \u062F\u0631 \u0648\u0633\u0627\u06CC\u0637 \u0646\u0642\u0644\u06CC\u0647 \u062A\u0631\u0627\u0646\u0633\u067E\u0648\u0631\u062A\u06CC"),
        /* @__PURE__ */ React2.createElement("div", { className: "text-left font-black text-xs sm:text-sm whitespace-nowrap opacity-0 select-none" }, "\u0636\u0645\u06CC\u0645\u0647 \u0634\u0645\u0627\u0631\u0647 (\u06F2)")
      ),
      /* @__PURE__ */ React2.createElement("div", { className: "border-2 border-black mb-1.5 overflow-hidden" }, /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide",
          style: { backgroundColor: "#0284c7" }
        },
        "\u0628\u062E\u0634 (\u0627\u0648\u0644) \u0645\u0634\u062E\u0635\u0627\u062A \u0648 \u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0642\u0631\u0627\u0631\u062F\u0627\u062F"
      ), /* @__PURE__ */ React2.createElement("table", { className: "w-full border-collapse text-center text-[10.5px] sm:text-[11.5px] font-bold" }, /* @__PURE__ */ React2.createElement("tbody", null, /* @__PURE__ */ React2.createElement("tr", { className: "border-b-2 border-black font-bold bg-white" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[15%] font-black text-black" }, "\u0646\u0645\u0628\u0631 \u0645\u0633\u0644\u0633\u0644 ", contract.contract_number || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[12%] font-bold" }, "\u0642\u0631\u0627\u0631\u062F\u0627\u062F \u062C\u062F\u06CC\u062F"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[12%] font-bold" }, "\u0642\u0631\u0627\u0631\u062F\u0627\u062F \u062A\u0645\u062F\u06CC\u062F\u06CC"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[11%] font-bold" }, "\u0634\u0631\u0648\u0639 \u0642\u0631\u0627\u0631\u062F\u0627\u062F"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 w-[50%] font-black", colSpan: 3 }, "\u067E\u0631\u062F\u0627\u062E\u062A \u0647\u0627\u06CC \u0645\u0627\u0644\u06CC")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b-2 border-black" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black bg-white" }, "\u062A\u0627\u0631\u06CC\u062E \u0622\u063A\u0627\u0632"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black text-black font-mono h-6" }, isNew ? formatSolarHijri(contract.starts_on) : ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-mono font-bold h-6" }, !isNew ? formatSolarHijri(contract.starts_on) : ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black", rowSpan: 2 }, ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[18%] font-bold" }, "\u0642\u06CC\u0645\u062A \u0641\u06CC \u0648\u0627\u062D\u062F \u062F\u0633\u062A\u06AF\u0627\u0647 (GPS) \u0628\u0647 \u0627\u0641\u063A\u0627\u0646\u06CC"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[16%] font-bold" }, "\u0645\u0628\u0644\u063A \u0641\u06CC\u0633 \u062E\u062F\u0645\u0627\u062A \u0631\u062F\u06CC\u0627\u0628\u06CC ", serviceMonths(contract), " \u0645\u0627\u0647"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 w-[16%] font-black" }, "\u0645\u062C\u0645\u0648\u0639 \u0645\u0635\u0627\u0631\u0641 \u0628\u0647 \u0627\u0641\u063A\u0627\u0646\u06CC")), /* @__PURE__ */ React2.createElement("tr", { className: "h-7" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black bg-white" }, "\u062A\u0627\u0631\u06CC\u062E \u062E\u062A\u0645"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black text-black font-mono" }, isNew ? formatSolarHijri(contract.expires_on) : ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-mono font-bold" }, !isNew ? formatSolarHijri(contract.expires_on) : ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono text-sm" }, d.device_price || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono text-sm" }, d.service_fee || ""), /* @__PURE__ */ React2.createElement("td", { className: "px-2 py-2 text-[10px]" }, /* @__PURE__ */ React2.createElement("div", { className: "flex flex-col items-stretch gap-1 font-bold leading-relaxed" }, /* @__PURE__ */ React2.createElement("span", null, "\u0628\u0647 \u062D\u0631\u0648\u0641 (", d.total_amount_words || "                       ", ")"), /* @__PURE__ */ React2.createElement("span", { className: "font-black border-t border-black pt-1 font-mono text-xs" }, "\u0628\u0647 \u0639\u062F\u062F (", d.total_amount_number || "         ", ")"))))))),
      /* @__PURE__ */ React2.createElement("div", { className: "border-2 border-black mb-1.5 overflow-hidden" }, /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide",
          style: { backgroundColor: "#0284c7" }
        },
        "\u0628\u062E\u0634 (\u062F\u0648\u0645) \u0645\u0634\u062E\u0635\u0627\u062A \u0622\u0644\u0647 \u0631\u062F\u06CC\u0627\u0628 (G.P.S)"
      ), /* @__PURE__ */ React2.createElement("table", { className: "w-full border-collapse text-center text-[10px] sm:text-[11px] font-bold" }, /* @__PURE__ */ React2.createElement("thead", null, /* @__PURE__ */ React2.createElement("tr", { className: "border-b-2 border-black font-black bg-white" }, /* @__PURE__ */ React2.createElement("th", { rowSpan: 2, className: "border-l-2 border-black p-1 w-[15%]" }, "\u0646\u0645\u0628\u0631 IMEI"), /* @__PURE__ */ React2.createElement("th", { rowSpan: 2, className: "border-l-2 border-black p-1 w-[14%]" }, "\u0634\u0645\u0627\u0631\u0647 \u0633\u06CC\u0645 \u06A9\u0627\u0631\u062A \u0622\u0644\u0647 (G.P.S)"), /* @__PURE__ */ React2.createElement("th", { rowSpan: 2, className: "border-l-2 border-black p-1 w-[8%]" }, "\u0645\u062F\u062A \u06AF\u0631\u0627\u0646\u062A\u06CC"), /* @__PURE__ */ React2.createElement("th", { rowSpan: 2, className: "border-l-2 border-black p-1 w-[9%]" }, "\u0646\u0648\u0639\u06CC\u062A \u0622\u0644\u0647"), /* @__PURE__ */ React2.createElement("th", { rowSpan: 2, className: "border-l-2 border-black p-1 w-[10%]" }, "\u0646\u0638\u0627\u0631\u062A \u0648\u06A9\u0646\u062A\u0631\u0648\u0644"), /* @__PURE__ */ React2.createElement("th", { rowSpan: 2, className: "border-l-2 border-black p-1 w-[11%]" }, "\u0633\u0627\u062D\u0647 \u067E\u0648\u0634\u0634"), /* @__PURE__ */ React2.createElement("th", { rowSpan: 2, className: "border-l-2 border-black p-1 w-[9%]" }, "\u0627\u062A\u0635\u0627\u0644 \u0634\u0628\u06A9\u0647"), /* @__PURE__ */ React2.createElement("th", { rowSpan: 2, className: "border-l-2 border-black p-1 w-[9%]" }, "\u062F\u0642\u062A \u0631\u062F\u06CC\u0627\u0628\u06CC"), /* @__PURE__ */ React2.createElement("th", { colSpan: 2, className: "p-1 w-[15%] border-b border-black" }, "\u0631\u062F\u06CC\u0627\u0628\u06CC \u0627\u0632 \u0637\u0631\u06CC\u0642 \u0645\u0628\u0627\u06CC\u0644")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b-2 border-black font-bold bg-white text-[9px]" }, /* @__PURE__ */ React2.createElement("th", { className: "border-l-2 border-black p-0.5" }, "\u0622\u0646\u0644\u0627\u06CC\u0646 \u0627\u0632 \u0637\u0631\u06CC\u0642 (\u0627\u067E\u0644\u06A9\u06CC\u0634\u0646)"), /* @__PURE__ */ React2.createElement("th", { className: "p-0.5" }, "\u0622\u0641\u0644\u0627\u06CC\u0646 \u0627\u0632 \u0637\u0631\u06CC\u0642 \u0645\u0633\u06CC\u062C (SMS)"))), /* @__PURE__ */ React2.createElement("tbody", null, /* @__PURE__ */ React2.createElement("tr", { className: "h-8 sm:h-9" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black tracking-wider font-mono text-[11px]" }, d.imei || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono" }, d.sim_number || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black" }, "\u06CC\u0648 \u06A9\u0627\u0644"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono" }, d.device_type || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold" }, "24 \u0633\u0627\u0639\u062A\u0647"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold" }, "\u0633\u0631\u062A\u0627\u0633\u0631 \u06A9\u0634\u0648\u0631"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono" }, "4G/3G/2G"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold" }, "\u06A9\u0645\u062A\u0631 \u0627\u0632 \u06F3 \u0645\u062A\u0631"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black" }, "\u2714"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 font-black" }, "\u2714"))))),
      /* @__PURE__ */ React2.createElement("div", { className: "border-2 border-black mb-1.5 overflow-hidden" }, /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide",
          style: { backgroundColor: "#0284c7" }
        },
        "\u0628\u062E\u0634 (\u0633\u0648\u0645) \u0645\u0634\u062E\u0635\u0627\u062A \u0645\u0634\u062A\u0631\u06CC"
      ), /* @__PURE__ */ React2.createElement("table", { className: "w-full border-collapse text-[10px] sm:text-[11px] font-bold" }, /* @__PURE__ */ React2.createElement("thead", null, /* @__PURE__ */ React2.createElement("tr", { className: "border-b-2 border-black font-black text-center bg-white" }, /* @__PURE__ */ React2.createElement("th", { colSpan: 2, className: "border-l-2 border-black p-1 w-[33%]" }, "\u0645\u0634\u062E\u0635\u0627\u062A \u0645\u0627\u0644\u06A9 \u0648\u0627\u0633\u0637\u0647"), /* @__PURE__ */ React2.createElement("th", { colSpan: 2, className: "border-l-2 border-black p-1 w-[33%]" }, "\u0645\u0634\u062E\u0635\u0627\u062A \u0631\u0627\u0646\u0646\u062F\u0647"), /* @__PURE__ */ React2.createElement("th", { colSpan: 2, className: "p-1 w-[34%]" }, "\u0645\u0634\u062E\u0635\u0627\u062A \u0634\u0631\u06A9\u062A \u062A\u0631\u0627\u0646\u0633\u067E\u0648\u0631\u062A\u06CC"))), /* @__PURE__ */ React2.createElement("tbody", null, /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black h-7" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[13%] font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0633\u0645"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[20%] font-black text-center text-black" }, d.owner_name || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[13%] font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0633\u0645"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[20%] font-black text-center text-black" }, d.driver_name || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[14%] font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0633\u0645 \u0634\u0631\u06A9\u062A"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 w-[20%] font-black text-center text-black" }, d.company_name || "")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black h-7" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight" }, "\u0634\u0645\u0627\u0631\u0647 \u0647\u0627\u06CC \u062A\u0645\u0627\u0633"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono text-center text-black" }, d.owner_phone || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight" }, "\u0634\u0645\u0627\u0631\u0647 \u0647\u0627\u06CC \u062A\u0645\u0627\u0633"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono text-center text-black" }, d.driver_phone || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight" }, "\u0627\u0633\u0645 \u0645\u0633\u0624\u0644 \u0634\u0631\u06A9\u062A"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 font-black text-center text-black" }, d.company_owner || "")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black h-7" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0646\u0645\u0628\u0631\u062A\u0630\u06A9\u0631\u0647"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono text-center text-black" }, d.nid || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight" }, "\u0644\u06CC\u0646 (\u062E\u0637 \u0633\u06CC\u0631)"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black text-center text-black" }, d.driver_route || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight" }, "\u0634\u0645\u0627\u0631\u0647 \u0647\u0627\u06CC \u062A\u0645\u0627\u0633"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 font-black font-mono text-center text-black" }, d.company_phone || "")), /* @__PURE__ */ React2.createElement("tr", { className: "h-7" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0622\u062F\u0631\u0633"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black text-center text-black" }, d.owner_address || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight" }, "\u062A\u0631\u0645\u06CC\u0646\u0644/ \u0647\u0689\u0647"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black text-center text-black" }, d.driver_terminal || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0622\u062F\u0631\u0633"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 font-black text-center text-black" }, d.company_address || ""))))),
      /* @__PURE__ */ React2.createElement("div", { className: "border-2 border-black overflow-hidden" }, /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide",
          style: { backgroundColor: "#0284c7" }
        },
        "\u0628\u062E\u0634 (\u0686\u0647\u0627\u0631\u0645) \u0645\u0634\u062E\u0635\u0627\u062A \u062A\u062E\u0646\u06CC\u06A9\u06CC \u0648\u0627\u0633\u0637\u0647 \u0646\u0642\u0644\u06CC\u0647"
      ), /* @__PURE__ */ React2.createElement("table", { className: "w-full border-collapse text-center text-[10px] sm:text-[11px] font-bold" }, /* @__PURE__ */ React2.createElement("thead", null, /* @__PURE__ */ React2.createElement("tr", { className: "border-b-2 border-black font-black bg-white" }, /* @__PURE__ */ React2.createElement("th", { className: "border-l-2 border-black p-1 w-[12%]" }, "\u0646\u0645\u0628\u0631 \u067E\u0644\u06CC\u062A \u0648\u0627\u0633\u0637\u0647"), /* @__PURE__ */ React2.createElement("th", { className: "border-l-2 border-black p-1 w-[14%]" }, "\u0645\u062D\u0644 \u0635\u062F\u0648\u0631 \u0648 \u0646\u0648\u0639\u06CC\u062A \u067E\u0644\u06CC\u062A"), /* @__PURE__ */ React2.createElement("th", { className: "border-l-2 border-black p-1 w-[14%]" }, "\u0646\u0648\u0639\u06CC\u062A \u0648\u0627\u0633\u0637\u0647"), /* @__PURE__ */ React2.createElement("th", { className: "border-l-2 border-black p-1 w-[10%]" }, "\u0645\u0648\u062F\u0644 \u0648\u0627\u0633\u0637\u0647"), /* @__PURE__ */ React2.createElement("th", { className: "border-l-2 border-black p-1 w-[10%]" }, "\u0631\u0646\u06AF \u0648\u0627\u0633\u0637\u0647"), /* @__PURE__ */ React2.createElement("th", { className: "border-l-2 border-black p-1 w-[18%]" }, /* @__PURE__ */ React2.createElement("div", null, "\u0638\u0631\u0641\u06CC\u062A (\u0686\u0648\u06A9\u06CC)"), /* @__PURE__ */ React2.createElement("div", null, "\u0648\u0632\u0646 \u0645\u062C\u0645\u0648\u0639\u06CC (\u062A\u0646)")), /* @__PURE__ */ React2.createElement("th", { className: "p-1 w-[22%]" }, "\u0646\u0645\u0628\u0631 \u0634\u0627\u0633\u06CC \u0648\u0627\u0633\u0637\u0647"))), /* @__PURE__ */ React2.createElement("tbody", null, /* @__PURE__ */ React2.createElement("tr", { className: "h-8 sm:h-9" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1.5 font-black font-mono text-base text-blue-950" }, d.plate_number || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1.5 font-black text-black" }, d.plate_issue || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1.5 font-black text-black" }, d.vehicle_type || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1.5 font-black font-mono text-black" }, d.vehicle_model || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1.5 font-black text-black" }, d.vehicle_color || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1.5 font-black text-black" }, d.capacity || ""), /* @__PURE__ */ React2.createElement("td", { className: "p-1.5 font-black font-mono text-xs tracking-wider uppercase text-black" }, d.chassis_number || "")))))
    ),
    /* @__PURE__ */ React2.createElement("div", { className: "no-print my-6 text-center relative" }, /* @__PURE__ */ React2.createElement("div", { className: "absolute inset-0 flex items-center" }, /* @__PURE__ */ React2.createElement("div", { className: "w-full border-t-2 border-dashed border-slate-300" })), /* @__PURE__ */ React2.createElement("span", { className: "relative bg-slate-200 text-slate-700 text-xs px-4 py-1 rounded-full font-bold shadow-sm" }, "\u0635\u0641\u062D\u0647 \u062F\u0648\u0645 \u0642\u0631\u0627\u0631\u062F\u0627\u062F (\u0645\u06A9\u0644\u0641\u06CC\u062A\u200C\u0647\u0627 \u0648 \u0627\u0645\u0636\u0627\u0647\u0627)")),
    /* @__PURE__ */ React2.createElement(
      "div",
      {
        id: "contract-page-2",
        className: "contract-page relative bg-white p-3 sm:p-4 border-2 border-black shadow-lg print:shadow-none",
        style: {
          boxSizing: "border-box",
          width: "100%"
        }
      },
      /* @__PURE__ */ React2.createElement("div", { className: "border-2 border-black mb-1.5 overflow-hidden" }, /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide",
          style: { backgroundColor: "#0284c7" }
        },
        "\u0628\u062E\u0634 (\u067E\u0646\u062C\u0645) \u0645\u0634\u062E\u0635\u0627\u062A \u0634\u0631\u06A9\u062A \u0627\u0631\u0627\u0626\u06CC\u0647 \u062F\u0647\u0646\u062F\u0647 \u062E\u062F\u0645\u0627\u062A \u0631\u062F\u06CC\u0627\u0628\u06CC (G.P.S)"
      ), /* @__PURE__ */ React2.createElement("table", { className: "w-full border-collapse text-[10px] sm:text-[11px] font-bold" }, /* @__PURE__ */ React2.createElement("thead", null, /* @__PURE__ */ React2.createElement("tr", { className: "border-b-2 border-black bg-white" }, /* @__PURE__ */ React2.createElement(
        "th",
        {
          colSpan: 2,
          className: "border-l-2 border-black p-1 text-center font-black text-black w-1/2"
        },
        "\u0645\u0634\u062E\u0635\u0627\u062A \u0642\u0631\u0627\u0631\u062F\u0627\u062F \u062F\u0647\u0646\u062F\u0647 (\u0646\u0645\u0627\u06CC\u0646\u062F\u0647/\u0645\u0633\u0624\u0644) \u0634\u0631\u06A9\u062A (G.P.S)"
      ), /* @__PURE__ */ React2.createElement(
        "th",
        {
          colSpan: 2,
          className: "p-1 text-center font-black text-black w-1/2"
        },
        "\u0645\u0634\u062E\u0635\u0627\u062A \u062A\u06A9\u0646\u06CC\u0634\u0646/ \u0646\u0635\u0628 \u06A9\u0646\u0646\u062F\u0647 \u0622\u0644\u0647(G.P.S)"
      ))), /* @__PURE__ */ React2.createElement("tbody", null, /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[18%] font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0633\u0645"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[32%] font-black text-center text-black" }, d.provider_name || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[28%] font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0633\u0645"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 w-[22%] font-black text-center text-black" }, d.technician_name || "")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0645\u0636\u0627\u0654"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 h-8 text-center" }, /* @__PURE__ */ React2.createElement("span", { className: "italic text-slate-400 font-serif text-[10px]" }, "[\u0645\u062D\u0644 \u0627\u0645\u0636\u0627]")), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight" }, "\u0622\u06CC\u0627 \u0633\u0631\u0639\u062A \u0648\u0627\u0633\u0637\u0647 \u062A\u0648\u0633\u0637 \u0622\u0644\u0647 (Multiplexer) \u0642\u06CC\u062F \u06AF\u0631\u062F\u06CC\u062F\u061F"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 font-black text-center text-blue-900" }, d.is_speed_multiplexer_installed || "")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u062A\u0627\u0631\u06CC\u062E"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono text-center text-black" }, d.provider_date || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px] leading-tight" }, "\u0622\u06CC\u0627 \u0628\u0631\u0627\u06CC \u0645\u0627\u0644\u06A9 \u0648\u0627\u0633\u0637\u0647 \u0645\u0648\u0628\u0627\u06CC\u0644 \u0627\u067E\u0644\u06CC\u06A9\u06CC\u0634\u0646 \u0641\u0639\u0627\u0644 \u06AF\u0631\u062F\u06CC\u062F\u061F"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 font-black text-center text-emerald-800" }, d.is_app_activated || "")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0645\u0647\u0631/ \u062A\u0627\u067E\u0647"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 h-9 text-center" }, /* @__PURE__ */ React2.createElement("span", { className: "italic text-slate-400 text-[10px]" }, "[\u0645\u062D\u0644 \u0645\u0647\u0631 \u0634\u0631\u06A9\u062A]")), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0645\u0636\u0627\u0654 \u0648 \u062A\u0627\u0631\u06CC\u062E"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 font-black font-mono text-center text-black" }, d.technician_date || "")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px]" }, "\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u0634\u0631\u06A9\u062A"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono text-center text-black text-[10px]" }, d.provider_phone || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0645\u0647\u0631/ \u062A\u0627\u067E\u0647"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 h-9 text-center" }, /* @__PURE__ */ React2.createElement("span", { className: "italic text-slate-400 text-[10px]" }, "[\u0645\u062D\u0644 \u0645\u0647\u0631 \u062A\u062E\u0646\u06CC\u06A9\u0631]"))), /* @__PURE__ */ React2.createElement("tr", null, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px]" }, "\u0622\u062F\u0631\u0633 \u062F\u0641\u062A\u0631 (\u0648\u0644\u0627\u06CC\u062A \u0645\u0631\u0628\u0648\u0637\u0647)"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black text-center text-black" }, d.provider_address || ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50 text-[9.5px]" }, "\u0622\u062F\u0631\u0633 (\u0646\u0635\u0628 GPS)"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 font-black text-center text-black" }, d.install_address || ""))))),
      /* @__PURE__ */ React2.createElement("div", { className: "border-2 border-black mb-1.5 overflow-hidden" }, /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide",
          style: { backgroundColor: "#0284c7" }
        },
        "\u0628\u062E\u0634 (\u0634\u0634\u0645) \u0631\u06CC\u0627\u0633\u062A/\u0622\u0645\u0631\u06CC\u062A/\u0645\u062F\u06CC\u0631\u06CC\u062A \u062E\u062F\u0645\u0627\u062A \u062A\u062E\u0646\u06CC\u06A9\u06CC \u0648 \u0645\u0635\u0624\u0646\u06CC\u062A \u0648\u0632\u0627\u0631\u062A \u062A\u0631\u0627\u0646\u0633\u067E\u0648\u0631\u062A \u0648 \u0647\u0648\u0627\u0646\u0648\u0631\u062F\u06CC"
      ), /* @__PURE__ */ React2.createElement("table", { className: "w-full border-collapse text-[10px] sm:text-[11px] font-bold" }, /* @__PURE__ */ React2.createElement("thead", null, /* @__PURE__ */ React2.createElement("tr", { className: "border-b-2 border-black bg-white" }, /* @__PURE__ */ React2.createElement(
        "th",
        {
          colSpan: 2,
          className: "border-l-2 border-black p-1 text-center font-black text-black w-1/2"
        },
        "\u0645\u0634\u062E\u0635\u0627\u062A \u0645\u0633\u0624\u0644 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u0646\u062F\u0647 \u0646\u0635\u0628 \u0622\u0644\u0647 (G.P.S)"
      ), /* @__PURE__ */ React2.createElement(
        "th",
        {
          colSpan: 2,
          className: "p-1 text-center font-black text-black w-1/2"
        },
        "\u0645\u0634\u062E\u0635\u0627\u062A \u0634\u062E\u0635 \u062A\u0627\u0626\u06CC\u062F \u06A9\u0646\u0646\u062F\u0647 \u062F\u0631 \u0633\u06CC\u0633\u062A\u0645 (G.P.S)"
      ))), /* @__PURE__ */ React2.createElement("tbody", null, /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[18%] font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0633\u0645"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[32%] font-black text-center text-black" }, ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 w-[22%] font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0633\u0645 \u0648 \u0648\u0638\u06CC\u0641\u0647"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 w-[28%] font-black text-center text-black" }, "")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0648\u0638\u06CC\u0641\u0647"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black text-center text-black" }, ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u062A\u0627\u0631\u06CC\u062E"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 font-black font-mono text-center text-black" }, "")), /* @__PURE__ */ React2.createElement("tr", { className: "border-b border-black" }, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u062A\u0627\u0631\u06CC\u062E"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-black font-mono text-center text-black" }, ""), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0645\u0636\u0627\u0654"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 h-8 text-center" })), /* @__PURE__ */ React2.createElement("tr", null, /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0627\u0645\u0636\u0627\u0654"), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 h-9 text-center" }), /* @__PURE__ */ React2.createElement("td", { className: "border-l-2 border-black p-1 font-bold text-center text-slate-800 bg-slate-50/50" }, "\u0645\u0647\u0631/ \u062A\u0627\u067E\u0647"), /* @__PURE__ */ React2.createElement("td", { className: "p-1 h-9 text-center" }))))),
      /* @__PURE__ */ React2.createElement("div", { className: "border-2 border-black overflow-hidden" }, /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "text-white text-center font-black py-0.5 px-2 text-xs border-b-2 border-black tracking-wide",
          style: { backgroundColor: "#0284c7" }
        },
        "\u0628\u062E\u0634(\u0647\u0641\u062A\u0645) \u0645\u06A9\u0644\u0641\u06CC\u062A \u0647\u0627"
      ), /* @__PURE__ */ React2.createElement("div", { className: "grid grid-cols-2 divide-x-2 divide-x-reverse divide-black font-bold" }, /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "text-black font-black p-1 text-center border-b-2 border-black text-[10px]",
          style: { backgroundColor: "#86efac" }
        },
        "\u0645\u06A9\u0644\u0641\u06CC\u062A \u0647\u0627\u06CC \u0634\u0631\u06A9\u062A \u0627\u0631\u0627\u0626\u0647 \u062F\u0647\u0646\u062F\u0647 \u062E\u062F\u0645\u0627\u062A \u0631\u062F\u06CC\u0627\u0628\u06CC (G.P.S)\u060C \u06A9\u0647 \u0628\u0647 \u0635\u0648\u0631\u062A \u0631\u0627\u06CC\u06AF\u0627\u0646 \u0639\u0631\u0636\u0647 \u0645\u06CC \u0646\u0645\u0627\u06CC\u062F"
      ), /* @__PURE__ */ React2.createElement("div", { className: "p-2 font-bold", style: { fontSize: "9px", lineHeight: "17px", display: "grid", rowGap: "5px", fontFamily: "Tahoma, Arial, sans-serif" } }, PROVIDER_OBLIGATIONS.map((item, index) => /* @__PURE__ */ React2.createElement("div", { key: index, className: "flex items-start gap-1 text-justify", style: { breakInside: "avoid", minHeight: "17px", ...index === 3 ? { fontSize: "8.5px", whiteSpace: "nowrap" } : {} } }, /* @__PURE__ */ React2.createElement("span", { className: "font-black text-black shrink-0" }, "-", index + 1), /* @__PURE__ */ React2.createElement("span", { className: "font-bold text-black" }, item))))), /* @__PURE__ */ React2.createElement("div", null, /* @__PURE__ */ React2.createElement(
        "div",
        {
          className: "text-black font-black p-1 text-center border-b-2 border-black text-[10px]",
          style: { backgroundColor: "#86efac" }
        },
        "\u0645\u06A9\u0644\u0641\u06CC\u062A \u0647\u0627\u06CC \u0645\u0627\u0644\u06A9 \u0648 \u0631\u0627\u0646\u0646\u062F\u0647 \u0648\u0627\u0633\u0637\u0647"
      ), /* @__PURE__ */ React2.createElement("div", { className: "p-2 font-bold", style: { fontSize: "9px", lineHeight: "17px", display: "grid", rowGap: "5px", fontFamily: "Tahoma, Arial, sans-serif" } }, CLIENT_OBLIGATIONS.map((item, index) => /* @__PURE__ */ React2.createElement("div", { key: index, className: "flex items-start gap-1 text-justify", style: { breakInside: "avoid", minHeight: "17px", marginBottom: index === 2 ? "6px" : void 0 } }, /* @__PURE__ */ React2.createElement("span", { className: "font-black text-black shrink-0" }, "-", item.num), /* @__PURE__ */ React2.createElement("span", { className: "font-bold text-black" }, item.text)))))))
    )
  );
};
var ContractDocument_default = ContractDocument;
export {
  CLIENT_OBLIGATIONS,
  ContractDocument,
  PROVIDER_OBLIGATIONS,
  ContractDocument_default as default
};
