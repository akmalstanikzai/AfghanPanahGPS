import useFeedback from '../../lib/useFeedback'
import Feedback from '../../components/Feedback'
import AccountSelect from "../../components/AccountSelect";
import { accountError } from "../../lib/accountText";
import { expenseOwnerOptions } from "../../lib/expenseOwners";
import RecordExcelTools from "../../components/RecordExcelTools";
import { allRows } from "../../lib/allRows";
import { useEffect, useMemo, useState, useRef } from "react";
import { Pencil, Plus, ReceiptText, Search, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { defaultExpenseCategory, expenseCategories } from "../../lib/expenseCategories";
const empty = { account_id: "", category: defaultExpenseCategory, reason: "", responsibility_type: "admin", branch_id: "", technician_id: "", employee_id: "", expense_date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), amount: "" };
const Modal = ({ children, close }) => <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4"><div className="max-h-[90vh] overflow-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"><button onClick={close} className="float-right p-2 text-brand-slate"><X size={20} /></button>{children}</div></div>;
const Field = ({ label, value, onChange, type = "text" }) => <label className="text-sm font-semibold text-brand-navy">{label}<input required type={type} min={type === "number" ? 0.01 : void 0} step={type === "number" ? "0.01" : void 0} value={value} onChange={(e) => onChange(e.target.value)} className="input mt-1.5 px-3 py-2.5" /></label>;
const Picker = ({ label, value, onChange, items, name }) => <label className="text-sm font-semibold text-brand-navy">{label}<select required value={value} onChange={(e) => onChange(e.target.value)} className="input mt-1.5 px-3 py-2.5"><option value="">{label}</option>{items.map((item) => <option key={item.id} value={item.id}>{item[name]}</option>)}</select></label>;
const Card = ({ label, value }) => <div className="rounded-xl bg-white p-5 shadow-card"><p className="text-xs font-semibold uppercase text-brand-slate">{label}</p><p className="mt-2 text-3xl font-bold text-brand-navy">{Number(value).toLocaleString()}</p></div>;
function ExpensePage({ t }) {
  const [busy, setBusy] = useState(false), saveLock = useRef(false);
  const [editing, setEditing] = useState(null);
  const editText = { en: ["Edit expense", "Save changes"], fa: ["\u0648\u06CC\u0631\u0627\u06CC\u0634 \u0645\u0635\u0631\u0641", "\u0630\u062E\u06CC\u0631\u0647 \u062A\u063A\u06CC\u06CC\u0631\u0627\u062A"], ps: ["\u0644\u06AB\u069A\u062A \u0633\u0645 \u06A9\u0693\u0626", "\u0628\u062F\u0644\u0648\u0646\u0648\u0646\u0647 \u062E\u0648\u0646\u062F\u064A \u06A9\u0693\u0626"] }[t.language] || ["Edit expense", "Save changes"];
  const categoryLabel = { en: "Expense category", fa: "دسته‌بندی مصرف", ps: "د لګښت کټګوري" }[t.language] || "Expense category";
  const openExpense = (item = null) => {
    setEditing(item);
    setForm(item ? Object.fromEntries(Object.keys(empty).map((key) => [key, key === "category" ? item[key] || defaultExpenseCategory : item[key] ?? ""])) : { ...empty, expense_date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) });
    setMessage("");
    setModal(true);
  };
  const tr = (key, fallback) => t?.[key] || fallback;
  const [employees, setEmployees] = useState([]);
  const [expenses, setExpenses] = useState([]), [branches, setBranches] = useState([]), [technicians, setTechnicians] = useState([]), [form, setForm] = useState(empty), [modal, setModal] = useState(false), [query, setQuery] = useState(""), [message, setMessage, feedbackType] = useFeedback();
  const load = async () => {
    if (!supabase) return;
    const [a, b, c, d] = await Promise.all([supabase.from("expenses").select("*, branches(branch_name), technicians(full_name)").order("expense_date", { ascending: false }), supabase.from("branches").select("id, branch_name, branch_code").order("branch_name"), supabase.from("technicians").select("id, full_name, technician_code").order("full_name"), supabase.from("employees").select("id,full_name,employee_code").order("full_name")].map(allRows));
    if (!a.error) setExpenses(a.data || []);
    if (!b.error) setBranches(b.data || []);
    if (!c.error) setTechnicians(c.data || []);
    if (!d.error) setEmployees(d.data || []);
    const error = [a, b, c, d].find((result) => result.error)?.error;
    if (error) setMessage(error.message);
  };
  useEffect(() => {
    load();
  }, []);
  const save = async (e) => {
    e.preventDefault();
    if (saveLock.current) return;
    saveLock.current = true;
    setBusy(true);
    try {
      const data = { ...form, employee_id: form.responsibility_type === "employee" ? form.employee_id : null, amount: Number(form.amount), branch_id: form.responsibility_type === "branch" ? form.branch_id : null, technician_id: form.responsibility_type === "technician" ? form.technician_id : null };
      let request = supabase.from("expenses");
      if (editing) {
        request = request.update(data).eq("id", editing.id);
        for (const key of Object.keys(empty)) {
          const value = editing[key];
          request = value == null ? request.is(key, null) : request.eq(key, value);
        }
      } else request = request.insert(data);
      const { error } = await request.select("id").single();
      if (error) return setMessage(error.code === "PGRST116" ? { en: "This expense changed or was removed. Close this form and refresh before editing again.", fa: "\u0627\u06CC\u0646 \u0645\u0635\u0631\u0641 \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F\u0647 \u06CC\u0627 \u062D\u0630\u0641 \u0634\u062F\u0647 \u0627\u0633\u062A. \u0641\u0631\u0645 \u0631\u0627 \u0628\u0633\u062A\u0647 \u0648 \u0635\u0641\u062D\u0647 \u0631\u0627 \u062A\u0627\u0632\u0647 \u06A9\u0646\u06CC\u062F.", ps: "\u062F\u0627 \u0644\u06AB\u069A\u062A \u0628\u062F\u0644 \u06CC\u0627 \u0693\u0646\u06AB \u0634\u0648\u06CC \u062F\u06CC. \u0641\u0648\u0631\u0645\u0647 \u0648\u062A\u0693\u0626 \u0627\u0648 \u067E\u0627\u06BC\u0647 \u062A\u0627\u0632\u0647 \u06A9\u0693\u0626." }[t.language] || "Expense changed. Refresh and try again." : accountError(error.message, t.language));
      setForm(empty);
      setEditing(null);
      setModal(false);
      setMessage(tr("expenseSaved", "Expense saved successfully."), 'success');
      await load();
    } catch (error) {
      setMessage(accountError(error.message, t.language));
    } finally {
      saveLock.current = false;
      setBusy(false);
    }
  };
  const filtered = useMemo(() => expenses.filter((item) => `${item.category || defaultExpenseCategory} ${item.reason} ${item.branches?.branch_name || ""} ${item.technicians?.full_name || ""} ${employees.find((employee) => employee.id === item.employee_id)?.full_name || ""} ${item.responsibility_type}`.toLowerCase().includes(query.toLowerCase())), [expenses, query, employees]), total = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const ownerOptions = expenseOwnerOptions(branches, technicians, employees, t);
  const responsibleName = (item) => `${item.category || defaultExpenseCategory} · ${ownerOptions.find((option) => option.value === (item.responsibility_type === "admin" ? "admin" : item.responsibility_type + ":" + item[item.responsibility_type + "_id"]))?.label || "\u2014"}`;
  return <section><div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-semibold text-brand-orange">{tr("expenses", "Expenses").toUpperCase()}</p><h1 className="mt-1 text-3xl font-bold text-brand-navy">{tr("expenses", "Expenses")}</h1><p className="mt-2 text-brand-slate">{tr("expensesDescription", "Record and search administration, branch, and technician expenses.")}</p></div><button onClick={() => openExpense()} className="primary-button"><Plus size={18} /> {tr("addExpense", "Add expense")}</button></div>{message && <Feedback type={feedbackType} className="mb-5 rounded-xl border px-4 py-3 text-sm">{message}</Feedback>}<RecordExcelTools kind="expense" records={expenses} branches={branches} technicians={technicians} employees={employees} t={t} reload={load} setMessage={setMessage} /><div className="mb-5 grid gap-4 sm:grid-cols-2"><Card label={tr("totalExpenses", "Total expenses")} value={total} /><Card label={tr("expenseRecords", "Expense records")} value={expenses.length} /></div><div className="overflow-hidden rounded-2xl bg-white shadow-card"><div className="flex flex-wrap items-center justify-between gap-4 border-b p-5"><h2 className="font-bold text-brand-navy">{tr("expenseHistory", "Expense history")}</h2><div className="relative w-full sm:w-72"><Search size={17} className="absolute left-3 top-3 text-brand-slate" /><input value={query} onChange={(e) => setQuery(e.target.value)} className="input px-10" placeholder={tr("searchExpenses", "Search expenses\u2026")} /></div></div>{filtered.length ? <div className="divide-y">{filtered.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 p-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-brand-orange"><ReceiptText size={19} /></div><div><p className="font-bold text-brand-navy">{item.reason}</p><p className="text-sm text-brand-slate">{responsibleName(item)} · {item.expense_date}</p></div></div><div className="flex items-center gap-3"><p className="font-bold text-brand-navy">{Number(item.amount).toLocaleString()}</p><button className="secondary-button" onClick={() => openExpense(item)} aria-label={editText[0] + ": " + item.reason}><Pencil size={16} />{tr("edit", "Edit")}</button></div></div>)}</div> : <p className="p-12 text-center text-sm text-brand-slate">{tr("noExpensesFound", "No expenses found.")}</p>}</div>{modal && <Modal close={() => {
    if (!busy) setModal(false);
  }}><p className="text-sm font-bold text-brand-orange">{(editing ? editText[0] : tr("newExpense", "New expense")).toUpperCase()}</p><h2 className="mt-1 text-2xl font-bold text-brand-navy">{tr("expenseDetails", "Expense details")}</h2><form onSubmit={save}><fieldset disabled={busy} className="mt-6 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-brand-navy">{categoryLabel}<select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input mt-1.5 px-3 py-2.5">{expenseCategories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label><Field label={tr("reason", "Reason")} value={form.reason} onChange={(value) => setForm({ ...form, reason: value })} /><label className="text-sm font-semibold text-brand-navy">{tr("responsibleFor", "Responsible for")}<select required value={form.responsibility_type === "admin" ? "admin" : form.responsibility_type + ":" + form[form.responsibility_type + "_id"]} onChange={(e) => {
    const [type, id] = e.target.value.split(":");
    setForm({ ...form, responsibility_type: type, branch_id: type === "branch" ? id : "", technician_id: type === "technician" ? id : "", employee_id: type === "employee" ? id : "" });
  }} className="input mt-1.5 px-3 py-2.5">{ownerOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label><Field label={tr("date", "Date")} type="date" value={form.expense_date} onChange={(value) => setForm({ ...form, expense_date: value })} /><Field label={tr("amount", "Amount")} type="number" value={form.amount} onChange={(value) => setForm({ ...form, amount: value })} /><div className="sm:col-span-2"><AccountSelect disabled={busy} cashOnly language={t.language} value={form.account_id} onChange={(id) => setForm({ ...form, account_id: id })} />{message && <Feedback type={feedbackType} className="mt-3">{message}</Feedback>}</div><button disabled={busy} className="primary-button sm:col-span-2"><Plus size={18} /> {editing ? editText[1] : tr("saveExpense", "Save expense")}</button></fieldset></form></Modal>}</section>;
}
export {
  ExpensePage as default
};
