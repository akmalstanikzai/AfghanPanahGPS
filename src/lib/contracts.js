import { supabase } from './supabase';
import { financeSettings } from './contractFinance';

export const normalizeSearch = (value) => String(value ?? '').toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).trim();
export function matchesContract(contract, query) {
  const d = contract.contract_data || {};
  const text = normalizeSearch([contract.contract_number, d.owner_name, d.owner_phone, d.nid, d.driver_name, d.driver_phone, d.company_name, d.plate_number, d.imei].join(' '));
  return normalizeSearch(query).split(/\s+/).every(term => text.includes(term));
}
export function contractPayload(contract, mode, parent) {
  if(contract.contract_data.service_months!==undefined&&(!Number.isInteger(Number(contract.contract_data.service_months))||Number(contract.contract_data.service_months)<1))throw new Error('Service fee months must be a positive whole number.');
  if (!contract.contract_data.owner_name?.trim()) throw new Error('نام مالک ضروری است.');
  if (!contract.branch_id && !contract.technician_id) throw new Error('یک نمایندگی یا تکنیشن اصلی برای قرارداد انتخاب کنید.');
  const contractAmount = Number(String(contract.contract_data.total_amount_number || '').replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(contractAmount) || contractAmount <= 0) throw new Error('مبلغ قرارداد ضروری است.');
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  if (!validDate(contract.starts_on) || !validDate(contract.expires_on) || contract.expires_on <= contract.starts_on) throw new Error('تاریخ ختم باید بعد از تاریخ آغاز باشد.');
  const payload = { ...financeSettings(contract),
    ...(contract.qr_code_id===undefined?{}:{qr_code_id:contract.qr_code_id || null}),
    ...(contract.payment_account_id===undefined?{}:{payment_account_id:contract.payment_account_id || null}), language: contract.language, starts_on: contract.starts_on, expires_on: contract.expires_on, technician_id: contract.technician_id || null, branch_id: contract.branch_id || null,
    parent_contract_id: mode === 'edit' ? parent?.parent_contract_id || null : mode === 'new' ? null : parent?.id || null,
    contract_data: { ...contract.contract_data, contract_type: contract.contract_type, history_action: mode === 'edit' ? parent?.contract_data?.history_action : mode },
  };
  if(mode==='edit'){payload.initial_payment=parent.initial_payment;payload.contract_data={...parent.contract_data,...payload.contract_data};for(const key of ['contract_term_months','contract_operation'])if(contract[key]!==undefined)payload[key]=contract[key]}
  // Inserts receive a database-generated number; updates never change identity.
  return payload;
}
export async function listContracts() {
  if (!supabase) throw new Error('اتصال به دیتابیس تنظیم نشده است.');
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.from('contracts').select('*').order('created_at', { ascending: false }).order('id').range(offset, offset + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}
export async function insertContract(payload) {
  if (!supabase) throw new Error('اتصال به دیتابیس تنظیم نشده است.');
  const { data, error } = await supabase.from('contracts').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateContract(payload, original) {
  if (!original?.id) throw new Error('Contract not found. Refresh and try again.')
  const changes=Object.fromEntries(Object.entries(payload).filter(([key,value])=>JSON.stringify(value)!==JSON.stringify(original[key])))
  if(!Object.keys(changes).length)return original
  let query=supabase.from('contracts').update(changes).eq('id',original.id)
  if(original.updated_at)query=query.eq('updated_at',original.updated_at)
  const {data,error}=await query.select().single()
  if(error)throw error
  return data
}

// Only explicit creation actions may insert. A saved/viewed contract is never a new one.
export async function saveContract(contract, mode, original) {
  if (mode === 'view') throw new Error('Open Edit before saving this contract.');
  if (!['new', 'edit', 'renewal'].includes(mode)) throw new Error('Open Edit before saving this contract.');
  if (mode === 'edit' && (!original?.id || contract.id !== original.id))
    throw new Error('Contract not found. Refresh and try again.');
  if (mode === 'new' && (contract.id || contract.contract_number || original))
    throw new Error('Open Edit before saving this contract.');
  const payload = contractPayload(contract, mode, original);
  return mode === 'edit' ? updateContract(payload, original) : insertContract(payload);
}
