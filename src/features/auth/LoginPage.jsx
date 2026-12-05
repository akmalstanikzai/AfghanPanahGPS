import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import Brand from '../../components/Brand'
import { languages } from '../../lib/i18n'

export default function LoginPage({ onLogin, error, loading, configured, language, setLanguage }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)

  const submit = (event) => {
    event.preventDefault()
    onLogin({ email, password })
  }

  return (
    <main className="min-h-screen bg-brand-surface p-5 lg:grid lg:grid-cols-2 lg:p-0">
      <section className="relative hidden overflow-hidden bg-brand-navy px-16 py-14 lg:flex lg:flex-col">
        <Brand light />
        <div className="relative z-10 my-auto max-w-lg">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-orange-300"><ShieldCheck size={15} /> Reliable fleet operations</span>
          <h1 className="text-5xl font-bold leading-tight tracking-tight text-white">Every route, <span className="text-brand-orange">under control.</span></h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">Your focused workspace for managing customer relationships and building reliable GPS operations.</p>
        </div>
        <p className="relative z-10 text-sm text-slate-400">© {new Date().getFullYear()} Afghan Panah. Built by Rayan Tech Solutions.</p>
        <div className="absolute -bottom-40 -right-32 h-[480px] w-[480px] rounded-full border-[60px] border-orange-500/10" />
        <div className="absolute right-20 top-40 h-3 w-3 rounded-full bg-brand-orange" />
        <div className="absolute right-48 top-56 h-2 w-2 rounded-full bg-orange-400/60" />
      </section>

      <section className="relative mx-auto flex w-full max-w-md flex-col justify-center py-10 lg:py-0">
        <select aria-label="Select language" value={language} onChange={(e) => setLanguage(e.target.value)} className="absolute right-0 top-4 rounded-lg border-0 bg-slate-100 px-3 py-2 text-xs font-semibold text-brand-navy outline-none">{languages.map((item) => <option value={item.code} key={item.code}>{item.label}</option>)}</select>
        <div className="mb-12 lg:hidden"><Brand /></div>
        <div className="rounded-2xl bg-white p-7 shadow-card sm:p-9">
          <div className="mb-8"><p className="text-sm font-semibold text-brand-orange">WELCOME BACK</p><h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-navy">Sign in to your account</h2><p className="mt-2 text-sm text-brand-slate">Enter your details to access Afghan Panah GPS.</p></div>
          {!configured && <div className="mb-5 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800">Add your Supabase credentials to <code>.env</code> to enable sign-in.</div>}
          {error && <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <form onSubmit={submit} className="space-y-5">
            <label className="block text-sm font-semibold text-brand-navy">Email address<div className="relative mt-2"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-slate" size={18} /><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="input pl-11" /></div></label>
            <label className="block text-sm font-semibold text-brand-navy">Password<div className="relative mt-2"><LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-slate" size={18} /><input required type={visible ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="input pl-11 pr-11" /><button type="button" onClick={() => setVisible(!visible)} className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-slate">{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
            <button disabled={loading || !configured} className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-orange px-4 py-3.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">{loading ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} /></button>
          </form>
        </div>
        <p className="mt-8 text-center text-xs text-brand-slate lg:hidden">© {new Date().getFullYear()} Afghan Panah. Built by Rayan Tech Solutions.</p>
      </section>
    </main>
  )
}
