import { useEffect, useState } from 'react';
import { FileText, FilePlus2, CalendarPlus, FilePenLine } from 'lucide-react';
import { listContracts } from '../../lib/contracts';
import { summarizeContracts } from '../../lib/contractSummary';

export default function ContractSummary({ t, onOpenContracts }) {
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setFailed(false);
    listContracts().then(records => {
      if (!cancelled) setCounts(summarizeContracts(records));
    }).catch(() => { if (!cancelled) setFailed(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [attempt]);
  const cards = [
    { key: 'total', label: t.totalContracts, icon: FileText, color: 'bg-slate-100 text-brand-navy' },
    { key: 'new', label: t.newContracts, icon: FilePlus2, color: 'bg-emerald-50 text-emerald-700' },
    { key: 'extended', label: t.extendedContracts, icon: CalendarPlus, color: 'bg-blue-50 text-blue-700' },
    { key: 'edited', label: t.editedContracts, icon: FilePenLine, color: 'bg-orange-50 text-brand-orange' },
  ];
  return <section className="mt-7" aria-label={t.contractOverview}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold text-brand-navy">{t.contractOverview}</h2><p className="mt-1 text-sm text-brand-slate">{t.contractSummaryText}</p></div>
      <button type="button" className="secondary-button" onClick={onOpenContracts}>{t.viewAllContracts}</button>
    </div>
    {failed && <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-orange-50 p-4 text-sm text-orange-800"><span>{t.contractSummaryError}</span><button type="button" className="font-bold underline" onClick={() => setAttempt(value => value + 1)}>{t.retryContracts}</button></div>}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy={loading}>
      {cards.map(({ key, label, icon: Icon, color }) => <article key={key} className="rounded-xl bg-white p-5 shadow-card">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-brand-slate">{label}</p><p className="mt-2 text-3xl font-bold tracking-tight text-brand-navy">{loading || failed ? '—' : counts?.[key] ?? 0}</p></div><div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${color}`}><Icon size={20} /></div></div>
      </article>)}
    </div>
  </section>;
}
