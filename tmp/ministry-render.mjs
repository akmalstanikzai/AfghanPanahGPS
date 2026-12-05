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

// src/lib/ministry.js
var persian = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
function solarParts(date) {
  return Object.fromEntries(persian.formatToParts(/* @__PURE__ */ new Date(date + "T12:00:00Z")).filter((p) => ["year", "month", "day"].includes(p.type)).map((p) => [p.type, Number(p.value)]));
}
function solarDate(date) {
  const p = solarParts(date);
  return `${p.year}/${String(p.month).padStart(2, "0")}/${String(p.day).padStart(2, "0")}`;
}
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
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var ministryCss = `.ministry-document{font-family:Calibri,Arial,sans-serif;color:#000;background:#fff;padding:0;max-width:1000px;margin:auto;overflow-x:auto}.ministry-document table{width:100%;min-width:740px;border-collapse:collapse;table-layout:fixed;font-size:11px;line-height:1.15}.ministry-document td,.ministry-document th{border:1px solid #000;padding:1px 2px;text-align:center;vertical-align:middle;overflow-wrap:break-word;background:#fff;color:#000;letter-spacing:normal;text-transform:none}.ministry-document .orange>th,.ministry-document .orange>td{background:#ff4802;color:#fff;font-weight:bold}.ministry-document .ministry-brand{height:70px;position:relative;padding:0}.ministry-document h1{font-size:19px;text-align:center;margin:8px 180px;font-weight:bold;line-height:1.3}.ministry-document .ministry-logo{position:absolute;left:10%;top:16px;width:175px;height:auto}.ministry-document .ministry-title{font-size:11px;font-weight:bold}.ministry-document .ministry-detail td{height:18px}.ministry-document .ministry-summary td,.ministry-document .ministry-summary th{height:18px;padding:1px 2px}.ministry-document .ministry-notes td{text-align:right;font-size:10px;padding:2px}.ministry-document .ministry-notes tr:last-child td{height:48px;vertical-align:bottom}.ministry-document .ministry-summary{break-inside:avoid}.ministry-document tr{break-inside:avoid}.ministry-document thead{display:table-header-group}@page{size:A4 portrait;margin:5mm}@media print{.ministry-document{max-width:none;overflow:visible;print-color-adjust:exact;-webkit-print-color-adjust:exact}.ministry-document table{min-width:0;font-size:8px}.ministry-document td,.ministry-document th{padding:1px}.ministry-document .ministry-brand{height:55px}.ministry-document h1{font-size:14px;margin:6px 150px}.ministry-document .ministry-logo{width:140px;top:12px;left:8%}.ministry-document .ministry-title{font-size:9px}.ministry-document .ministry-detail td,.ministry-document .ministry-summary td,.ministry-document .ministry-summary th{height:14px}.ministry-document .ministry-notes td{font-size:8px;padding:1px}}`;
function MinistryDocument({ report, language }) {
  const t = ministryText(language), m = report.ministry, totals = ministryTotals(m.rows);
  return /* @__PURE__ */ jsx("article", { className: "ministry-document", dir: language === "en" ? "ltr" : "rtl", children: /* @__PURE__ */ jsxs("table", { children: [
    /* @__PURE__ */ jsx("colgroup", { children: [5.5, 9.6, 8.5, 10, 13.6, 22.7, 8, 5.3, 5.3, 14.8, 16.1].map((w, i) => /* @__PURE__ */ jsx("col", { style: { width: w / 119.4 * 100 + "%" } }, i)) }),
    /* @__PURE__ */ jsxs("thead", { children: [
      /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 11, className: "ministry-brand", children: [
        /* @__PURE__ */ jsx("img", { className: "ministry-logo", src: "file:///D:/Rayan%20Tech%20solution/GPS/public/ministry-logo.png", alt: "" }),
        /* @__PURE__ */ jsx("h1", { children: m.companyName })
      ] }) }),
      /* @__PURE__ */ jsx("tr", { className: "orange", children: /* @__PURE__ */ jsx("td", { colSpan: 11, className: "ministry-title", children: ministryTitle(t, report.filters.ministryPeriod) }) }),
      /* @__PURE__ */ jsxs("tr", { className: "orange", children: [
        /* @__PURE__ */ jsx("td", { colSpan: 7, children: t[report.filters.ministryPeriod] || t.custom }),
        /* @__PURE__ */ jsxs("td", { colSpan: 4, children: [
          t.date,
          ": ",
          /* @__PURE__ */ jsxs("bdi", { children: [
            solarDate(report.filters.start),
            " \u2014 ",
            solarDate(report.filters.end)
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("tr", { className: "orange", children: [
        ["number", "vehicle", "plate", "plateIssue", "sim", "company", "province"].map((k) => /* @__PURE__ */ jsx("th", { rowSpan: 2, children: t[k] }, k)),
        /* @__PURE__ */ jsx("th", { colSpan: 2, children: t.contractType }),
        /* @__PURE__ */ jsx("th", { colSpan: 2, children: t.engineerGroup })
      ] }),
      /* @__PURE__ */ jsx("tr", { className: "orange", children: ["new", "renewal", "engineer", "phone"].map((k) => /* @__PURE__ */ jsx("th", { children: t[k] }, k)) })
    ] }),
    /* @__PURE__ */ jsx("tbody", { className: "ministry-detail", children: Array.from({ length: m.rows.length }, (_, i) => {
      const r = m.rows[i];
      return /* @__PURE__ */ jsx("tr", { children: r ? [r.number, ministryVehicle(r.vehicle, r.category), r.plate, ministryProvince(r.plateIssue), r.sim, r.company, r.province, r.renewal ? "" : "\u221A", r.renewal ? "\u221A" : "", r.engineer, r.phone].map((v, j) => /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("bdi", { children: v }) }, j)) : Array.from({ length: 11 }, (_2, j) => /* @__PURE__ */ jsx("td", { children: "\xA0" }, j)) }, i);
    }) }),
    /* @__PURE__ */ jsxs("tbody", { className: "ministry-summary", children: [
      /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { colSpan: 2, children: t.vehicle }),
        /* @__PURE__ */ jsx("th", { children: t.new }),
        /* @__PURE__ */ jsx("th", { children: t.renewal }),
        /* @__PURE__ */ jsx("th", { children: t.total }),
        /* @__PURE__ */ jsx("th", { colSpan: 6, children: t.representativeGroup })
      ] }),
      totals.map((r, i) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { colSpan: 2, children: t[r.category] }),
        /* @__PURE__ */ jsx("td", { children: r.new }),
        /* @__PURE__ */ jsx("td", { children: r.renewal }),
        /* @__PURE__ */ jsx("td", { children: r.new + r.renewal }),
        i === 0 ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("td", { colSpan: 2, children: t.engineer }),
          /* @__PURE__ */ jsx("td", { colSpan: 4, children: t.phone })
        ] }) : i === 1 ? /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("td", { colSpan: 2, children: m.representative }),
          /* @__PURE__ */ jsx("td", { colSpan: 4, children: /* @__PURE__ */ jsx("bdi", { children: m.phone }) })
        ] }) : /* @__PURE__ */ jsx("td", { colSpan: 6, children: i === 2 ? t.signature : "" })
      ] }, r.category)),
      /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { colSpan: 4, children: t.grandTotal }),
        /* @__PURE__ */ jsx("th", { children: m.rows.length }),
        /* @__PURE__ */ jsx("td", { colSpan: 6 })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("tbody", { className: "ministry-notes", children: [
      /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 11, children: ministryTemplate_default.A32 }) }),
      ["B33", "B34", "B35", "B36"].map((k, i) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", { children: i + 1 }),
        /* @__PURE__ */ jsx("td", { colSpan: 10, children: ministryTemplate_default[k] })
      ] }, k)),
      /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 11, children: ministryTemplate_default.A37 }) })
    ] })
  ] }) });
}
export {
  MinistryDocument as default,
  ministryCss
};
