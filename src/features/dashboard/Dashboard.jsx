import { securityText } from '../auth/AccountSecurity'
import {accountText} from '../../lib/accountText'
import DeleteRecords from '../../components/DeleteRecords'
import { reportText } from '../../lib/reportText'
import { BarChart3, QrCode } from 'lucide-react'
import { salesText } from '../../lib/salesText'
import { stockText } from '../../lib/stockText'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Boxes, PackageCheck, Bell, Building2, ChevronDown, ContactRound, FileText, GitBranch, Globe2, Landmark, LogOut, Menu, ReceiptText, Store, Users, Wrench, X } from 'lucide-react'
import Brand from '../../components/Brand'
import { languages } from '../../lib/i18n'
import { listContracts } from '../../lib/contracts'
import { expiredContractNotifications, kabulToday } from '../../lib/contractNotifications'
import { notificationText } from '../../lib/notificationText'
import DashboardOverview from './DashboardOverview'
import NotificationsPage from './NotificationsPage'

export default function Dashboard({ user, onLogout, language, setLanguage, t, children }) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState('dashboard')
  const [technicianProfileId,setTechnicianProfileId]=useState(null)
  const [revision,setRevision]=useState(0)
  const [contracts,setContracts]=useState([])
  const [today,setToday]=useState(kabulToday)
  const [notificationsLoading,setNotificationsLoading]=useState(true)
  const [notificationsError,setNotificationsError]=useState('')
  const [bellOpen,setBellOpen]=useState(false)
  const [selectedNotificationId,setSelectedNotificationId]=useState(null)
  const [renewalContractId,setRenewalContractId]=useState(null)
  const nt=notificationText(language)
  const notifications=useMemo(()=>expiredContractNotifications(contracts,today),[contracts,today])
  const refreshNotifications=useCallback(async(showLoading=false)=>{
    if(showLoading)setNotificationsLoading(true)
    try{setContracts(await listContracts());setToday(kabulToday());setNotificationsError('')}
    catch(error){setNotificationsError(error.message)}
    finally{setNotificationsLoading(false)}
  },[])
  useEffect(()=>{
    refreshNotifications(true)
    const onFocus=()=>refreshNotifications()
    window.addEventListener('focus',onFocus)
    const interval=window.setInterval(()=>refreshNotifications(),60_000)
    return()=>{window.removeEventListener('focus',onFocus);window.clearInterval(interval)}
  },[refreshNotifications])
  const navigate=id=>{setPage(id);setTechnicianProfileId(null);setRenewalContractId(null);setBellOpen(false);setOpen(false);if(id==='notifications')refreshNotifications()}
  const openNotification=id=>{setSelectedNotificationId(id);navigate('notifications')}
  const extendContract=id=>{setRenewalContractId(id);setPage('contracts');setBellOpen(false)}
  const content = typeof children === 'function' ? children(page,technicianProfileId,renewalContractId) : children
  const nav = [{id:'qr-codes',label:securityText(language,'QR codes','کدهای QR','QR کوډونه'),icon:QrCode},{id:'security',label:securityText(language,'Account settings','تنظیمات حساب','د حساب تنظیمات'),icon:ContactRound},{id:'notifications',label:nt.title,icon:Bell},{id:'accounts',label:accountText(language).title,icon:Landmark},{ id: 'reporting', label: reportText(language).reporting, icon: BarChart3 }, { id: 'sales', label: salesText(language).sales, icon: ReceiptText }, { id: 'inventory', label: stockText(language).inventory, icon: Boxes }, { id: 'purchases', label: t.purchases, icon: PackageCheck }, { id: 'customers', label: t.customers, icon: Users }, { id: 'companies', label: t.transportation, icon: Building2 }, { id: 'vendors', label: t.vendors, icon: Store }, { id: 'contracts', label: t.contracts || 'Contracts', icon: FileText }, { id: 'branches', label: t.branches || 'Branches', icon: GitBranch }, { id: 'technicians', label: t.technicians || 'Technicians', icon: Wrench }, { id: 'employees', label: t.employees || 'Employees', icon: ContactRound }, { id: 'expenses', label: t.expenses || 'Expenses', icon: ReceiptText }, { id: 'finance', label: t.finance || 'Finance', icon: Landmark }]
  return <div className="min-h-screen bg-brand-surface" dir={languages.find((item) => item.code === language)?.dir}>
    <aside className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col bg-brand-navy p-5 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}><button aria-label={t.dashboard} onClick={() => navigate('dashboard')} className="rounded-xl px-2 py-1 text-left transition hover:bg-white/5"><Brand light /></button><nav className="mt-8 overflow-y-auto">{nav.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => navigate(id)} className={`sidebar-link w-full ${page === id ? 'active' : ''}`}><Icon size={19} /> {label}{id==='notifications'&&notifications.length>0&&<span className="ms-auto rounded-full bg-brand-orange px-2 py-0.5 text-xs text-white">{notifications.length}</span>}</button>)}</nav><div className="mt-auto border-t border-white/10 pt-4"><button onClick={onLogout} className="sidebar-link w-full text-slate-300 hover:text-white"><LogOut size={19} /> {t.signOut}</button></div></aside>
    {open && <button aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-20 bg-slate-950/40 lg:hidden" />}
    <div className="lg:pl-72"><header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8"><div className="flex items-center gap-3"><button onClick={() => setOpen(!open)} className="rounded-lg p-2 text-brand-navy lg:hidden">{open ? <X /> : <Menu />}</button><p className="hidden text-sm text-brand-slate lg:block">{t.appSubtitle}</p></div><div className="flex items-center gap-2 sm:gap-4"><div className="relative"><Globe2 className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-brand-slate" size={16} /><select value={language} onChange={(e) => setLanguage(e.target.value)} className="appearance-none rounded-lg border-0 bg-slate-100 py-2 pl-8 pr-2 text-xs font-semibold text-brand-navy">{languages.map((item) => <option value={item.code} key={item.code}>{item.label}</option>)}</select></div><div className="relative"><button type="button" aria-label={nt.title} aria-expanded={bellOpen} onClick={()=>{setBellOpen(value=>!value);refreshNotifications()}} className="relative rounded-lg p-2 text-brand-slate hover:bg-slate-100"><Bell size={20}/>{notifications.length>0&&<span className="absolute right-0 top-0 min-w-4 rounded-full bg-brand-orange px-1 text-center text-[10px] font-bold text-white">{notifications.length}</span>}</button>{bellOpen&&<div className="absolute end-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white p-2 shadow-xl"><div className="px-3 py-2 font-bold text-brand-navy">{nt.title}</div>{notificationsError&&<p role="alert" className="px-3 py-2 text-sm text-red-700">{notificationsError}</p>}<div className="max-h-72 overflow-y-auto">{notifications.map(record=><button key={record.id} type="button" onClick={()=>openNotification(record.id)} className="block w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-orange-50"><span className="font-semibold">{nt.expired}: {record.contract_number}</span><span className="block text-brand-slate">{record.contract_data?.owner_name || '—'}</span></button>)}{!notificationsLoading&&!notifications.length&&!notificationsError&&<p className="px-3 py-3 text-sm text-brand-slate">{nt.empty}</p>}{notificationsLoading&&<p className="px-3 py-3 text-sm text-brand-slate">{nt.loading}</p>}</div><button type="button" onClick={()=>openNotification(null)} className="mt-1 w-full border-t border-slate-100 px-3 py-2 text-start text-sm font-semibold text-brand-orange">{nt.viewAll}</button></div>}</div><div className="flex items-center gap-2 border-l border-slate-200 pl-3 sm:pl-4"><div className="grid h-9 w-9 place-items-center rounded-full bg-orange-100 text-sm font-bold text-brand-orange">{(user?.email || 'A')[0].toUpperCase()}</div><div className="hidden sm:block"><p className="max-w-40 truncate text-sm font-semibold text-brand-navy">{user?.email || 'Administrator'}</p><p className="text-xs text-brand-slate">{t.administrator}</p></div><ChevronDown size={16} className="hidden text-brand-slate sm:block" /></div></div></header>
    <main className="p-5 sm:p-8">{page === 'dashboard' ? <DashboardOverview onOpenTechnician={id=>{setTechnicianProfileId(id);setPage('technicians')}} onNavigate={navigate} t={t} onOpenContracts={() => navigate('contracts')} /> : page==='notifications'?<NotificationsPage language={language} notifications={notifications} loading={notificationsLoading} error={notificationsError} onRetry={()=>refreshNotifications(true)} onExtend={extendContract} selectedId={selectedNotificationId}/>:<>{!['customers','employees','finance','accounts','security','qr-codes'].includes(page)&&<DeleteRecords showButton={!['companies','technicians'].includes(page)} key={page} page={page} language={language} t={t} onDeleted={()=>{setRevision(v=>v+1);refreshNotifications()}}/>}<div key={page+revision}>{content}</div></>}</main></div></div>
}
