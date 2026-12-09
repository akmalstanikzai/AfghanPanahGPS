import usePopupState from './lib/usePopupState'
import QrCodesPage from './features/qr/QrCodesPage'
import AccountSecurity from './features/auth/AccountSecurity'
import AccountsPage from './features/accounts/AccountsPage'
import ReportingPage from './features/reporting/ReportingPage'
import SalesPage from './features/sales/SalesPage'
import InventoryPage from './features/inventory/InventoryPage'
import PurchasePage from './features/purchases/PurchasePage'
import { useEffect, useState } from 'react'
import { supabase, recoveryState } from './lib/supabase'
import LoginPage from './features/auth/LoginPage'
import Dashboard from './features/dashboard/Dashboard'
import CustomerPage from './features/customers/CustomerPage'
import CompanyPage from './features/companies/CompanyPage'
import VendorPage from './features/vendors/VendorPage'
import ContractPage from './features/contracts/ContractManager'
import BranchPage from './features/branches/BranchPage'
import TechnicianPage from './features/technicians/TechnicianPage'
import EmployeePage from './features/employees/EmployeePage'
import ExpensePage from './features/expenses/ExpensePage'
import FinancePage from './features/finance/FinancePage'
import { translate } from './lib/i18n'

export default function App() {
  const [recovery,setRecovery]=useState(recoveryState.active)
  const [recoveryError,setRecoveryError]=useState(recoveryState.error)
  const [authReady,setAuthReady]=useState(false)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = usePopupState()
  const [language, setLanguage] = useState(() => localStorage.getItem('routecore-language') || 'en')
  const t = translate(language)

  useEffect(() => { localStorage.setItem('routecore-language', language); document.documentElement.lang = language }, [language])

  useEffect(() => {
    if (!supabase) {setAuthReady(true);return}
    supabase.auth.getSession().then(({ data }) => {setUser(data.session?.user ?? null);setRecovery(recoveryState.active);setRecoveryError(recoveryState.error);setAuthReady(true)}).catch(()=>setAuthReady(true))
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {if(event==='PASSWORD_RECOVERY'){setRecovery(true);setRecoveryError('');}setUser(session?.user ?? null)})
    return () => listener.subscription.unsubscribe()
  }, [])

  const login = async ({ email, password }) => {
    if (!supabase) return
    setLoading(true); setError('')
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError) setError(signInError.message)
    setLoading(false)
  }

  const logout = async () => { if (supabase) await supabase.auth.signOut(); setUser(null) }
  if(recovery)return <main className="min-h-screen bg-brand-surface px-5 py-16">{authReady&&<AccountSecurity mode="recovery" user={recoveryError?null:user} language={language} onClose={async()=>{await supabase?.auth.signOut();window.history.replaceState({},'',window.location.pathname);recoveryState.active=false;recoveryState.error='';setRecovery(false)}}/>}</main>
  if(!authReady)return <main className="grid min-h-screen place-items-center bg-brand-surface" role="status">…</main>
  return user ? <Dashboard user={user} onLogout={logout} language={language} setLanguage={setLanguage} t={t}>{(page,technicianProfileId,renewalContractId) => page === 'qr-codes' ? <QrCodesPage language={language} /> : page === 'security' ? <AccountSecurity user={user} language={language}/> : page === 'accounts' ? <AccountsPage t={t}/> : page === 'customers' ? <CustomerPage t={t} /> : page === 'companies' ? <CompanyPage t={t} /> : page === 'reporting' ? <ReportingPage t={t} /> : page === 'sales' ? <SalesPage t={t} /> : page === 'inventory' ? <InventoryPage t={t} /> : page === 'purchases' ? <PurchasePage t={t} /> : page === 'vendors' ? <VendorPage t={t} /> : page === 'contracts' ? <ContractPage language={language} initialRenewalContractId={renewalContractId} /> : page === 'branches' ? <BranchPage t={t} /> : page === 'technicians' ? <TechnicianPage t={t} initialProfileId={technicianProfileId} /> : page === 'employees' ? <EmployeePage t={t} /> : page === 'expenses' ? <ExpensePage t={t} /> : <FinancePage t={t} />}</Dashboard> : <LoginPage onLogin={login} error={error} loading={loading} configured={Boolean(supabase)} language={language} setLanguage={setLanguage} />
}

