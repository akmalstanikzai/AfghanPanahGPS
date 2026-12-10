import SearchableSelect from '../../components/SearchableSelect';
import usePopupState from '../../lib/usePopupState'
import { withInventoryDevice } from '../../lib/contractDevice';
import { serviceMonths, serviceFeeLabel } from '../../lib/serviceMonths';
// D:/Rayan Tech solution/TryGPS/src/features/contracts/ContractPage.jsx
import React, { useState } from 'react';
import { Download, Printer, FileText, Cpu, User, Users, Building2, Car, Sparkles, RotateCcw } from 'lucide-react';
import { ContractDocument } from '../../components/ContractDocument';
import { contractUi } from '../../lib/contractUi';
import { downloadContractPdf, printContract } from '../../lib/contractPdf';
import SolarHijriDateInput from '../../components/SolarHijriDateInput';

export const INITIAL_CONTRACT = {
  contract_number: 'AP001076',
  language: 'fa',
  starts_on: '2026-09-01',
  expires_on: '2027-09-01',
  contract_type: 'new',
  contract_data: {
    device_price: 3000,
    service_fee: 2400,
    total_amount: 5400,
    total_amount_words: 'پنج هزار چهار صد',
    imei: '861327082608014',
    sim_number: '0703971379',
    warranty: 'یک سال',
    device_type: 'FMC920',
    monitoring_hours: '24 ساعته',
    coverage_area: 'سرتاسر کشور',
    network_connection: '4G/3G/2G',
    tracking_accuracy: 'کمتر از ۳ متر',
    owner_name: 'گلاخان',
    owner_phone: '0767032381',
    nid: '1400-0400-09218',
    owner_address: 'کابل',
    driver_name: 'گلاخان',
    driver_phone: '0767032381',
    driver_route: 'چهار سمت',
    driver_terminal: 'پلچرخی',
    company_name: 'شرکت ترانسپورتی اصلاح',
    company_owner: 'محیب',
    company_phone: '0766810022',
    company_address: 'کابل پلچرخی',
    plate_number: '28887',
    plate_issue: 'بس کابل',
    vehicle_type: 'هایس جاپانی',
    vehicle_model: '2014',
    vehicle_color: 'سفید',
    capacity: '15 نفری',
    chassis_number: 'JTGJX02P8E0053744',
    provider_name: 'منیژه',
    provider_phone: '0711146222',
    technician_name: 'نورالله',
    is_speed_multiplexer_installed: 'ریلی نصب شد',
    is_app_activated: 'بلی',
    install_address: 'کابل',
  },
};

