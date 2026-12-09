import usePopupState from '../../lib/usePopupState'
import { kabulToday } from '../../lib/contractNotifications'
import { useRef, useState } from 'react'
import { Printer, QrCode } from 'lucide-react'
import { qrError, qrText } from '../../lib/qrText'
import useQrInventory from './useQrInventory'
import QrCodesTable from './QrCodesTable'
import QrAssignmentForm from './QrAssignmentForm'

export default function QrCodesPage({ language = 'en' }) {
  const inventory = useQrInventory()
  const q = qrText(language)
  const [busy, setBusy] = useState(false)
  const [error, setError] = usePopupState()
  const [notice, setNotice] = usePopupState('success')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [returning,setReturning]=useState(null)
  const [returnDate,setReturnDate]=useState(kabulToday)
  async function returnCode(event) {
    event.preventDefault()
    if(lock.current)return
    lock.current=true;setBusy(true);setError('');setNotice('')
    try {await inventory.returnCode(returning.assignment.id,returnDate);setReturning(null);setNotice(q.returnedSuccess)}
    catch(failure){setError(qrError(failure,language))}
    finally{lock.current=false;setBusy(false)}
  }
  const [assigning, setAssigning] = useState(false)
  const lock = useRef(false)
  async function generate(count) {
    if (lock.current) return
    lock.current = true
    setBusy(true); setError(''); setNotice('')
    try { await inventory.generate(count); setNotice(q.saved) }
    catch (failure) { setError(qrError(failure, language)) }
    finally { lock.current = false; setBusy(false) }
  }
  const codes = inventory.codes.filter(code => (status === 'all' || Boolean(code.assignment) === (status === 'assigned')) && [code.number, code.assignment?.technician?.full_name].join(' ').toLowerCase().includes(search.toLowerCase()))
  return <section dir={language === 'en' ? 'ltr' : 'rtl'} className="qr-generator">
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-bold">{q.title}</h1><p className="mt-2 text-sm text-brand-slate">{q.intro}</p></div><div className="flex flex-wrap gap-3">{[1, 5].map(count => <button key={count} type="button" className="primary-button min-h-11 disabled:opacity-50" disabled={busy || inventory.loading || Boolean(inventory.error)} onClick={() => generate(count)}><QrCode size={18} aria-hidden="true" />{busy ? q.generating : count === 1 ? q.one : q.five}</button>)}<button type="button" className="secondary-button min-h-11 disabled:opacity-50" disabled={busy || inventory.loading || Boolean(inventory.error) || !inventory.available.length} onClick={() => setAssigning(true)}>{q.assign}</button>{codes.length > 0 && <button type="button" className="secondary-button inline-flex min-h-11 items-center gap-2" onClick={() => window.print()}><Printer size={18} aria-hidden="true" />{q.print}</button>}</div></div>
    <p className="mb-6 rounded-xl border bg-white p-4 text-sm text-brand-slate">{q.help}</p>
    {(error || inventory.error) && <div role="alert" className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">{error || qrError(inventory.error, language)}<button type="button" className="secondary-button ms-3" onClick={() => { setError(''); inventory.load() }}>{q.retry}</button></div>}
    {notice && <p role="status" className="mb-4 text-emerald-800">{notice}</p>}
    <div className="mb-4 flex flex-wrap items-center gap-3"><input type="search" className="input max-w-xs px-3" aria-label={q.search} placeholder={q.search} value={search} onChange={event => setSearch(event.target.value)} /><select className="input w-auto px-3" aria-label={q.status} value={status} onChange={event => setStatus(event.target.value)}><option value="all">{q.all} ({inventory.codes.length})</option><option value="unassigned">{q.unassigned} ({inventory.available.length})</option><option value="assigned">{q.assigned} ({inventory.codes.length - inventory.available.length})</option></select><button type="button" className="secondary-button" disabled={inventory.loading || busy} onClick={inventory.load}>{q.refresh}</button></div>
    <QrCodesTable codes={codes} language={language} loading={inventory.loading} onReturn={busy ? undefined : code=>{setReturning(code);setReturnDate(kabulToday());setError('');setNotice('')}} />
    {returning && <form onSubmit={returnCode} className="mt-4 rounded-xl border bg-slate-50 p-4"><p className="mb-3 font-bold">{q.return} · <bdi>{returning.number}</bdi></p><fieldset disabled={busy} className="flex flex-wrap items-end gap-3"><label className="text-sm font-semibold">{q.date}<input autoFocus required type="date" className="input mt-2 px-3" min={returning.assignment.assigned_on} max={kabulToday()} value={returnDate} onChange={event=>setReturnDate(event.target.value)}/></label><button className="primary-button min-h-11">{busy?q.loading:q.return}</button><button type="button" className="secondary-button min-h-11" onClick={()=>setReturning(null)}>{q.cancel}</button></fieldset></form>}
    {assigning && <QrAssignmentForm inventory={inventory} language={language} onClose={() => setAssigning(false)} onSaved={() => setNotice(q.assignedSuccess)} />}
  </section>
}
