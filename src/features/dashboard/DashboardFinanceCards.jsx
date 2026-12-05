import {useEffect,useState} from 'react'
import {Wallet,Landmark,ArrowLeftRight} from 'lucide-react'
import {supabase} from '../../lib/supabase'
import {allRows} from '../../lib/allRows'
import {accountText} from '../../lib/accountText'
export default function DashboardFinanceCards({t}){
 const s=accountText(t.language),[accounts,setAccounts]=useState(null),[error,setError]=useState('');
 useEffect(()=>{allRows(supabase.from('money_account_balances').select('*')).then(r=>{if(r.error)setError(r.error.message);else setAccounts(r.data)}).catch(e=>setError(e.message))},[]);
 return <section className="mt-5"><div className="grid gap-4 lg:grid-cols-3">{[['cash','cashTotal',Wallet],['bank','bankTotal',Landmark],['sarafi','sarafiTotal',ArrowLeftRight]].map(([kind,label,Icon])=>{const totals={};for(const a of accounts||[])if(a.account_type===kind)totals[a.currency]=(totals[a.currency]||0)+Number(a.balance);return <article key={kind} className="rounded-2xl bg-brand-navy p-6 text-white shadow-xl"><Icon className="mb-4 text-orange-300" size={28}/><p className="text-sm font-semibold text-orange-200">{s[label]}</p>{accounts?Object.entries(Object.keys(totals).length?totals:{AFN:0}).map(([currency,total])=><p key={currency} className="mt-3 text-3xl font-bold" dir="ltr">{total.toLocaleString(undefined,{maximumFractionDigits:2})} {currency}</p>):<p className="mt-3 text-3xl">—</p>}</article>})}</div>{error&&<p role="alert" className="mt-3 text-red-700">{error}</p>}<p className="mt-3 text-sm text-brand-slate">{s.help}</p></section>
}
