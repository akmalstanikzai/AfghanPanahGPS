import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert, X } from 'lucide-react'
import { notificationText, subscribeNotifications } from '../lib/notifications'

function Toast({ item, dismiss }) {
  const [paused, setPaused] = useState(false)
  const success = item.type === 'success'
  const language = document.documentElement.lang || 'en'
  const text = notificationText[language] || notificationText.en
  useEffect(() => {
    if (!success || paused) return
    const timer = window.setTimeout(() => dismiss(item.id), 5000)
    return () => window.clearTimeout(timer)
  }, [item.id, success, paused, dismiss])
  const Icon = success ? CheckCircle2 : CircleAlert
  return <div className={`toast-card ${success ? 'toast-success' : 'toast-error'}`} dir={language === 'en' ? 'ltr' : 'rtl'} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false) }}>
    <Icon size={22} aria-hidden="true" className="mt-0.5 shrink-0" />
    <div className="min-w-0 flex-1" role={success ? 'status' : 'alert'} aria-atomic="true"><p className="font-bold">{success ? text.success : text.error}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{item.message}</p></div>
    <button type="button" className="toast-dismiss" aria-label={text.dismiss} onClick={() => dismiss(item.id)}><X size={18} aria-hidden="true" /></button>
  </div>
}

export default function ToastHost() {
  const [items, setItems] = useState([])
  const dismiss = useCallback(id => setItems(current => current.filter(item => item.id !== id)), [])
  useEffect(() => subscribeNotifications(item => setItems(current => {
    // A form and its parent may report the same failure together.
    const unique = current.filter(old => old.message !== item.message || old.type !== item.type)
    return [...unique, item]
  })), [])
  return <div className="toast-stack">{items.map(item => <Toast key={item.id} item={item} dismiss={dismiss} />)}</div>
}
