import { financeContractLabel, matchesContractSearch } from './financeSearch'
import { financeUi } from '../../lib/financeUi'
export default function AssignedBalanceList({ groups, onPayment, language = 'en', query = '', onQueryChange }) {
  const f = financeUi(language)
  const money = value => Number(value || 0).toLocaleString() + ' ' + f('AFN')
  const rows = groups.flatMap(group => group.contracts.map(row => ({ ...row, group })))
    .filter(row => matchesContractSearch(query, row.contract, row.group.ownerName))
    .sort((a,b) => String(b.contract.created_at || '').localeCompare(String(a.contract.created_at || '')) || String(b.contract.contract_number).localeCompare(String(a.contract.contract_number), undefined, { numeric: true }))
  return <div>
    <div className="p-4"><input type="search" className="input w-full px-3" placeholder={f('Search contract, plate number or employee name')} aria-label={f('Search contract, plate number or employee name')} value={query} onChange={e => onQueryChange(e.target.value)}/></div>
    {!rows.length && <p className="p-8 text-center text-brand-slate">{f('No contracts found.')}</p>}
    {rows.map(row => <div key={row.contract.id} className="flex flex-wrap items-center justify-between gap-4 border-t p-5">
      <div><p className="font-bold text-brand-navy">{financeContractLabel(row.contract)} <span className="font-normal">· {row.group.ownerName || '—'}</span></p><p className="mt-1 text-sm text-brand-slate">{row.ownerType==='branch'?f('After branch commission'):f('Net amount')}: {money(row.total)}{row.ownerType==='branch'&&<> · {f('Branch commission')}: {money(row.commission)}</>} · {f('Received')}: {money(row.received)}</p></div>
      <div className="flex items-center gap-4"><span className="font-semibold text-brand-navy">{f('Remaining')}: {money(row.remaining)}</span>{row.remaining > 0 ? <button className="primary-button" onClick={() => onPayment(row.group,row.contract.id)}>{f('Record payment')}</button> : <span className="rounded-lg bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">{f('Paid')}</span>}</div>
    </div>)}
  </div>
}
