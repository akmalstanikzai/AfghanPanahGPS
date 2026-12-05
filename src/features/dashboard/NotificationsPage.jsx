import { useEffect } from 'react'
import { formatSolarHijri } from '../../lib/solarHijri'
import { notificationText } from '../../lib/notificationText'

export default function NotificationsPage({ language, notifications, loading, error, onRetry, onExtend, selectedId }) {
  const t = notificationText(language)
  useEffect(() => {
    if (selectedId && !loading) document.getElementById(`notification-${selectedId}`)?.scrollIntoView({ block: 'center' })
  }, [selectedId, loading])
  const detail = (label, value) => <div><dt className="text-xs font-semibold text-brand-slate">{label}</dt><dd className="mt-1 break-words font-medium text-brand-navy">{value || '—'}</dd></div>
  return <section dir={language === 'en' ? 'ltr' : 'rtl'}>
    <h1 className="text-2xl font-bold text-brand-navy">{t.title}</h1>
    <p className="mt-1 text-sm text-brand-slate">{notifications.length} {t.count}</p>
    {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{error} <button type="button" className="ms-3 font-bold underline" onClick={onRetry}>{t.retry}</button></div>}
    {loading && <p role="status" className="mt-6 text-brand-slate">{t.loading}</p>}
    {!loading && !error && !notifications.length && <p className="mt-6 rounded-xl bg-white p-6 text-brand-slate shadow-sm">{t.empty}</p>}
    <div className="mt-6 space-y-4">{notifications.map(record => {
      const data = record.contract_data || {}
      return <article key={record.id} id={`notification-${record.id}`} className={`rounded-xl border bg-white p-5 shadow-sm ${selectedId === record.id ? 'border-brand-orange' : 'border-slate-200'}`}>
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold text-brand-navy">{t.expired} · {record.contract_number}</h2><p className="mt-1 text-sm text-brand-slate">{t.expiry}: {formatSolarHijri(record.expires_on)}</p></div><button type="button" className="primary-button" onClick={() => onExtend(record.id)}>{t.extend}</button></div>
        <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          {detail(t.contract, record.contract_number)}{detail(t.owner, data.owner_name)}{detail(t.ownerPhone, data.owner_phone)}
          {detail(t.driver, data.driver_name)}{detail(t.driverPhone, data.driver_phone)}{detail(t.company, data.company_name)}{detail(t.companyPhone, data.company_phone)}
        </dl>
      </article>
    })}</div>
  </section>
}
