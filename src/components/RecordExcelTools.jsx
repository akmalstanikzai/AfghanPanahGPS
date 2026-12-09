import usePopupState from '../lib/usePopupState'
import AccountSelect from './AccountSelect'
import {accountText,accountError} from '../lib/accountText'
import { expenseWorkbookBuffer } from '../lib/expenseExcel'
import { useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from '../lib/supabase'
import { recordsWorkbook, parseRecordRows } from '../lib/recordsSpreadsheet'
export default function RecordExcelTools({ kind, records, branches = [], technicians = [], employees = [], t, reload, setMessage }) {
  const [accountId,setAccountId]=useState(''),[error,setError]=usePopupState();
  const [preview,setPreview] = useState(null), [busy,setBusy] = useState(false), lock = useRef(false)
  const download = async template => {
    try {
      if(kind !== 'expense') return XLSX.writeFile(recordsWorkbook(kind,records,branches,technicians,t,template),'branches'+(template ? '-template' : '')+'.xlsx')
      const bytes=await expenseWorkbookBuffer(records,branches,technicians,employees,t,template)
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
      const link=document.createElement('a');link.href=url;link.download='expenses'+(template ? '-template' : '')+'.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
    } catch(error){setMessage(error.message)}
  }
  const read = async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file || lock.current) return
    try {
      const workbook = XLSX.read(await file.arrayBuffer(),{type:'array'})
      const rows = parseRecordRows(XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]],{defval:''}),kind,branches,technicians,records,t,employees)
      if (!rows.length) throw new Error(t.noValidImportRows)
      setPreview(rows)
    } catch(error) { setMessage(error.message) }
  }
  const save = async () => {
    if (lock.current || !supabase) return
    if(kind==='expense'&&!accountId){setError(accountText(t.language).ACCOUNT_REQUIRED);return}
    lock.current = true; setBusy(true);setError('')
    try {
      const {error} = await supabase.from(kind === 'branch' ? 'branches' : 'expenses').insert(kind==='expense'?preview.map(row=>({...row,account_id:accountId})):preview)
      if (error) throw error
      setMessage(`${preview.length} ${t.recordsImported}`, 'success'); setPreview(null); await reload()
    } catch(error) { setError(accountError(error.message,t.language));setMessage(accountError(error.message,t.language)) }
    finally { lock.current=false; setBusy(false) }
  }
  return <div className="mb-5 flex flex-wrap gap-2"><button className="secondary-button" onClick={() => download(false)}>{t.exportExcel || 'Export Excel'}</button><button className="secondary-button" onClick={() => download(true)}>{t.staffTemplate}</button><label className="secondary-button cursor-pointer">{t.staffImport}<input disabled={busy} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={read}/></label>
    {preview && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4"><div className="max-h-[90vh] w-full max-w-xl overflow-auto rounded-2xl bg-white p-6"><h2 className="text-xl font-bold">{t.recordsPreview} ({preview.length})</h2><p className="my-3 text-sm text-brand-slate">{t.recordsImportHelp}</p><div className="max-h-64 overflow-auto">{preview.map((row,index) => <p className="border-b py-2" key={index}>{kind === 'branch' ? row.branch_name : `${row.reason} · ${row.expense_date} · ${row.amount}`}</p>)}</div>{kind==='expense'&&<AccountSelect cashOnly value={accountId} onChange={setAccountId} language={t.language} disabled={busy}/>} {error&&<p role="alert" className="mt-3 text-red-700">{error}</p>}<div className="mt-4 flex gap-2"><button disabled={busy} className="primary-button" onClick={save}>{busy ? t.saving || 'Saving…' : t.staffImport}</button><button disabled={busy} className="secondary-button" onClick={() => setPreview(null)}>{t.cancel || 'Cancel'}</button></div></div></div>}
  </div>
}