export function ContractPage({ contract, setContract, references = { owners: [], technicians: [], companies: [] }, readOnly = false, saved = false, uiLanguage = 'en', qrField = null, attachmentField = null }) {
  const ui = contractUi(uiLanguage);
  const language = contract.language;
  const [isPrinting, setIsPrinting] = useState(false);
  const [error, setError] = usePopupState();
  const setLanguage = (value) => setContract(prev => ({ ...prev, language: value }));
  const [isDownloading, setIsDownloading] = useState(false);
  const printableContract = withInventoryDevice(contract, references.devices || []);
  const d = contract.contract_data;
  const selectOwner = (id) => { const owner = references.owners.find(item => item.id === id); if (!owner) return; setContract(prev => ({ ...prev, contract_data: { ...prev.contract_data, customer_id: owner.id, owner_name: owner.full_name, owner_phone: owner.phone_number, nid: owner.nid, owner_address: owner.province } })); };
  const selectTechnician = (id) => { const technician = references.technicians.find(item => item.id === id); if (!technician || technician.status !== 'active') return; setContract(prev => ({ ...prev, technician_id: technician.id, branch_id: technician.branch_id || null, contract_data: { ...prev.contract_data, technician_name: technician.full_name } })); };
  const selectBranch = (id) => { setContract(prev => ({ ...prev, branch_id: id || null, technician_id: null, contract_data: { ...prev.contract_data, technician_name: '' } })); };
  const selectCompany = (id) => { const company = references.companies.find(item => item.id === id); if (!company) return; setContract(prev => ({ ...prev, contract_data: { ...prev.contract_data, transportation_company_id: company.id, company_name: company.name, company_owner: company.company_owner || '', company_phone: company.phone_number || '', company_address: company.address || '' } })); };

  const updateContract = (field, value) => {
    setContract((prev) => ({ ...prev, [field]: value }));
  };

  const updateData = (field, value) => {
    setContract((prev) => {
      const updated = { ...prev.contract_data, [field]: value };
      if (field === 'device_price' || field === 'service_fee') {
        const p = field === 'device_price' ? Number(value || 0) : Number(prev.contract_data.device_price || 0);
        const f = field === 'service_fee' ? Number(value || 0) : Number(prev.contract_data.service_fee || 0);
        updated.total_amount = p + f;
        updated.total_amount_number = String(p + f);
      }
      return { ...prev, contract_data: updated };
    });
  };

  const handleDownload = async () => {
    try {
      if (!printableContract.contract_data.device_type) throw new Error('Device model could not be verified. Refresh and check this IMEI in inventory.');
      setError('');
      setIsDownloading(true);
      await downloadContractPdf(contract, {
        elementId: 'contract-printable-document',
        filename: `${contract.contract_number}-${contract.contract_data?.plate_number || 'contract'}-${language === 'fa' ? 'dari' : 'pashto'}.pdf`,
      });
    } catch (err) {
      console.error(err);
      setError(ui('خطا در دانلود PDF: ') + (err.message || 'Error'));
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = async () => {
    setIsPrinting(true); setError('');
    try { if (!printableContract.contract_data.device_type) throw new Error('Device model could not be verified. Refresh and check this IMEI in inventory.'); await printContract(); }
    catch (err) { setError(ui('خطا در چاپ: ') + err.message); }
    finally { setIsPrinting(false); }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-6" dir={uiLanguage === "en" ? "ltr" : "rtl"}>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {/* Top Bar */}
      <div className="mx-auto max-w-6xl mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-4 shadow-sm border border-slate-200">
        <div>
          <h1 className="text-base font-bold text-slate-900">{ui("ثبت و صدور قرارداد افغان پناه (GPS)")}</h1>
          <p className="text-xs text-slate-500">{ui("معلومات را وارد کرده و دکمه دریافت فایل PDF را کلیک کنید.")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs">{ui("زبان سند")}</span>
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs">
            <button
              disabled={readOnly} onClick={() => { setLanguage('fa'); updateContract('language', 'fa'); }}
              className={`rounded-md px-3 py-1 font-bold ${language === 'fa' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'}`}
            >{ui("دری")}</button>
            <button
              disabled={readOnly} onClick={() => { setLanguage('ps'); updateContract('language', 'ps'); }}
              className={`rounded-md px-3 py-1 font-bold ${language === 'ps' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'}`}
            >{ui("پښتو")}</button>
          </div>

          <button
            disabled={!saved || isPrinting || isDownloading} onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Printer size={15} />
            <span>{isPrinting ? ui('در حال چاپ...') : ui('چاپ (Print)')}</span>
          </button>

          <button
            onClick={handleDownload}
            disabled={isDownloading || isPrinting || !saved}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-red-700 disabled:opacity-50"
          >
            <Download size={15} />
            <span>{isDownloading ? ui("در حال ایجاد فایل...") : ui("دریافت فایل قرارداد (PDF)")}</span>
          </button>
        </div>
      </div>

      {/* Input Form */}
      <fieldset disabled={readOnly} className="mx-auto max-w-6xl space-y-5">
        {/* Section 1 */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 border-b pb-2 mb-3">{ui("۱. مشخصات و پرداخت‌های مالی قرارداد")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">{ui("نمبر مسلسل قرارداد")}</label>
              <input
                type="text"
                placeholder={ui("خودکار / Automatic")} value={contract.contract_number}
                readOnly
                className="w-full border p-2 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("نوعیت قرارداد")}</label>
              <select
                value={contract.contract_type}
                onChange={(e) => updateContract('contract_type', e.target.value)}
                className="w-full border p-2 rounded-md"
              >
                <option value="new">{ui("جدید (New)")}</option>
                <option value="renewal">{ui("تمدیدی (Renewal)")}</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("تاریخ آغاز")}</label>
              <SolarHijriDateInput value={contract.starts_on} onChange={(value) => updateContract('starts_on', value)} ariaLabel={ui('تاریخ آغاز')} required />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("تاریخ ختم")}</label>
              <SolarHijriDateInput value={contract.expires_on} onChange={(value) => updateContract('expires_on', value)} ariaLabel={ui('تاریخ ختم')} required />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("قیمت دستگاه (افغانی)")}</label>
              <input
                type="number"
                value={d.device_price}
                onChange={(e) => updateData('device_price', e.target.value)}
                className="w-full border p-2 rounded-md"
              />
            </div>
            <div>
              <label htmlFor="service-months" className="block font-semibold mb-1">{uiLanguage==='fa'?'تعداد ماه‌های خدمات':uiLanguage==='ps'?'د خدمت میاشتو شمېر':'Service fee months'}</label>
              <input id="service-months" type="number" min="1" step="1" required value={d.service_months ?? serviceMonths(contract)} onChange={e=>updateData('service_months',e.target.value)} className="w-full border p-2 rounded-md" />
            </div>
            <div>
              <label className="block font-semibold mb-1">{serviceFeeLabel(serviceMonths(contract),uiLanguage)}</label>
              <input
                type="number"
                value={d.service_fee}
                onChange={(e) => updateData('service_fee', e.target.value)}
                className="w-full border p-2 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("مجموعه به عدد")}</label>
              <input
                type="number"
                value={d.total_amount_number}
                onChange={(e) => updateData('total_amount_number', e.target.value)}
                className="w-full border p-2 rounded-md font-bold text-emerald-700"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("مجموعه به حروف")}</label>
              <input
                type="text"
                value={d.total_amount_words}
                onChange={(e) => updateData('total_amount_words', e.target.value)}
                className="w-full border p-2 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* Section 2: GPS Device */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 border-b pb-2 mb-3">{ui("۲. مشخصات آله ردیاب (G.P.S)")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">{ui("نمبر IMEI")}</label>
              <input
                type="text"
                value={d.imei}
                onChange={(e) => setContract(prev=>withInventoryDevice({...prev,contract_data:{...prev.contract_data,imei:e.target.value}},references.devices||[]))}
                className="w-full border p-2 rounded-md font-mono"
              />
            </div>
            <div><label className="block font-semibold mb-1">{{en:'Device model (from inventory)',fa:'مدل دستگاه (از موجودی)',ps:'د وسیلې ماډل (له موجودۍ)'}[uiLanguage]||'Device model (from inventory)'}</label><input readOnly value={printableContract.contract_data.device_type} className="w-full border p-2 rounded-md bg-slate-50 font-mono" /></div>
            <div>
              <label className="block font-semibold mb-1">{ui("شماره سیم‌کارت")}</label>
              <input
                type="text"
                value={d.sim_number}
                onChange={(e) => updateData('sim_number', e.target.value)}
                className="w-full border p-2 rounded-md font-mono"
              />
            </div>
            {qrField && <div className="sm:col-span-2">{qrField}</div>}
          </div>
        </div>

        {/* Section 3: Customer, Driver, Company */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 border-b pb-2 mb-3">{ui("۳. مشخصات مالک واسطه، راننده و شرکت ترانسپورتی")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Owner */}
            <div className="p-3 bg-slate-50 rounded-lg space-y-2 border">
              <span className="font-bold text-blue-800 block border-b pb-1">{ui("مالک واسطه")}</span>
              <div>
                <label className="block font-semibold mb-1">{ui("اسم مالک")}</label>
                <SearchableSelect disabled={readOnly} value={d.customer_id || ''} onChange={selectOwner}
                  label={ui("اسم مالک")} placeholder={ui("انتخاب مالک / Select owner")}
                  emptyText={ui("No matching results.")}
                  options={references.owners.map(owner => ({ value: owner.id, label: `${owner.full_name} — ${owner.phone_number || ''}` }))} />
              </div>
              <div>
                <label className="block font-semibold mb-1">{ui("شماره تماس")}</label>
                <input
                  type="text"
                  value={d.owner_phone}
                  onChange={(e) => updateData('owner_phone', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{ui("نمبر تذکره")}</label>
                <input
                  type="text"
                  value={d.nid}
                  onChange={(e) => updateData('nid', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{ui("آدرس")}</label>
                <input
                  type="text"
                  value={d.owner_address}
                  onChange={(e) => updateData('owner_address', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white"
                />
              </div>
            </div>

            {/* Driver */}
            <div className="p-3 bg-slate-50 rounded-lg space-y-2 border">
              <span className="font-bold text-indigo-800 block border-b pb-1">{ui("راننده واسطه")}</span>
              <div>
                <label className="block font-semibold mb-1">{ui("اسم راننده")}</label>
                <input
                  type="text"
                  value={d.driver_name}
                  onChange={(e) => updateData('driver_name', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{ui("شماره تماس")}</label>
                <input
                  type="text"
                  value={d.driver_phone}
                  onChange={(e) => updateData('driver_phone', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{ui("خط سیر (لین)")}</label>
                <input
                  type="text"
                  value={d.driver_route}
                  onChange={(e) => updateData('driver_route', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{ui("ترمینل / هډه")}</label>
                <input
                  type="text"
                  value={d.driver_terminal}
                  onChange={(e) => updateData('driver_terminal', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white"
                />
              </div>
            </div>

            {/* Company */}
            <div className="p-3 bg-slate-50 rounded-lg space-y-2 border">
              <span className="font-bold text-amber-800 block border-b pb-1">{ui("شرکت ترانسپورتی")}</span>
              <div>
                <label className="block font-semibold mb-1">{ui("اسم شرکت")}</label>
                <SearchableSelect disabled={readOnly} value={d.transportation_company_id || ''} onChange={selectCompany}
                  label={ui("اسم شرکت")} placeholder={ui("انتخاب شرکت / Select company")}
                  emptyText={ui("No matching results.")}
                  options={references.companies.map(company => ({ value: company.id, label: company.name }))} />
              </div>
              <div>
                <label className="block font-semibold mb-1">{ui("مسؤل شرکت")}</label>
                <input
                  type="text"
                  value={d.company_owner}
                  onChange={(e) => updateData('company_owner', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{ui("شماره تماس شرکت")}</label>
                <input
                  type="text"
                  value={d.company_phone}
                  onChange={(e) => updateData('company_phone', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">{ui("آدرس شرکت")}</label>
                <input
                  type="text"
                  value={d.company_address}
                  onChange={(e) => updateData('company_address', e.target.value)}
                  className="w-full border p-1.5 rounded-md bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 4: Vehicle */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 border-b pb-2 mb-3">{ui("۴. مشخصات تخنیکی واسطه نقلیه")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">{ui("نمبر پلیت")}</label>
              <input
                type="text"
                value={d.plate_number}
                onChange={(e) => updateData('plate_number', e.target.value)}
                className="w-full border p-2 rounded-md font-bold font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("محل صدور و نوعیت پلیت")}</label>
              <input
                type="text"
                value={d.plate_issue}
                onChange={(e) => updateData('plate_issue', e.target.value)}
                className="w-full border p-2 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("نوعیت واسطه")}</label>
              <input
                type="text"
                value={d.vehicle_type}
                onChange={(e) => updateData('vehicle_type', e.target.value)}
                className="w-full border p-2 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("مودل واسطه")}</label>
              <input
                type="text"
                value={d.vehicle_model}
                onChange={(e) => updateData('vehicle_model', e.target.value)}
                className="w-full border p-2 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("رنگ واسطه")}</label>
              <input
                type="text"
                value={d.vehicle_color}
                onChange={(e) => updateData('vehicle_color', e.target.value)}
                className="w-full border p-2 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("ظرفیت (چوکی) / وزن")}</label>
              <input
                type="text"
                value={d.capacity}
                onChange={(e) => updateData('capacity', e.target.value)}
                className="w-full border p-2 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">{ui("نمبر شاسی واسطه")}</label>
              <input
                type="text"
                value={d.chassis_number}
                onChange={(e) => updateData('chassis_number', e.target.value)}
                className="w-full border p-2 rounded-md font-mono uppercase"
              />
            </div>
          </div>
        </div>

        {/* Section 5: Technician & Installation */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 border-b pb-2 mb-3">{ui("۵. تکنیشن و محل نصب")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">{ui("نمایندگی مسئول دریافت پول / Branch responsible for payment")}</label>
              <select disabled={readOnly} value={contract.branch_id || ''} onChange={(e) => selectBranch(e.target.value)} className="w-full border p-2 rounded-md"><option value="">{ui("تکنیشن دفتر مرکزی / Main-office technician")}</option>{(references.branches || []).map(branch => <option key={branch.id} value={branch.id}>{branch.branch_name} ({branch.branch_code})</option>)}</select>
              <p className="mt-1 text-[10px] text-slate-500">{ui("اگر نمایندگی انتخاب شود، تمام مبلغ قرارداد در حساب همان نمایندگی ثبت می‌شود.")}</p>
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("اسم تکنیشن / نصب‌کننده")}</label>
              <select disabled={readOnly} value={contract.technician_id || ''} onChange={(e) => selectTechnician(e.target.value)} className="w-full border p-2 rounded-md"><option value="">{ui("انتخاب تکنیشن / Select technician")}</option>{references.technicians.filter(technician => technician.status !== 'suspended' && (contract.branch_id ? technician.branch_id === contract.branch_id : !technician.branch_id)).map(technician => <option key={technician.id} value={technician.id} disabled={technician.status !== 'active'} style={technician.status !== 'active' ? { color: '#64748b', backgroundColor: '#e2e8f0' } : undefined}>{technician.full_name} ({technician.technician_code}){technician.status !== 'active' ? ` — ${ui('Inactive')}` : ''}</option>)}</select>
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("قید سرعت واسطه (Multiplexer)")}</label>
              <input
                type="text"
                value={d.is_speed_multiplexer_installed}
                onChange={(e) => updateData('is_speed_multiplexer_installed', e.target.value)}
                className="w-full border p-2 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">{ui("آدرس محل نصب آله")}</label>
              <input
                type="text"
                value={d.install_address}
                onChange={(e) => updateData('install_address', e.target.value)}
                className="w-full border p-2 rounded-md"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 border-b pb-2 mb-3">{ui("۶. معلومات تکمیلی سند")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            {[
              ['provider_name', ui('نام مسؤل شرکت')], ['provider_phone', ui('شماره تماس شرکت')], ['provider_address', ui('آدرس دفتر شرکت')], ['provider_date', ui('تاریخ شرکت')], ['is_app_activated', ui('فعال‌سازی اپلیکیشن')], ['technician_date', ui('تاریخ تکنیشن')], ,
            ].map(([field, label]) => <label key={field} className="block font-semibold">{label}<input type={field.includes('date') ? 'date' : 'text'} value={d[field] || ''} onChange={(e) => updateData(field, e.target.value)} className="mt-1 w-full border p-2 rounded-md font-normal" /></label>)}
          </div>
        </div>
      </fieldset>
      {attachmentField}
        {/* Bottom Big Button */}
        <div className="text-center pb-8 pt-2">
          <button
            onClick={handleDownload}
            disabled={isDownloading || isPrinting || !saved}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-red-700 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
          >
            <Download size={18} />
            <span>{isDownloading ? ui("در حال تهیه سند...") : ui("دریافت فایل قرارداد (PDF)")}</span>
          </button>
        </div>
      {/* Printable document used by PDF export */}
      <div className="contract-print-host pointer-events-none fixed -left-[9999px] top-0 w-[1092px]">
        <ContractDocument
          id="contract-printable-document"
          contract={printableContract}
          language={language}
        />
      </div>
    </div>
  );
}

export default ContractPage;
