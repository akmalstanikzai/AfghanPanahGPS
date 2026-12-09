import useFeedback from '../../lib/useFeedback'
import Feedback from '../../components/Feedback'
import ContractAttachments from './ContractAttachments'
import { qrError } from '../../lib/qrText';
import ContractQrField from '../qr/ContractQrField';
import { withInventoryDevice } from '../../lib/contractDevice';
import { ministryProvince } from '../../lib/ministry'
import { staffStatus } from '../../lib/staffStatus'
import { allRows } from '../../lib/allRows';
import { financeBalances } from '../finance/financeLedger';
import ContractFinanceFields from './ContractFinanceFields';
import { paymentSummary } from '../../lib/contractFinance';
import { flushSync } from 'react-dom';
import { downloadContractPdf } from '../../lib/contractPdf';
import { contractUi } from '../../lib/contractUi';
import React, { useEffect, useRef, useState } from 'react';
import ContractPage, { INITIAL_CONTRACT } from './ContractPage';
import { saveContract, listContracts, matchesContract } from '../../lib/contracts';
import { supabase } from '../../lib/supabase';
import { formatSolarHijri } from '../../lib/solarHijri';

const blank = () => ({ contract_number: '', language: 'fa', starts_on: new Date().toISOString().slice(0, 10), expires_on: '', contract_type: 'new', contract_data: Object.fromEntries(Object.keys(INITIAL_CONTRACT.contract_data).map(key => [key, ''])) });
export default function ContractManager({ language = 'en', initialRenewalContractId = null }) {
  const ui = contractUi(language);
  const editorRef = useRef(null);
  const [payments, setPayments] = useState([]);
  const [downloading, setDownloading] = useState(false);
  const [attachmentsBusy, setAttachmentsBusy] = useState(false);
  const [attachmentDraft, setAttachmentDraft] = useState(0);
  const downloadLock = useRef(false);
  const showEditor = () => requestAnimationFrame(() => { editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); editorRef.current?.focus({ preventScroll: true }); });
  const [records, setRecords] = useState([]), [query, setQuery] = useState('');
  const [references, setReferences] = useState({ owners: [], technicians: [], companies: [], branches: [] });
  const [contract, setContract] = useState(blank), [mode, setMode] = useState('new'), [parent, setParent] = useState(null);
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(false), [notice, setNotice, feedbackType] = useFeedback();
  const lock = useRef(false);
  const handledRenewalId = useRef(null);
  const refresh = async () => {
    setLoading(true); setNotice('');
    try { setRecords(await listContracts()); if (supabase) { const { data, error } = await allRows(supabase.from('finance_records').select('*').eq('record_type', 'collection')); if (error) throw error; setPayments(data || []); } } catch (error) { setNotice(error.message?.startsWith('QR_') ? qrError(error, language) : ui(error.message)); }
    finally { setLoading(false); }
  };
  const refreshReferences = async () => {
    if (!supabase) return;
    const [customers, technicians, companies, branches, employees, devices, qrCodes, qrAssignments, qrContracts] = await Promise.all([
      supabase.from('customers').select('id, full_name, phone_number, nid, province, customer_role').eq('customer_role', 'owner').order('full_name'),
      supabase.from('technicians').select('id, technician_code, full_name, status, branch_id, nid').order('full_name'),
      supabase.from('transportation_companies').select('id, name, company_owner, phone_number, address').order('name'),
      supabase.from('branches').select('id, branch_name, branch_code, branch_location').order('branch_name'),
      supabase.from('employees').select('nid,employment_status'),
      supabase.from('inventory_stock').select('id,owner_id,kind,device_imei,device_model').eq('kind','device'),
      supabase.from('qr_codes').select('id,number'),
      supabase.from('technician_qr_assignments').select('id,qr_code_id,technician_id,returned_on'),
      supabase.from('contracts').select('id,qr_code_id,parent_contract_id,finance_active'),
    ].map(allRows));
    const referenceError = [customers, technicians, companies, branches, employees, devices, qrCodes, qrAssignments, qrContracts].find(result => result.error)?.error;
    if (referenceError) { setNotice(['42P01','42703','PGRST204','PGRST205'].includes(referenceError.code) ? qrError(referenceError, language) : ui(referenceError.message)); setReferences(previous => ({ ...previous, technicians: [] })); return; }
    const loaded = { owners: customers.data || [], technicians: (technicians.data || []).map(technician => ({ ...technician, status: staffStatus(technician, employees.data || []) })), companies: companies.data || [], branches: branches.data || [], devices:devices.data || [], qrCodes:qrCodes.data || [], qrAssignments:qrAssignments.data || [], qrContracts:qrContracts.data || [] };
    setReferences(loaded);return loaded;
  };
  useEffect(() => { refresh(); refreshReferences(); window.addEventListener('focus', refreshReferences); return () => window.removeEventListener('focus', refreshReferences); }, []);
  const open = (record, action, scroll = true, preserveAttachments = false) => {
    if (!preserveAttachments) setAttachmentDraft(value => value + 1);
    if (scroll) showEditor();
    setParent(record); setMode(action); setNotice('');
    setContract({ ...record, contract_number: action !== 'renewal' ? record.contract_number : '',
      contract_type: action === 'renewal' ? 'renewal' : record.contract_data.contract_type || (record.parent_contract_id ? 'renewal' : 'new'),
      starts_on: action === 'renewal' ? record.expires_on : record.starts_on,
      expires_on: action === 'renewal' ? '' : record.expires_on,
      finance_active: action !== 'renewal' ? record.finance_active : true,
      initial_payment: action !== 'renewal' ? record.initial_payment : 0,
      discount_amount: action === 'renewal' ? 0 : record.discount_amount,
      contract_data: { ...blank().contract_data, ...record.contract_data },
    });
  };
  useEffect(() => {
    if (loading || !initialRenewalContractId || handledRenewalId.current === initialRenewalContractId) return;
    handledRenewalId.current = initialRenewalContractId;
    const target = records.find(record => record.id === initialRenewalContractId && record.finance_active !== false);
    if (target) open(target, 'renewal');
    else setNotice(ui('Contract not found. Refresh and try again.'));
  }, [loading, records, initialRenewalContractId]);
  const save = async () => {
    if (lock.current) return;
    lock.current = true; setSaving(true); setNotice('');
    try {
      if (contract.technician_id) {
        const technician = await supabase.from('technicians').select('id,nid,status').eq('id',contract.technician_id).single();
        const employees = await allRows(supabase.from('employees').select('nid,employment_status'));
        if (technician.error || employees.error) throw technician.error || employees.error;
        if (staffStatus(technician.data,employees.data) !== 'active') throw new Error('Only active staff can be assigned to a contract.');
      }
      const loaded=await refreshReferences();
      if(!loaded)throw new Error('Could not load inventory. Refresh and try again.');
      const resolved=withInventoryDevice(contract,loaded.devices);
      if(!resolved.contract_data.device_type)throw new Error('Device model could not be verified. Check this IMEI in inventory.');
      const saved = await saveContract(resolved, mode, parent);
      await refresh(); await refreshReferences(); open(saved, 'view', true, true);
      setNotice(ui("Contract saved successfully."), 'success');
    } catch (error) { setNotice(error.message?.startsWith('QR_') ? qrError(error, language) : ui(error.message)); }
    finally { lock.current = false; setSaving(false); }
  };
  const download = async (record) => {
    if (downloadLock.current) return;
    downloadLock.current = true; setDownloading(true);
    try {
      const loaded=await refreshReferences();
      if(!loaded)throw new Error('Could not load inventory. Refresh and try again.');
      const resolved=withInventoryDevice(record,loaded.devices);
      if(!resolved.contract_data.device_type)throw new Error('Device model could not be verified. Check this IMEI in inventory.');
      flushSync(() => {setReferences(loaded);open(resolved, 'view', false)});
      const branch = references.branches.find(item => item.id === record.branch_id);
      await downloadContractPdf(record, { branchProvince: ministryProvince(branch?.branch_location || '') });
    } catch (error) { setNotice(ui("خطا در دانلود PDF: ") + error.message); }
    finally { downloadLock.current = false; setDownloading(false); }
  };
  const assignedSummaries = new Map(financeBalances(records, payments, references.branches, references.technicians).flatMap(group => group.contracts.map(row => [row.contract.id, { ...row, status: row.remaining === 0 ? 'Paid' : row.received > 0 ? 'Partial paid' : 'Unpaid' }])));
  const summaryFor = record => assignedSummaries.get(record.id) || paymentSummary(record, payments);
  const filtered = records.filter(record => matchesContract(record, query));
  return <div dir={language === "en" ? "ltr" : "rtl"}>
    <section className="rounded-xl border bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{ui("همه قراردادها / All contracts")} ({records.length})</h1>
        <button className="primary-button" disabled={saving || downloading || attachmentsBusy} onClick={() => { setAttachmentDraft(value => value + 1); setContract(blank()); setMode('new'); setParent(null); setNotice(''); showEditor(); }}>{ui("قرارداد جدید / New contract")}</button>
      </div>
      <label className="mt-4 block text-sm font-semibold">{ui("جستجوی مشتری و قرارداد / Search customer or contract")}<input type="search" className="input mt-2 px-4" value={query} onChange={e => setQuery(e.target.value)} placeholder={ui("نام، تماس، تذکره، پلیت یا نمبر قرارداد")} />
      </label>
      <p className="my-3 text-sm text-slate-500">{ui("Edits update the same contract. Renewals create a new contract.")}</p>
      <div className="max-h-96 overflow-auto"><table className="w-full min-w-[900px] text-start text-sm">
        <thead className="bg-slate-100"><tr>{[ui("قرارداد"), ui("مشتری"), ui("پلیت"), ui("آغاز / ختم"), ui("نوعیت"), ui("قرارداد قبلی"), ui("Payment status"), ui("عملیات")].map(label => <th className="p-3" key={label}>{label}</th>)}</tr></thead>
        <tbody>{filtered.map(record => <tr key={record.id} className="border-b">
          <td className="p-3" dir="ltr">{record.contract_number}</td>
          <td className="p-3">{record.contract_data.owner_name}<div className="text-xs text-slate-500">{record.contract_data.owner_phone}</div></td>
          <td className="p-3">{record.contract_data.plate_number}</td>
          <td className="p-3">{formatSolarHijri(record.starts_on)}<br />{formatSolarHijri(record.expires_on)}</td>
          <td className="p-3">{record.contract_data.history_action === 'edit' ? ui("ویرایش") : record.contract_data.contract_type === 'renewal' || record.parent_contract_id ? ui("تمدید") : ui("جدید")}</td>
          <td className="p-3">{records.find(item => item.id === record.parent_contract_id)?.contract_number || '—'}</td>
          <td className="p-3">{ui(record.finance_active === false ? "Previous version" : summaryFor(record).status)}</td><td className="p-3"><div className="flex gap-2">{[['view', ui("مشاهده")], ['edit', ui("ویرایش")], ['renewal', ui("تمدید")]].map(([action, label]) => <button disabled={saving || downloading || attachmentsBusy} className="secondary-button whitespace-nowrap" key={action} onClick={() => open(record, action)}>{label}</button>)}<button disabled={saving || downloading || attachmentsBusy} className="secondary-button whitespace-nowrap" onClick={() => download(record)}>{downloading ? ui("در حال ایجاد فایل...") : ui("دریافت PDF")}</button></div></td>
        </tr>)}</tbody>
      </table>{loading ? <p className="p-6 text-center">{ui("در حال بارگذاری...")}</p> : !filtered.length && <p className="p-6 text-center">{ui("قراردادی یافت نشد.")}</p>}</div>
      <button className="mt-3 text-sm text-blue-700" onClick={refresh} disabled={loading}>{ui("تازه‌سازی / Refresh")}</button>
    </section>
    {notice && <Feedback type={feedbackType} className="my-4 rounded-lg border p-4">{notice}</Feedback>}
    <div ref={editorRef} tabIndex={-1} className="my-4 flex flex-wrap items-center gap-3 outline-none">
      <strong>{mode === 'view' ? ui("مشاهده قرارداد") : mode === 'edit' ? ui("ویرایش") : mode === 'renewal' ? ui("تمدید قرارداد") : ui("قرارداد جدید")}{parent && ` — ${parent.contract_number}`}</strong>
      {mode !== 'view' && <button className="primary-button disabled:opacity-50" disabled={saving || downloading || attachmentsBusy} onClick={save}>{saving ? ui("در حال ذخیره...") : ui("ذخیره قرارداد / Save contract")}</button>}
      {mode !== 'view' && <span className="text-sm text-slate-500">{ui("قبل از دریافت PDF قرارداد را ذخیره کنید.")}</span>}
    </div>
    <ContractFinanceFields contract={contract} setContract={setContract} readOnly={mode === 'view' || saving || downloading || attachmentsBusy} mode={mode} records={payments} savedSummary={summaryFor(contract)} language={language} />
    <ContractPage attachmentField={<><ContractAttachments key={attachmentDraft} contractId={mode === 'renewal' ? null : contract.id} language={language} disabled={saving || downloading || attachmentsBusy} onBusyChange={setAttachmentsBusy} />{mode !== 'view' && <div className="mb-5 flex justify-end"><button type="button" className="primary-button min-h-11 disabled:opacity-50" disabled={saving || downloading || attachmentsBusy} onClick={save}>{saving ? ui("در حال ذخیره...") : ui("ذخیره قرارداد / Save contract")}</button></div>}</>} qrField={<ContractQrField contract={contract} setContract={setContract} references={references} language={language} readOnly={mode === 'view' || saving || downloading || attachmentsBusy} mode={mode} parentId={mode === 'renewal' ? parent?.id : contract.parent_contract_id}/>} uiLanguage={language} contract={contract} setContract={setContract} references={references} readOnly={mode === 'view' || saving || downloading || attachmentsBusy} saved={mode === 'view'} />
  </div>;
}
