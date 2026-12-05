import { useMemo, useState } from 'react'
import { financeContractLabel, matchesContractSearch } from './financeSearch'
import { financeUi } from '../../lib/financeUi'

export default function ContractPaymentSelector({ rows, selectedIds, onChange, language = 'en', disabled = false }) {
  const [query,setQuery]=useState(''),f=financeUi(language)
  const unpaid=useMemo(()=>rows.filter(row=>Number(row.remaining)>0),[rows])
  const visible=useMemo(()=>unpaid.filter(row=>matchesContractSearch(query,row.contract)),[unpaid,query])
  const selected=new Set(selectedIds)
  const toggle=id=>onChange(selected.has(id)?selectedIds.filter(value=>value!==id):[...selectedIds,id])
  const allVisibleSelected=visible.length>0&&visible.every(row=>selected.has(row.contract.id))
  return <fieldset disabled={disabled} className="rounded-xl border border-slate-200 p-3">
    <legend className="px-2 text-sm font-semibold">{f('Select contracts')}</legend>
    <input type="search" className="input mb-3 px-3" value={query} onChange={event=>setQuery(event.target.value)} placeholder={f('Search by contract or plate number')} aria-label={f('Search by contract or plate number')}/>
    <label className="mb-2 flex items-center gap-2 border-b pb-2 text-sm font-semibold"><input type="checkbox" checked={allVisibleSelected} onChange={()=>onChange(allVisibleSelected?selectedIds.filter(id=>!visible.some(row=>row.contract.id===id)):[...new Set([...selectedIds,...visible.map(row=>row.contract.id)])])}/>{f('Select all matching contracts')}</label>
    <div className="max-h-56 divide-y overflow-y-auto">{visible.map(row=><label className="flex cursor-pointer items-center justify-between gap-3 py-2 text-sm" key={row.contract.id}><span className="flex items-center gap-2"><input type="checkbox" checked={selected.has(row.contract.id)} onChange={()=>toggle(row.contract.id)}/><span>{financeContractLabel(row.contract)}</span></span><span>{Number(row.remaining).toLocaleString()} {f('AFN')}</span></label>)}</div>
    {!visible.length&&<p className="py-3 text-sm text-brand-slate">{f('No outstanding contracts.')}</p>}
  </fieldset>
}
