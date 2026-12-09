import { useEffect, useId, useRef } from 'react'
import { Trash2 } from 'lucide-react'

const copy = {
  en: { title: 'Are you sure?', cancel: 'Cancel', confirm: 'Yes, delete', busy: 'Deleting…' },
  fa: { title: 'آیا مطمئن هستید؟', cancel: 'لغو', confirm: 'بله، حذف شود', busy: 'در حال حذف…' },
  ps: { title: 'ایا ډاډه یاست؟', cancel: 'لغوه', confirm: 'هو، ړنګ یې کړئ', busy: 'د ړنګولو په حال کې…' },
}

export default function ConfirmDeleteDialog({ language = 'en', description, children, busy = false, disabled = false, confirmLabel, onConfirm, onCancel }) {
  const dialog = useRef(null)
  const cancel = useRef(null)
  const titleId = useId()
  const descriptionId = useId()
  const text = copy[language] || copy.en
  useEffect(() => {
    const previousFocus = document.activeElement
    const node = dialog.current
    node.showModal()
    cancel.current?.focus()
    return () => { node.close(); if (previousFocus?.isConnected) previousFocus.focus() }
  }, [])
  return <dialog ref={dialog} className="delete-confirm-dialog" aria-labelledby={titleId} aria-describedby={descriptionId} dir={language === 'en' ? 'ltr' : 'rtl'} onCancel={event => { event.preventDefault(); if (!busy) onCancel() }}>
    <form onSubmit={event => { event.preventDefault(); if (!busy && !disabled) onConfirm(event) }}>
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-red-50 text-red-600"><Trash2 size={23} aria-hidden="true" /></div>
      <h2 id={titleId} className="text-xl font-bold text-brand-navy">{text.title}</h2>
      <p id={descriptionId} className="mt-3 text-sm leading-6 text-brand-slate">{description}</p>
      {children}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button ref={cancel} type="button" disabled={busy} className="secondary-button min-h-11 disabled:opacity-50" onClick={onCancel}>{text.cancel}</button>
        <button type="submit" disabled={busy || disabled} className="min-h-11 rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50">{busy ? text.busy : confirmLabel || text.confirm}</button>
      </div>
    </form>
  </dialog>
}
