import usePopupState from '../../lib/usePopupState'
import { useRef, useState } from 'react'
import { qrText, qrError } from '../../lib/qrText'
import { kabulToday } from '../../lib/contractNotifications'

export default function QrAssignmentForm({ inventory, language, technicianId = '', onClose, onSaved }) {
  const q = qrText(language)
  const [technician, setTechnician] = useState(technicianId)
  const [selected, setSelected] = useState([])
  const [date, setDate] = useState(kabulToday)
  const [busy, setBusy] = useState(false)
  const [error, setError] = usePopupState()
  const lock = useRef(false)
  const dialog = useRef(null)
  async function submit(event) {
    event.preventDefault()
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      await inventory.assign(technician, selected, date)
      onSaved?.()
      onClose()
    } catch (failure) { setError(qrError(failure, language)); setSelected([]); await inventory.load() }
    finally { lock.current = false; setBusy(false) }
  }
  const available = new Set(inventory.available.map(code => code.id))
  const stale = selected.some(id => !available.has(id))
  return <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 p-4" role="dialog" aria-modal="true" aria-labelledby="qr-assignment-title">
    <form ref={dialog} onKeyDown={event => {
      if (event.key === 'Escape' && !busy) { event.preventDefault(); onClose() }
      if (event.key !== 'Tab') return
      const controls = [...dialog.current.querySelectorAll('button, input, select')].filter(node => !node.disabled && !node.closest('fieldset:disabled'))
      const first = controls[0], last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }} onSubmit={submit} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6" dir={language === 'en' ? 'ltr' : 'rtl'}>
      <h2 id="qr-assignment-title" className="text-2xl font-bold">{q.assign}</h2>
      {(error || inventory.error) && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{error || qrError(inventory.error, language)} <button type="button" className="secondary-button" disabled={busy || inventory.loading} onClick={inventory.load}>{q.retry}</button></p>}
      <fieldset disabled={busy || inventory.loading || Boolean(inventory.error)} className="mt-5 space-y-5">
        <label className="block text-sm font-semibold">{q.technician}<select autoFocus required className="input mt-2 px-3" value={technician} onChange={event => setTechnician(event.target.value)}><option value="">{q.select}</option>{inventory.technicians.filter(person => person.status === 'active').map(person => <option key={person.id} value={person.id}>{person.full_name} · {person.technician_code}</option>)}</select></label>
        <label className="block text-sm font-semibold">{q.date}<input type="date" required className="input mt-2 px-3" max={kabulToday()} value={date} onChange={event => setDate(event.target.value)} /></label>
        <fieldset><legend className="text-sm font-semibold">{q.choose} ({selected.length} {q.selected})</legend><div className="mt-2 max-h-60 divide-y overflow-auto rounded-lg border">{inventory.available.map(code => <label key={code.id} className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-3"><input type="checkbox" checked={selected.includes(code.id)} onChange={event => setSelected(previous => event.target.checked ? [...previous, code.id] : previous.filter(id => id !== code.id))} /><bdi className="font-mono">{code.number}</bdi></label>)}{!inventory.available.length && <p className="p-4 text-sm text-brand-slate">{q.empty}</p>}</div></fieldset>
        {stale && <p role="alert" className="text-red-700">{q.unavailable}</p>}
        <button type="submit" disabled={!technician || !selected.length || stale} className="primary-button min-h-11 disabled:opacity-50">{busy ? q.loading : q.assign}</button>
      </fieldset>
      <button type="button" className="secondary-button mt-4 min-h-11" disabled={busy} onClick={onClose}>{q.cancel}</button>
    </form>
  </div>
}
