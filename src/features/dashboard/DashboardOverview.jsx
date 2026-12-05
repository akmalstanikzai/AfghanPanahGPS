import {accountText} from '../../lib/accountText'
import TechnicianFinanceCards from './TechnicianFinanceCards'
import { reportText } from '../../lib/reportText'
import { BarChart3 } from 'lucide-react'
import { salesText } from '../../lib/salesText'
import { stockText } from '../../lib/stockText'
import { useEffect, useState } from 'react'
import { Boxes, ArrowUpRight, Building2, GitBranch, PackageCheck, Store, UsersRound, Wallet, Wrench, ReceiptText } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import ContractSummary from './ContractSummary'
import DashboardFinanceCards from './DashboardFinanceCards'
export default function DashboardOverview({t,onOpenContracts,onNavigate,onOpenTechnician}) {
 const [counts,setCounts]=useState({}),[error,setError]=useState('')
 const cards=[['accounts',accountText(t.language).title,'money_accounts',Wallet],['reporting',reportText(t.language).reporting,'generated_reports',BarChart3],['sales',salesText(t.language).sales,'sales',ReceiptText],['inventory',stockText(t.language).inventory,'inventory_stock',Boxes],['customers',t.totalCustomers,'customers',UsersRound],['companies',t.totalCompanies || t.transportation,'transportation_companies',Building2],['vendors',t.totalVendors,'vendors',Store],['purchases',t.purchases,'vendor_purchases',PackageCheck],['branches',t.branches,'branches',GitBranch],['technicians',t.technicians,'technicians',Wrench],['employees',t.employees,'employees',UsersRound],['expenses',t.expenses,'expenses',ReceiptText],['finance',t.finance,null,Wallet]]
 useEffect(()=>{Promise.all(cards.filter(c=>c[2]).map(async ([key,,table])=>{const result=await supabase.from(table).select('*',{count:'exact',head:true});if(result.error)setError(result.error.message);return[key,result.error?'—':result.count || 0]})).then(items=>setCounts(Object.fromEntries(items)))},[])
 return <section><div className="mb-8"><p className="text-sm font-semibold text-brand-orange">{t.overview}</p><h1 className="mt-1 text-3xl font-bold">{t.dashboard}</h1><p className="mt-2 text-brand-slate">{t.businessOverview}</p></div>{error && <p role="alert" className="mb-4 text-red-700">{error}</p>}<DashboardFinanceCards t={t}/><div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([page,label,,Icon])=><button key={page} onClick={()=>onNavigate(page)} className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-br from-white to-slate-50 p-6 text-start shadow-sm transition duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-lg"><div><p className="text-sm text-brand-slate">{label}</p><p className="mt-2 text-3xl font-bold">{page==='finance'?'→':counts[page] ?? '—'}</p></div><div className="rounded-2xl bg-orange-100/70 p-4 transition group-hover:bg-brand-orange group-hover:text-white text-brand-orange"><Icon size={26}/></div><ArrowUpRight size={14} className="absolute end-3 top-3 text-slate-300"/></button>)}</div><TechnicianFinanceCards t={t} onOpenTechnician={onOpenTechnician}/><ContractSummary t={t} onOpenContracts={onOpenContracts}/></section>
}
