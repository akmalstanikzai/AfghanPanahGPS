import useFeedback from '../../lib/useFeedback'
import Feedback from '../../components/Feedback'
import { financeContractLabel, contractPlate, matchesFinanceRecord } from "./financeSearch";
import AccountSelect from "../../components/AccountSelect";
import { accountText, accountError } from "../../lib/accountText";
import { financeUi } from "../../lib/financeUi";
import AssignedBalanceList from "./AssignedBalanceList";
import { allRows } from "../../lib/allRows";
import CompanyFinanceList from "./CompanyFinanceList";
import { companyBalances } from "../../lib/contractFinance";
import { useEffect, useMemo, useState, useRef } from "react";
import * as XLSX from "xlsx";
import { Banknote, CheckCircle2, Download, FileUp, Pencil, Plus, Trash2, Wallet, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { financeBalances, importFinanceRows } from "./financeLedger";
import ContractPaymentSelector from "./ContractPaymentSelector";
import { allocateSelectedPayment, selectedPaymentRemaining } from "./paymentSelection";
const today = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
const excelDateToIso = (value) => {
  if (value === null || value === void 0 || value === "") return today();
  const serial = typeof value === "number" ? value : /^\d+(?:\.\d+)?$/.test(String(value).trim()) ? Number(value) : null;
  if (serial !== null && serial > 1e4) {
    const parsed2 = XLSX.SSF.parse_date_code(serial);
    if (parsed2) return `${parsed2.y}-${String(parsed2.m).padStart(2, "0")}-${String(parsed2.d).padStart(2, "0")}`;
  }
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? today() : parsed.toISOString().slice(0, 10);
};
const amountOf = (contract) => Number(String(contract.contract_data?.total_amount_number || 0).replace(/[^0-9.]/g, "")) || 0;
const money = (value) => Number(value || 0).toLocaleString() + " AFN";
const Modal = ({ children, close }) => <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4"><div className="max-h-[90vh] overflow-y-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"><button onClick={close} className="float-right p-2 text-brand-slate"><X size={20} /></button>{children}</div></div>;
const Card = ({ label, value }) => <div className="rounded-xl bg-white p-5 shadow-card"><p className="text-xs font-semibold uppercase text-brand-slate">{label}</p><p className="mt-2 text-3xl font-bold text-brand-navy">{value}</p></div>;
function FinancePage({ t }) {
  const [accountId, setAccountId] = useState(""), [busy, setBusy] = useState(false);
  const saveLock = useRef(false);
  const tr = (key, fallback) => t?.[key] || fallback;
  const [query, setQuery] = useState("");
  const f = financeUi(t?.language);
  const [companies, setCompanies] = useState([]);
  const [records, setRecords] = useState([]), [employees, setEmployees] = useState([]), [branches, setBranches] = useState([]), [technicians, setTechnicians] = useState([]), [contracts, setContracts] = useState([]), [modal, setModal] = useState(null), [message, setMessage, feedbackType] = useFeedback(), [date, setDate] = useState(today());
  const load = async () => {
    if (!supabase) return;
    const [a, b, c, d, e, f2] = await Promise.all([supabase.from("finance_records").select("*, money_accounts(account_name), employees(full_name,employee_code), branches(branch_name), technicians(full_name), contracts(contract_number,contract_data)").order("record_date", { ascending: false }), supabase.from("employees").select("id,full_name,employee_code,salary").order("full_name"), supabase.from("branches").select("id,branch_name,install_one_year_amount,install_six_month_amount,update_one_year_amount,update_six_month_amount,install_one_year_percentage,install_six_month_percentage,update_one_year_percentage,update_six_month_percentage").order("branch_name"), supabase.from("technicians").select("id,full_name").order("full_name"), supabase.from("contracts").select("*").order("created_at", { ascending: false }), supabase.from("transportation_companies").select("id,name").order("name")].map(allRows));
    if (!a.error) setRecords(a.data || []);
    if (!b.error) setEmployees(b.data || []);
    if (!c.error) setBranches(c.data || []);
    if (!d.error) setTechnicians(d.data || []);
    if (!e.error) setContracts(e.data || []);
    if (!f2.error) setCompanies(f2.data || []);
    const error = [a, b, c, d, e, f2].find((result) => result.error)?.error;
    if (error) setMessage(error.message);
  };
  useEffect(() => {
    load();
  }, []);
  const balances = useMemo(() => financeBalances(contracts, records, branches, technicians), [records, contracts, branches, technicians]);
  const companyGroups = useMemo(() => companyBalances(contracts, records, companies), [contracts, records, companies]);
  const salaryTotal = records.filter((r) => r.record_type === "salary").reduce((sum, r) => sum + Number(r.amount || 0), 0), collected = records.filter((r) => r.record_type === "collection").reduce((sum, r) => sum + Number(r.amount || 0), 0), outstanding = [...balances, ...companyGroups].reduce((sum, row) => sum + row.remaining, 0);
  const salaryInfo = (id) => {
    const employee = employees.find((item) => item.id === id);
    const monthlySalary = Number(employee?.salary || 0);
    const month = date.slice(0, 7);
    const paid = records.filter((item) => item.record_type === "salary" && item.employee_id === id && String(item.record_date).slice(0, 7) === month).reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return { employee, monthlySalary, paid, remaining: Math.max(monthlySalary - paid, 0) };
  };
  const selectedSalary = salaryInfo(modal?.id);
  const selectedBalance = modal?.type === "pay" ? selectedPaymentRemaining(modal.group.contracts, modal.selectedIds) : 0;
  const recordPayment = async (group) => {
    const amount = Number(modal?.amount);
    if (!modal.selectedIds.length) return setMessage(f("Select at least one contract."));
    if (!amount || amount <= 0 || amount > selectedBalance) return setMessage(f("Payment exceeds the selected contracts remaining balance."));
    const allocations = allocateSelectedPayment(group.contracts, modal.selectedIds, amount);
    if (!allocations.length) return setMessage(f("Payment exceeds the selected contracts remaining balance."));
    const payments = allocations.map(({row,amount: payment}) => ({ account_id: accountId, record_type: "collection", contract_id: row.contract.id, branch_id: row.ownerType === "branch" ? row.ownerId : null, technician_id: row.ownerType === "technician" ? row.ownerId : null, recipient_type: row.ownerType, amount: payment, record_date: date }));
    const { error } = await supabase.from("finance_records").insert(payments);
    if (error) return setMessage(accountError(error.message, t.language));
    setModal(null);
    setMessage(tr("paymentSaved", "Payment received and outstanding balance updated."), 'success');
    load();
  };
  const saveIncome = async (event) => {
    event.preventDefault();
    const amount = Number(modal?.amount);
    if (!Number.isFinite(amount) || amount <= 0 || Math.abs(Math.round(amount * 100) - amount * 100) > 0.000001 || !modal?.reason?.trim()) return;
    const data = { account_id: accountId, amount, record_date: date, note: modal.reason.trim() };
    let request = modal.id
      ? supabase.from("finance_records").update(data).eq("id", modal.id).eq("record_type", "income")
      : supabase.from("finance_records").insert({ ...data, record_type: "income" });
    if (modal.id) for (const key of ["amount", "record_date", "account_id", "note"]) {
      request = modal.original[key] == null ? request.is(key, null) : request.eq(key, modal.original[key]);
    }
    const { error } = await request.select("id").single();
    if (error) return setMessage(error.code === "PGRST116" ? f("This income entry changed. Refresh and try again.") : accountError(error.message, t.language));
    setModal(null);
    setMessage(f(modal.id ? "Other income updated." : "Other income saved."), 'success');
    await load();
  };
  const deleteIncome = async () => {
    const { error } = await supabase.rpc("delete_other_income", { p_record_id: modal.id });
    if (error) return setMessage(error.message.includes("OTHER_INCOME_NOT_FOUND") ? f("This income entry changed. Refresh and try again.") : accountError(error.message, t.language));
    setModal(null);
    setMessage(f("Other income deleted."), 'success');
    await load();
  };
  const saveSalary = async (event) => {
    event.preventDefault();
    const info = salaryInfo(modal?.id), amount = Number(modal?.amount);
    if (!info.employee || !amount || amount <= 0) return;
    if (amount > info.remaining) return setMessage(tr("salaryTooHigh", "The entered payment is more than the remaining monthly salary."));
    const { error } = await supabase.from("finance_records").insert({ account_id: accountId, record_type: "salary", employee_id: info.employee.id, amount, record_date: date, note: info.employee.full_name });
    if (error) return setMessage(accountError(error.message, t.language));
    setModal(null);
    setMessage(tr("salarySaved", "Salary payment saved."), 'success');
    load();
  };
  const submit = async (action, event, { requireAccount = true } = {}) => {
    event?.preventDefault();
    if (saveLock.current) return;
    if (requireAccount && !accountId) return setMessage(accountText(t.language).ACCOUNT_REQUIRED);
    saveLock.current = true;
    setBusy(true);
    try {
      await action(event);
    } catch (e) {
      setMessage(accountError(e.message, t.language));
    } finally {
      saveLock.current = false;
      setBusy(false);
    }
  };
  const employeeName = (record) => record.employees?.full_name || employees.find((employee) => employee.id === record.employee_id)?.full_name || (record.record_type === "salary" ? record.note : "") || "";
  const historyRecords = records.map((record) => ({ ...record, contracts: contracts.find((contract) => contract.id === record.contract_id) || record.contracts }));
  const filteredRecords = historyRecords.filter((record) => matchesFinanceRecord(query, record, employeeName(record)));
  const exportExcel = () => {
    const rows = records.map((r) => ({ Type: r.record_type, Contract: r.contracts?.contract_number || "", "Plate number": contractPlate(r.contracts), Branch: r.branches?.branch_name || "", Technician: r.technicians?.full_name || "", Employee: employeeName(r), Account: r.money_accounts?.account_name || "", Amount: r.amount, Date: r.record_date }));
    const ws = XLSX.utils.json_to_sheet(rows), wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Finance history");
    XLSX.writeFile(wb, "finance-history.xlsx");
  };
  const importExcel = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!accountId) return setMessage(accountText(t.language).ACCOUNT_REQUIRED);
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" }), rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: "" });
      const valid = importFinanceRows(rows, { contracts, branches, technicians, employees, records, dateOf: excelDateToIso });
      if (!valid.length) return setMessage(tr("noValidFinanceRows", "No valid finance rows found in this Excel file."));
      const { error } = await supabase.from("finance_records").insert(valid.map((row) => ({ ...row, account_id: accountId })));
      if (error) return setMessage(accountError(error.message, t.language));
      setMessage(`${valid.length} ${tr("financeImported", "finance rows imported successfully.")}`, 'success');
      load();
    } catch (error) {
      setMessage(financeUi(t?.language)(error.message || tr("financeImportFailed", "Could not import Excel file.")));
    }
  };
  return <section><div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-brand-orange">{tr("finance", "Finance").toUpperCase()}</p><h1 className="mt-1 text-3xl font-bold text-brand-navy">{tr("finance", "Finance")}</h1><p className="mt-2 text-brand-slate">{tr("financeWorkflow", "Receive contract money from a branch or technician and clear their outstanding balance.")}</p></div><div className="flex flex-wrap gap-2"><button onClick={() => {
    setDate(today());
    setModal({ type: "income", amount: "", reason: "" });
  }} className="secondary-button"><Plus size={17} />{tr("recordOtherIncome", "Record other income")}</button><button onClick={() => {
    setDate(today());
    setModal({ type: "salary", id: "", amount: "" });
  }} className="primary-button"><Banknote size={17} />{tr("paySalary", "Pay salary")}</button></div></div>{message && <Feedback type={feedbackType} className="mb-5 rounded-xl border p-3 text-sm">{message}</Feedback>}<div className="mb-5 grid gap-4 sm:grid-cols-3"><Card label={tr("contractMoneyReceived", "Contract money received")} value={money(collected)} /><Card label={tr("outstandingMoney", "Outstanding contract money")} value={money(outstanding)} /><Card label={tr("salaryPaid", "Salary paid")} value={money(salaryTotal)} /></div><div className="overflow-hidden rounded-2xl bg-white shadow-card"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-5"><div><h2 className="font-bold text-brand-navy">{tr("outstandingBalances", "Remaining money to receive")}</h2><p className="mt-1 text-sm text-brand-slate">{f("Branches owe the contract amount after commission; technicians owe the net assigned amount.")}</p></div><div className="flex gap-2"><button onClick={exportExcel} className="secondary-button"><Download size={16} />{tr("exportExcel", "Export Excel")}</button><label className="secondary-button cursor-pointer"><FileUp size={16} />{tr("importExcel", "Upload Excel")}<input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={importExcel} /></label></div></div><div className="p-4"><AccountSelect language={t.language} value={accountId} onChange={setAccountId} /></div><AssignedBalanceList query={query} onQueryChange={setQuery} groups={balances} language={t?.language} onPayment={(group,contractId) => {
    setDate(today());
    setMessage("");
    setModal({ type: "pay", group, selectedIds: [contractId], amount: "" });
  }} /></div><CompanyFinanceList query={query} groups={companyGroups} records={records} reload={load} language={t?.language} /><div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-card"><div className="border-b p-5"><h2 className="font-bold text-brand-navy">{tr("financeHistory", "Finance history")}</h2><input type="search" className="input mt-3 w-full px-3" placeholder={f("Search contract, plate number or employee name")} aria-label={f("Search finance history")} value={query} onChange={(event) => setQuery(event.target.value)} /></div>{filteredRecords.length ? <div className="divide-y">{filteredRecords.map((row) => <div className="flex items-center justify-between gap-4 p-4" key={row.id}><div><p className="font-semibold text-brand-navy">{row.record_type === "salary" ? tr("salary", "Salary") : row.record_type === "income" ? tr("otherIncome", "Other income") : tr("collectionReceived", "Contract money received")}</p><p className="text-sm text-brand-slate">{(row.record_type === "salary" ? employeeName(row) : financeContractLabel(row.contracts) || row.branches?.branch_name || row.technicians?.full_name || row.note) || "\u2014"} · {row.record_date}{row.money_accounts?.account_name && ` \xB7 ${row.money_accounts.account_name}`}</p></div><div className="flex shrink-0 items-center gap-2"><p className="font-bold text-brand-navy">{money(row.amount)}</p>{row.record_type === "income" && <><button type="button" className="icon-button" title={f("Edit other income")} aria-label={f("Edit other income")} onClick={() => { setAccountId(row.account_id || ""); setDate(row.record_date); setMessage(""); setModal({ type: "income", id: row.id, original: row, amount: String(row.amount), reason: row.note || "" }); }}><Pencil size={16} /></button><button type="button" className="icon-button text-red-600 hover:bg-red-50" title={f("Delete other income")} aria-label={f("Delete other income")} onClick={() => { setMessage(""); setModal({ type: "deleteIncome", id: row.id, original: row }); }}><Trash2 size={16} /></button></>}</div></div>)}</div> : <p className="p-12 text-center text-sm text-brand-slate">{query.trim() ? f("No matching finance records.") : tr("noFinanceRecords", "No finance records yet.")}</p>}</div>{modal?.type === "pay" && <Modal close={() => {
    if (!busy) setModal(null);
  }}><h2 className="text-2xl font-bold text-brand-navy">{tr("receivePayment", "Receive payment")}</h2><AccountSelect language={t.language} value={accountId} onChange={setAccountId} disabled={busy} />{message && <Feedback type={feedbackType} className="mt-3">{message}</Feedback>}<p className="my-3 text-brand-slate">{modal.group.ownerName}</p><ContractPaymentSelector rows={modal.group.contracts} selectedIds={modal.selectedIds} onChange={(selectedIds)=>setModal({...modal,selectedIds,amount:""})} language={t.language} disabled={busy}/><div className="mt-3 rounded-xl bg-orange-50 p-4"><p className="text-xs font-semibold text-brand-slate">{f("Selected balance")}</p><p className="mt-1 text-2xl font-bold text-brand-navy">{money(selectedBalance)}</p><button type="button" className="secondary-button mt-3" disabled={busy||!selectedBalance} onClick={()=>setModal({...modal,amount:String(selectedBalance)})}>{f("Pay selected balance in full")}</button></div><p className="mt-3 text-xs text-brand-slate">{f("A partial payment leaves an equal remaining balance on the selected contracts.")}</p><label className="mt-5 block text-sm font-semibold text-brand-navy">{tr("amountReceived", "Amount received")} (AFN)<input required type="number" min="0.01" step="0.01" max={selectedBalance||undefined} value={modal.amount || ""} onChange={(e) => setModal({ ...modal, amount: e.target.value })} className="input mt-1.5 px-3 py-2.5" /></label><label className="mt-4 block text-sm font-semibold text-brand-navy">{tr("date", "Date")}<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input mt-1.5 px-3 py-2.5" /></label><button disabled={busy||!modal.selectedIds.length||!selectedBalance} onClick={() => submit(() => recordPayment(modal.group))} className="primary-button mt-6 w-full"><CheckCircle2 size={18} />{tr("savePayment", "Save payment")}</button></Modal>}{modal?.type === "income" && <Modal close={() => {
    if (!busy) setModal(null);
  }}><h2 className="text-2xl font-bold text-brand-navy">{modal.id ? f("Edit other income") : tr("recordOtherIncome", "Record other income")}</h2><AccountSelect language={t.language} value={accountId} onChange={setAccountId} disabled={busy} />{message && <Feedback type={feedbackType} className="mt-3">{message}</Feedback>}<form onSubmit={(e) => submit(saveIncome, e)} className="mt-5 space-y-4"><label className="block text-sm font-semibold text-brand-navy">{tr("reason", "Reason")}<input required type="text" value={modal.reason} onChange={(e) => setModal({ ...modal, reason: e.target.value })} className="input mt-1.5 px-3 py-2.5" /></label><label className="block text-sm font-semibold text-brand-navy">{tr("amount", "Amount")} (AFN)<input required type="number" min="0.01" step="0.01" value={modal.amount} onChange={(e) => setModal({ ...modal, amount: e.target.value })} className="input mt-1.5 px-3 py-2.5" /></label><label className="block text-sm font-semibold text-brand-navy">{tr("date", "Date")}<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input mt-1.5 px-3 py-2.5" /></label><button disabled={busy} className="primary-button w-full"><Plus size={18} />{modal.id ? f("Save changes") : tr("saveRecord", "Save record")}</button></form></Modal>}{modal?.type === "deleteIncome" && <Modal close={() => { if (!busy) setModal(null); }}><h2 className="text-2xl font-bold text-brand-navy">{f("Delete other income")}</h2><p className="mt-4 text-brand-slate">{f("Delete this other income entry? Its amount will be removed from the account balance.")}</p><p className="mt-3 font-semibold text-brand-navy">{modal.original.note || "—"} · {money(modal.original.amount)} · {modal.original.record_date}</p>{message && <Feedback type={feedbackType} className="mt-3">{message}</Feedback>}<div className="mt-6 flex gap-3"><button type="button" disabled={busy} className="rounded-xl bg-red-600 px-5 py-3 font-semibold text-white disabled:opacity-50" onClick={() => submit(deleteIncome, undefined, { requireAccount: false })}><Trash2 size={16} className="inline" /> {f("Delete other income")}</button><button type="button" disabled={busy} className="secondary-button" onClick={() => setModal(null)}>{f("Cancel")}</button></div></Modal>}{modal?.type === "salary" && <Modal close={() => {
    if (!busy) setModal(null);
  }}><h2 className="text-2xl font-bold text-brand-navy">{tr("salaryPayment", "Salary payment")}</h2><AccountSelect language={t.language} value={accountId} onChange={setAccountId} disabled={busy} />{message && <Feedback type={feedbackType} className="mt-3">{message}</Feedback>}<form onSubmit={(e) => submit(saveSalary, e)} className="mt-5 space-y-4"><label className="block text-sm font-semibold text-brand-navy">{tr("employee", "Employee")}<select required value={modal.id || ""} onChange={(e) => setModal({ ...modal, id: e.target.value, amount: "" })} className="input mt-1.5 px-3 py-2.5"><option value="">{tr("employee", "Employee")}</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.full_name} ({employee.employee_code})</option>)}</select></label>{selectedSalary.employee && <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-4 text-center"><div><p className="text-xs text-brand-slate">{tr("monthlySalary", "Monthly salary")}</p><p className="mt-1 font-bold text-brand-navy">{money(selectedSalary.monthlySalary)}</p></div><div><p className="text-xs text-brand-slate">{tr("paidThisMonth", "Paid this month")}</p><p className="mt-1 font-bold text-brand-navy">{money(selectedSalary.paid)}</p></div><div><p className="text-xs text-brand-slate">{tr("remainingSalary", "Remaining")}</p><p className="mt-1 font-bold text-brand-orange">{money(selectedSalary.remaining)}</p></div></div>}<label className="block text-sm font-semibold text-brand-navy">{tr("amountGiven", "Amount paid now")}<input required type="number" min="0" max={selectedSalary.remaining || void 0} value={modal.amount || ""} onChange={(e) => setModal({ ...modal, amount: e.target.value })} className="input mt-1.5 px-3 py-2.5" /></label><label className="block text-sm font-semibold text-brand-navy">{tr("date", "Date")}<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input mt-1.5 px-3 py-2.5" /></label><button disabled={busy} className="primary-button w-full">{tr("saveRecord", "Save record")}</button></form></Modal>}</section>;
}
export {
  FinancePage as default
};
