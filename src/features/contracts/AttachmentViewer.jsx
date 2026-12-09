import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { attachmentText } from '../../lib/attachmentText'

export default function AttachmentViewer({ file, language, onClose, hideMetadata = false }) {
  const dialog = useRef(null)
  const [failed, setFailed] = useState(false)
  const t = attachmentText(language)
  const label = hideMetadata ? t[file.category] : file.file_name
  useEffect(() => {
    const element = dialog.current
    const overflow = document.body.style.overflow
    element.showModal()
    document.body.style.overflow = 'hidden'
    return () => { element.close(); document.body.style.overflow = overflow }
  }, [])
  useEffect(() => { setFailed(false) }, [file.url])
  return createPortal(<dialog ref={dialog} aria-label={`${t.open}: ${label}`} dir={language === 'en' ? 'ltr' : 'rtl'} onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }} className="attachment-viewer m-auto w-[calc(100%_-_24px)] max-w-5xl max-h-[94dvh] overflow-auto rounded-xl border bg-white p-0 shadow-xl backdrop:bg-slate-950/70">
    <div className="flex items-center justify-between gap-3 border-b p-3 sm:p-4">
      <div className="min-w-0"><p className="text-sm font-semibold">{t[file.category]}</p>{!hideMetadata && <h2 className="break-words text-sm text-slate-600 [overflow-wrap:anywhere]"><bdi>{file.file_name}</bdi></h2>}</div>
      <button type="button" autoFocus onClick={onClose} aria-label={t.close} className="secondary-button inline-flex min-h-11 shrink-0 items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500"><X size={19} aria-hidden="true"/>{t.close}</button>
    </div>
    <div className="bg-slate-100 p-2 sm:p-4">
      {failed ? <p role="alert" className="p-6 text-center text-sm text-red-700">{t.previewFailed}</p> : file.content_type.startsWith('image/')
        ? <img src={file.url} alt={hideMetadata ? label : `${t[file.category]} — ${file.file_name}`} onError={() => setFailed(true)} className="mx-auto max-h-[75dvh] max-w-full object-contain" />
        : <iframe src={hideMetadata ? `${file.url.split('#')[0]}#toolbar=0` : file.url} title={`${t.open}: ${label}`} onError={() => setFailed(true)} className="h-[75dvh] min-h-80 w-full rounded border-0 bg-white" />}
    </div>
  </dialog>, document.body)
}
