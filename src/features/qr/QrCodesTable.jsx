import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { qrPng } from '../../lib/qrImage'
import { qrText } from '../../lib/qrText'

export default function QrCodesTable({ codes, language, loading = false, onReturn }) {
  const q = qrText(language)
  return <div className="overflow-x-auto rounded-xl border bg-white"><table className="qr-print-host w-full text-start text-sm">
    <thead><tr className="border-b bg-slate-50">{[q.title, q.number, q.status, q.technician, q.date, q.actions].map(label => <th key={label} className="p-4 text-start">{label}</th>)}</tr></thead>
    <tbody>{codes.map(code => <QrRow key={code.id} code={code} q={q} onReturn={onReturn} />)}</tbody>
  </table>{!codes.length && <p className="p-10 text-center text-brand-slate" role="status">{loading ? q.loading : q.empty}</p>}</div>
}

function QrRow({ code, q, onReturn }) {
  const [image, setImage] = useState('')
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let cancelled = false
    setImage('')
    setFailed(false)
    qrPng(code.url, code.number).then(result => { if (!cancelled) setImage(result) }).catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [code.url, code.number, revision])
  return <tr className="qr-card border-b last:border-0">
    <td className="p-3">{image ? <img src={image} width="106" height="120" alt={`${q.title} ${code.number}`} className="h-auto w-28 max-w-none" /> : <div className="grid h-[120px] w-28 place-items-center text-xs" role="status">{failed ? <button type="button" className="secondary-button" onClick={() => setRevision(value => value + 1)}>{q.retry}</button> : q.loading}</div>}</td>
    <td className="p-4"><bdi className="font-mono text-lg font-bold tracking-wider">{code.number}</bdi><a href={code.url} target="_blank" rel="noreferrer" className="mt-2 block text-xs text-brand-slate underline underline-offset-4">{q.link}</a>{code.contract && <p className="mt-2 text-xs text-brand-slate">{q.linkedContract}: <bdi>{code.contract.contract_number}</bdi></p>}</td>
    <td className="p-4"><span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${code.assignment ? 'bg-orange-50 text-orange-800' : 'bg-emerald-50 text-emerald-800'}`}>{code.assignment ? q.assigned : q.unassigned}</span></td>
    <td className="p-4">{code.assignment?.technician?.full_name || '—'}</td>
    <td className="whitespace-nowrap p-4"><bdi>{code.assignment?.assigned_on || code.created_at?.slice(0, 10)}</bdi></td>
    <td className="qr-actions p-4"><div className="flex flex-wrap gap-2">{image && <a href={image} download={`qr-${code.number}.png`} className="secondary-button inline-flex min-h-11 items-center gap-2 whitespace-nowrap" aria-label={`${q.download} ${code.number}`}><Download size={16} aria-hidden="true" />{q.download}</a>}{onReturn && code.assignment && <button type="button" disabled={Boolean(code.contract)} title={code.contract ? q.inUse : undefined} className="secondary-button min-h-11" onClick={() => onReturn(code)}>{q.return}</button>}</div></td>
  </tr>
}
