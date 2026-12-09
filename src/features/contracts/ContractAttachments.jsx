import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog'
import usePopupState from '../../lib/usePopupState'
import { useEffect, useRef, useState } from 'react'
import { FileText, Paperclip, Eye, Trash2, UploadCloud } from 'lucide-react'
import AttachmentViewer from './AttachmentViewer'
import { attachmentCategories, attachmentAccept, attachmentMaxBytes, attachmentRequest, uploadContractAttachment } from '../../lib/contractAttachments'
import { attachmentText } from '../../lib/attachmentText'

function PendingPreview({ file, label }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const preview = URL.createObjectURL(file)
    setUrl(preview)
    return () => URL.revokeObjectURL(preview)
  }, [file])
  return file.type.startsWith('image/') ? <img src={url || undefined} alt={label} className="h-36 w-full rounded-lg border bg-slate-50 object-contain" /> : <div className="flex h-24 items-center justify-center rounded-lg bg-slate-50"><FileText size={32} aria-hidden="true"/><span className="ms-2 text-sm">PDF</span></div>
}

// Keep the draft key across its first save; change it when opening another contract.
export default function ContractAttachments({ contractId, language = 'en', disabled = false, qrNumber, contractNumber, onBusyChange }) {
  const t = attachmentText(language)
  const publicAccess = qrNumber !== undefined
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(Boolean(contractId || qrNumber))
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = usePopupState()
  const [notice, setNotice] = usePopupState('success')
  const [busy, setBusy] = useState('')
  const [revision, setRevision] = useState(0)
  const [removing, setRemoving] = useState(null)
  const [pending, setPending] = useState([])
  const [viewingId, setViewingId] = useState(null)
  const viewing = files.find(file => file.id === viewingId)
  const lock = useRef(false)
  useEffect(() => () => onBusyChange?.(false), [onBusyChange])
  // A saved ID becomes available after creating either a contract or a renewal.
  // Successful files leave the queue individually; failures remain available to retry.
  useEffect(() => {
    if (contractId && pending.length) uploadPending()
  }, [contractId])
  useEffect(() => {
    if (!contractId && !qrNumber) { setLoading(false); return }
    const abort = new AbortController()
    let current = true, request = 0
    async function load() {
      const call = ++request
      try {
        const result = await attachmentRequest(publicAccess ? { action: 'public-list', number: qrNumber } : { action: 'list', contract_id: contractId }, { publicAccess, signal: abort.signal })
        if (!current || call !== request) return
        const incoming = publicAccess && result.contract_number !== contractNumber ? [] : result.files
        // Poll for removals without downloading every image again each minute.
        // Renew links after three minutes, comfortably before their five-minute expiry.
        setFiles(previous => incoming.map(file => {
          const cached = previous.find(item => item.id === file.id)
          return cached && Date.now() - cached.urlReceivedAt < 180_000
            ? { ...file, url: cached.url, urlReceivedAt: cached.urlReceivedAt }
            : { ...file, urlReceivedAt: Date.now() }
        }))
        setLoadError('')
      } catch (error) {
        if (current && call === request) { setFiles([]); setLoadError(error.message) }
      } finally { if (current && call === request) setLoading(false) }
    }
    load()
    const interval = window.setInterval(load, 60_000)
    window.addEventListener('focus', load)
    return () => { current = false; abort.abort(); clearInterval(interval); window.removeEventListener('focus', load) }
  }, [contractId, qrNumber, contractNumber, publicAccess, revision])

  async function upload(category, event) {
    const selected = [...(event.target.files || [])]
    event.target.value = ''
    if (!selected.length || lock.current) return
    setActionError(''); setNotice('')
    for (const file of selected) {
      if (!file.size || file.size > attachmentMaxBytes) { setActionError(t.FILE_TOO_LARGE); return }
      if (!attachmentAccept.split(',').includes(file.type)) { setActionError(t.INVALID_FILE); return }
    }
    if (!contractId) {
      setPending(previous => [...previous, ...selected.map(file => ({ id: crypto.randomUUID(), category, file }))])
      return
    }
    lock.current = true; setBusy(category); onBusyChange?.(true)
    try {
      for (const file of selected) await uploadContractAttachment(contractId, category, file)
      setNotice(t.uploaded)
    } catch (error) { setActionError(t[error.message] || t.failed) }
    finally { lock.current = false; setBusy(''); onBusyChange?.(false); setRevision(value => value + 1) }
  }
  async function uploadPending() {
    if (!contractId || lock.current) return
    lock.current = true; setBusy('pending'); onBusyChange?.(true); setActionError(''); setNotice('')
    try {
      for (const item of pending) {
        await uploadContractAttachment(contractId, item.category, item.file)
        setPending(previous => previous.filter(file => file.id !== item.id))
      }
      setNotice(t.uploaded)
    } catch (error) { setActionError(t[error.message] || t.failed) }
    finally { lock.current = false; setBusy(''); onBusyChange?.(false); setRevision(value => value + 1) }
  }
  async function remove(file) {
    if (lock.current) return
    lock.current = true; setBusy(file.id); onBusyChange?.(true); setActionError(''); setNotice('')
    try { await attachmentRequest({ action: 'remove', contract_id: contractId, id: file.id }); setNotice(t.removed); setRemoving(null) }
    catch (error) { setActionError(t[error.message] || t.failed) }
    finally { lock.current = false; setBusy(''); onBusyChange?.(false); setRevision(value => value + 1) }
  }
  return <section className={`contract-attachments my-5 rounded-xl border bg-white p-4 shadow-sm sm:p-5 ${publicAccess ? 'verification-documents' : ''}`} aria-label={t.title} aria-busy={Boolean(busy)}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Paperclip size={21} aria-hidden="true" />{t.title}</h2>
      {(contractId || qrNumber) && <button type="button" disabled={Boolean(busy) || loading} className="secondary-button min-h-11 disabled:opacity-50" onClick={() => { setLoading(true); setRevision(value => value + 1) }}>{t.refresh}</button>}
    </div>
    {!publicAccess && <><p className="mt-2 text-sm text-slate-600">{t.help}</p><p className="mt-2 text-sm text-slate-600">{t.publicHelp}</p></>}
    {!publicAccess && !contractId && <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm">{t.selectFirst}</p>}
    {!publicAccess && contractId && pending.length > 0 && <button type="button" className="primary-button mt-4 min-h-11 disabled:opacity-50" disabled={disabled || Boolean(busy)} onClick={uploadPending}>{busy === 'pending' ? t.uploading : t.retryUpload}</button>}
      {loading && <p className="mt-4 text-sm" role="status">{t.loading}</p>}
      {loadError && <p className="mt-4 text-sm text-red-700" role="alert">{t[loadError] || t.unavailable}</p>}
      {actionError && <p className="mt-4 text-sm text-red-700" role="alert">{actionError}</p>}
      {notice && <p className="mt-4 text-sm text-green-800" role="status">{notice}</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {attachmentCategories.map(category => {
          const documents = files.filter(file => file.category === category)
          const selected = pending.filter(file => file.category === category)
          if (publicAccess && !documents.length) return null
          return <div key={category} className="min-w-0 rounded-xl border border-slate-200 p-4">
            <h3 className="font-bold">{t[category]}</h3>
            {!publicAccess && <label className={`relative mt-3 flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center transition hover:border-orange-400 hover:bg-orange-50 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-200 ${disabled || busy ? 'pointer-events-none opacity-50' : ''}`}>
              <UploadCloud size={30} className="text-slate-500" aria-hidden="true" />
              <span className="text-sm font-semibold">{busy === category ? t.uploading : t.chooseFile}</span>
              <span className="text-xs text-slate-500">JPG, PNG, WebP, PDF · 10 MB</span>
              <input type="file" multiple accept={attachmentAccept} disabled={disabled || Boolean(busy)} aria-label={`${t.add}: ${t[category]}`} onChange={event => upload(category, event)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </label>}
            {selected.map(item => <div key={item.id} className="mt-4 rounded-lg border border-orange-200 p-3">
              <PendingPreview file={item.file} label={`${t[category]} — ${item.file.name}`} />
              <p className="mt-2 break-words text-sm [overflow-wrap:anywhere]"><bdi>{item.file.name}</bdi></p>
              <p className="mt-1 text-xs text-slate-600">{busy === 'pending' ? t.uploading : t.pending}</p>
              <button type="button" disabled={disabled || Boolean(busy)} className="mt-2 min-h-11 rounded-lg px-3 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50" aria-label={`${t.remove} ${item.file.name}`} onClick={() => setPending(previous => previous.filter(file => file.id !== item.id))}>{t.remove}</button>
            </div>)}
            <ul className="space-y-4">{documents.map(file => <li key={file.id} className="mt-3 min-w-0">
              {file.content_type.startsWith('image/') ? <button type="button" onClick={() => setViewingId(file.id)} aria-label={`${t.open}: ${publicAccess ? t[category] : file.file_name}`} className="block w-full rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500"><img src={file.url} alt={publicAccess ? t[category] : `${t[category]} — ${file.file_name}`} loading="lazy" className="h-40 w-full rounded-lg border bg-slate-50 object-contain" /></button> : <button type="button" onClick={() => setViewingId(file.id)} aria-label={`${t.open}: ${publicAccess ? t[category] : file.file_name}`} className="mt-3 flex h-24 w-full items-center justify-center rounded-lg bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500"><FileText size={32} aria-hidden="true"/><span className="ms-2 text-sm">PDF</span></button>}
              {!publicAccess && <><p className="mt-2 break-words text-sm [overflow-wrap:anywhere]"><bdi>{file.file_name}</bdi></p>
              <p className="mt-1 text-xs text-slate-500" dir="ltr">{(file.size_bytes / 1024 / 1024).toFixed(2)} MB</p></>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setViewingId(file.id)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold hover:bg-slate-50"><Eye size={16} aria-hidden="true"/>{t.open}</button>
                {!publicAccess && <button type="button" disabled={disabled || Boolean(busy)} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50" aria-label={`${t.remove} ${file.file_name}`} onClick={() => { setActionError(''); setRemoving(file.id) }}><Trash2 size={16} aria-hidden="true"/>{t.remove}</button>}
              </div>
              {!publicAccess && removing === file.id && <ConfirmDeleteDialog language={language} description={t.confirmRemove} busy={Boolean(busy)} onConfirm={() => remove(file)} onCancel={() => setRemoving(null)}><p className="mt-4 break-words rounded-xl bg-slate-50 p-3 text-sm">{file.file_name}</p>{actionError && <p role="alert" className="mt-3 text-sm text-red-700">{actionError}</p>}</ConfirmDeleteDialog>}
            </li>)}</ul>
          </div>
        })}
      </div>
      {publicAccess && !loading && !loadError && !files.length && <p className="mt-3 text-sm text-slate-500">{t.empty}</p>}
      {viewing && <AttachmentViewer key={viewing.id} file={viewing} hideMetadata={publicAccess} language={language} onClose={() => setViewingId(null)} />}
  </section>
}
