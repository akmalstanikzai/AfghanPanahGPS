import { useState } from 'react'
import { qrError, qrText } from '../../lib/qrText'
import QrCodesTable from './QrCodesTable'

export default function QrInventoryPanel({ inventory, language }) {
  const q = qrText(language)
  const [search, setSearch] = useState('')
  const visible = inventory.available.filter(code => code.number.includes(search.trim()))
  return <section className="space-y-4">
    <h2 className="text-xl font-bold">{q.available} ({inventory.available.length})</h2>
    <p className="text-sm text-brand-slate">{q.inventoryHelp}</p>
    {inventory.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{qrError(inventory.error, language)}</p>}
    <div className="flex flex-wrap gap-3"><input type="search" aria-label={q.number} placeholder={q.number} className="input max-w-xs px-3" value={search} onChange={event => setSearch(event.target.value)} /><button type="button" className="secondary-button" disabled={inventory.loading} onClick={inventory.load}>{q.refresh}</button></div>
    <QrCodesTable codes={visible} language={language} loading={inventory.loading} />
  </section>
}
