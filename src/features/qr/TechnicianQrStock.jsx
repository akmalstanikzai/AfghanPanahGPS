import usePopupState from '../../lib/usePopupState'
import { useRef, useState } from 'react'
import { qrError, qrText } from '../../lib/qrText'
import { kabulToday } from '../../lib/contractNotifications'
import QrCodesTable from './QrCodesTable'
import QrAssignmentForm from './QrAssignmentForm'

export default function TechnicianQrStock({ inventory, technicianId, branchId, language }) {
  const q = qrText(language)
  const belongs = assignment => assignment && (branchId ? inventory.technicians.some(tech => tech.id === assignment.technician_id && tech.branch_id === branchId) : assignment.technician_id === technicianId)
  const codes = inventory.codes.filter(code => belongs(code.assignment))
  const history = inventory.assignments.filter(assignment => belongs(assignment) && assignment.returned_on).sort((a, b) => b.returned_on.localeCompare(a.returned_on))
  const numbers = new Map(inventory.codes.map(code => [code.id, code.number]))
  const [assigning, setAssigning] = useState(false)
  const [returning, setReturning] = useState(null)
  const [date, setDate] = useState(kabulToday)
  const [busy, setBusy] = useState(false)
  const [error, setError] = usePopupState()
  const [notice, setNotice] = usePopupState('success')
  const lock = useRef(false)
  async function submit(event) {
    event.preventDefault()
    if (lock.current) return
    lock.current = true; setBusy(true); setError('')
    try { await inventory.returnCode(returning.assignment.id, date); setReturning(null); setNotice(q.returnedSuccess) }
    catch (failure) { setError(qrError(failure, language)) }
    finally { lock.current = false; setBusy(false) }
  }
  return <section className="mt-7 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-bold">{q.title} ({codes.length})</h3>{!branchId && <button type="button" className="secondary-button min-h-11" disabled={inventory.loading || Boolean(inventory.error) || !inventory.available.length} onClick={() => setAssigning(true)}>{q.assign}</button>}</div>
    {(error || inventory.error) && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error || qrError(inventory.error, language)}<button type="button" className="secondary-button ms-3" onClick={inventory.load}>{q.retry}</button></p>}
    {notice && <p role="status" className="text-emerald-800">{notice}</p>}
    <QrCodesTable codes={codes} language={language} loading={inventory.loading} onReturn={busy ? undefined : code => { setReturning(code); setDate(kabulToday()); setError(''); setNotice('') }} />
    {returning && <form onSubmit={submit} className="rounded-xl border bg-slate-50 p-4"><p className="mb-3 font-bold">{q.return} · <bdi>{returning.number}</bdi></p><fieldset disabled={busy} className="flex flex-wrap items-end gap-3"><label className="text-sm font-semibold">{q.date}<input autoFocus required type="date" className="input mt-2 px-3" min={returning.assignment.assigned_on} max={kabulToday()} value={date} onChange={event => setDate(event.target.value)} /></label><button className="primary-button min-h-11">{busy ? q.loading : q.return}</button><button type="button" className="secondary-button min-h-11" onClick={() => setReturning(null)}>{q.cancel}</button></fieldset></form>}
    {history.length > 0 && <div><h4 className="font-bold">{q.history}</h4><ul className="mt-2 divide-y">{history.map(assignment => <li key={assignment.id} className="py-3 text-sm"><bdi className="font-mono font-bold">{numbers.get(assignment.qr_code_id)}</bdi> · {assignment.assigned_on} → {assignment.returned_on} · {q.returned}</li>)}</ul></div>}
    {assigning && <QrAssignmentForm inventory={inventory} language={language} technicianId={technicianId} onClose={() => setAssigning(false)} onSaved={() => setNotice(q.assignedSuccess)} />}
  </section>
}
