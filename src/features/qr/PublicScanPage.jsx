import { useEffect, useState } from 'react'
import Brand from '../../components/Brand'
import { QR_NUMBER_PATTERN } from '../../lib/qrCodes'
import { lookupQrContract } from '../../lib/publicQrClient'
import { publicQrText } from '../../lib/publicQrText'

export default function PublicScanPage() {
  const number = window.location.pathname.match(/^\/scan\/([1-9]\d{7})\/?$/)?.[1]
  const valid = QR_NUMBER_PATTERN.test(number || '')
  const [language, setLanguage] = useState('en')
  const [result, setResult] = useState({ loading: valid, data: null, error: false })
  const [revision, setRevision] = useState(0)
  const q = publicQrText(language)
  useEffect(() => {
    if (!valid) return
    const abort = new AbortController()
    let current = true
    let request = 0
    async function load() {
      const call = ++request
      setResult(previous => ({ ...previous, loading: true, error: false }))
      try {
        const data = await lookupQrContract(number, abort.signal)
        if (current && call === request) setResult({ loading: false, data, error: false })
      } catch {
        if (current && call === request) setResult({ loading: false, data: null, error: true })
      }
    }
    load()
    const focus = () => load()
    const interval = window.setInterval(load, 60_000)
    window.addEventListener('focus', focus)
    return () => { current = false; abort.abort(); clearInterval(interval); window.removeEventListener('focus', focus) }
  }, [number, valid, revision])
  const d = result.data
  const statusColor = d?.status === 'active' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : d?.status === 'pending' ? 'bg-amber-50 text-amber-900 border-amber-200' : 'bg-red-50 text-red-800 border-red-200'
  return <main className="min-h-screen bg-brand-surface px-4 py-8 sm:px-6 sm:py-12" dir={language === 'en' ? 'ltr' : 'rtl'} lang={language}>
    <div className="mx-auto max-w-4xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-5"><div className="w-64 max-w-full"><Brand /></div><label className="text-sm"><span className="sr-only">Language</span><select className="secondary-button min-h-11" value={language} onChange={event => setLanguage(event.target.value)}><option value="en">English</option><option value="fa">دری</option><option value="ps">پښتو</option></select></label></header>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><h1 className="text-2xl font-bold">{q.title}</h1>{valid && <p className="text-sm text-brand-slate">{q.number}: <bdi className="font-mono font-bold tracking-widest text-brand-navy">{number}</bdi></p>}</div>
      {!valid ? <Message title={q.invalid} text={q.invalidHelp} /> : result.loading && !d ? <p role="status" className="rounded-2xl border bg-white p-8 text-center">{q.loading}</p> : result.error ? <div role="alert" className="rounded-2xl border bg-white p-8 text-center"><p>{q.error}</p><button className="primary-button mt-5 min-h-11" type="button" onClick={() => setRevision(value => value + 1)}>{q.retry}</button></div> : !d ? <Message title={q.empty} text={q.emptyHelp} /> : <>
        <section className={`mb-6 rounded-2xl border p-6 sm:p-8 ${statusColor}`} aria-label={q.status}>
          <div className="flex flex-wrap items-start justify-between gap-6"><div><p className="text-sm font-semibold">{q.contract} · <bdi>{d.contract_number}</bdi></p><h2 className="mt-2 text-3xl font-bold">{q[d.status] || q.inactive}</h2></div><div className="text-start"><p className="text-sm font-semibold">{q.remaining}</p><p className="mt-1 text-4xl font-bold tabular-nums">{d.remaining_days}</p>{d.status === 'active' && d.remaining_days === 0 && <p className="mt-2 text-sm">{q.expiresToday}</p>}</div></div>
          <dl className="mt-6 grid gap-4 border-t border-current/20 pt-5 sm:grid-cols-3">{[[q.starts,d.starts_on],[q.expires,d.expires_on],[q.asOf,d.as_of]].map(([label,value]) => <div key={label}><dt className="text-xs font-semibold">{label}</dt><dd className="mt-1 text-sm"><bdi>{value}</bdi></dd></div>)}</dl>
        </section>
        <div className="grid gap-5 md:grid-cols-2">
          <Details title={q.owner} values={d.owner} fields={['name','phone','nid','address']} q={q}/>
          <Details title={q.driver} values={d.driver} fields={['name','phone','route','terminal']} q={q}/>
          <Details title={q.company} values={d.company} fields={['name','owner','phone','address']} q={{...q,owner:q.companyOwner}}/>
          <Details title={q.vehicle} values={d.vehicle} fields={['plate_number','plate_issue','type','model','color','capacity','chassis_number']} q={q}/>
        </div>
      </>}
    </div>
  </main>
}
function Message({ title, text }) { return <section className="rounded-2xl border bg-white p-8 text-center"><h2 className="text-xl font-bold">{title}</h2><p className="mt-3 text-sm text-brand-slate">{text}</p></section> }
function Details({ title, values, fields, q }) {
  return <section className="rounded-2xl border bg-white p-5 sm:p-6"><h2 className="border-b pb-3 text-lg font-bold">{title}</h2><dl className="mt-4 space-y-4">{fields.map(key => <div key={key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3"><dt className="text-sm text-brand-slate">{q[key]}</dt><dd className="break-words text-sm font-semibold"><bdi>{values?.[key] || '—'}</bdi></dd></div>)}</dl></section>
}
