import { useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from '../lib/supabase'
import { staffWorkbook, parseStaffRows } from '../lib/staffSpreadsheet'
export default function StaffExcelTools({ kind, records, branches, t, reload, setMessage }) {
  const [preview,setPreview] = useState(null), [busy,setBusy] = useState(false), lock = useRef(false)
  const download = template => XLSX.writeFile(staffWorkbook(kind,records,branches,t,template),`${kind}${template ? '-template' : 's'}.xlsx`)
  const read = async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file || lock.current) return
    try {
      const workbook = XLSX.read(await file.arrayBuffer(),{type:'array'})
      const rows = parseStaffRows(XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]],{defval:''}),kind,branches,records,t)
      if (!rows.length) throw new Error(t.noValidStaffRows)
      setPreview(rows)
    } catch(error) { setMessage(error.message) }
  }
  const save = async () => {
    if (lock.current || !supabase) return
    lock.current = true; setBusy(true)
    try {
      const {error} = await supabase.from(kind === 'technician' ? 'technicians' : 'employees').insert(preview)
      if (error) throw error
      setMessage(`${preview.length} ${t.staffImported}`, 'success'); setPreview(null); await reload()
    } catch(error) { setMessage(error.message) }
    finally { lock.current=false; setBusy(false) }
  }
  return <div className="mb-5 flex flex-wrap gap-2"><button className="secondary-button" onClick={() => download(false)}>{t.exportExcel || 'Export Excel'}</button><button className="secondary-button" onClick={() => download(true)}>{t.staffTemplate}</button><label className="secondary-button cursor-pointer">{t.staffImport}<input disabled={busy} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={read}/></label>
    {preview && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4"><div className="max-h-[90vh] w-full max-w-xl overflow-auto rounded-2xl bg-white p-6"><h2 className="text-xl font-bold">{t.staffPreview} ({preview.length})</h2><p className="my-3 text-sm text-brand-slate">{t.staffImportHelp}</p><div className="max-h-64 overflow-auto">{preview.map(row => <p className="border-b py-2" key={row.nid}>{row.full_name} · {row.nid}</p>)}</div><div className="mt-4 flex gap-2"><button disabled={busy} className="primary-button" onClick={save}>{busy ? t.saving || 'Saving…' : t.staffImport}</button><button disabled={busy} className="secondary-button" onClick={() => setPreview(null)}>{t.cancel || 'Cancel'}</button></div></div></div>}
  </div>
}
