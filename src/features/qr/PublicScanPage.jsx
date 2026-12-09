import { useEffect, useState } from 'react'
import Brand from '../../components/Brand'
import ContractAttachments from '../contracts/ContractAttachments'
import { QR_NUMBER_PATTERN } from '../../lib/qrCodes'
import { lookupQrContract } from '../../lib/publicQrClient'
import { publicQrText } from '../../lib/publicQrText'
import { verificationTimeline } from '../../lib/verificationTimeline'
import { formatSolarHijri } from '../../lib/solarHijri'
import { ShieldCheck, CircleCheck, CircleX, Clock3, Truck, Tag, MapPin, Info, UserRound, Phone, Route, Building2, Hash, Crosshair } from 'lucide-react'
import './verification.css'

export default function PublicScanPage() {
  const number = window.location.pathname.match(/^\/scan\/([1-9]\d{7})\/?$/)?.[1]
  const valid = QR_NUMBER_PATTERN.test(number || '')
  const [language, setLanguage] = useState('fa')
  const [result, setResult] = useState({ loading: valid, data: null, error: false })
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!valid) return
    const abort = new AbortController()
    let current = true
    let request = 0
    async function load() {
      const call = ++request
      setResult(previous => ({ ...previous, loading: true, error: false }))
      try {
        const data = await lookupQrContract(number, abort.signal)
        if (current && call === request) setResult({ loading: false, data, error: false })
      } catch {
        if (current && call === request) setResult({ loading: false, data: null, error: true })
      }
    }
    load()
    const focus = () => load()
    const interval = window.setInterval(load, 60_000)
    window.addEventListener('focus', focus)
    return () => { current = false; abort.abort(); clearInterval(interval); window.removeEventListener('focus', focus) }
  }, [number, valid, revision])
  return <VerificationView number={number} valid={valid} language={language} setLanguage={setLanguage} result={result} retry={() => setRevision(value => value + 1)} />
}

export function VerificationView({ number, valid = true, language = 'fa', setLanguage, result, retry }) {
  const q = publicQrText(language)
  const d = result.data
  const localized = value => value === null || value === undefined ? '—' : new Intl.NumberFormat(language === 'en' ? 'en' : 'fa', { useGrouping: false }).format(value)
  const percent = value => new Intl.NumberFormat(language === 'en' ? 'en' : 'fa', { style: 'percent', maximumFractionDigits: 0 }).format(value / 100)
  const date = value => language === 'en' ? value : formatSolarHijri(value)
  const timeline = d ? verificationTimeline(d) : null
  const state = ['active', 'expired', 'pending'].includes(d?.status) ? d.status : 'inactive'
  const StateIcon = state === 'active' ? CircleCheck : state === 'pending' ? Clock3 : CircleX
  const stateText = q[`${state}Contract`]
  return <main className="verification-page" dir={language === 'en' ? 'ltr' : 'rtl'} lang={language}>
    <div className="verification-shell">
      <div className="verification-language"><label><span className="sr-only">{q.language}</span><select value={language} onChange={event => setLanguage?.(event.target.value)}><option value="fa">دری</option><option value="ps">پښتو</option><option value="en">English</option></select></label></div>
      <header className="verification-header">
        <div className="verification-logo"><Brand /></div>
        <h1>{q.brand}</h1><p>{q.brandSubtitle}</p>
        <div className="verification-official"><ShieldCheck size={20} aria-hidden="true"/><span>{q.verification}</span></div><address className="verification-office" aria-label={q.officeAddress}><MapPin size={18} aria-hidden="true"/><span>{q.officeAddressValue}</span></address>
      </header>
      {!valid ? <Message title={q.invalid} text={q.invalidHelp}/> : result.loading && !d ? <div className="verification-message" role="status">{q.loading}</div> : result.error ? <div role="alert" className="verification-message"><p>{q.error}</p><button className="primary-button mt-5 min-h-11" type="button" onClick={retry}>{q.retry}</button></div> : !d ? <Message title={q.empty} text={q.emptyHelp} number={number} label={q.sticker}/> : <>
        <section className={`verification-summary verification-summary--${state}`} aria-label={q.status}>
          <div className="verification-summary-top"><div className="verification-status"><StateIcon size={21} aria-hidden="true"/><span>{stateText}</span></div><div className="verification-code"><span>{q.sticker}</span><bdi>{number}</bdi></div></div>
          <h2 className="verification-owner">{d.owner?.name || d.driver?.name || d.contract_number}</h2>
          <div className="verification-chips">{[[MapPin,d.vehicle?.plate_issue],[Tag,d.vehicle?.plate_number],[Truck,d.company?.name]].filter(([,value]) => value).map(([Icon,value],index) => <span key={index}><Icon size={16} aria-hidden="true"/><bdi>{value}</bdi></span>)}</div>
          {typeof d.remaining_balance === 'number' && Number.isFinite(d.remaining_balance) && <div className="verification-balance"><span>{q.balance}</span><strong>{d.remaining_balance === 0 ? q.settled : <>{localized(d.remaining_balance)} <small>{q.afn}</small></>}</strong></div>}
          <div className="verification-contract"><span>{q.contract}</span><bdi>{d.contract_number}</bdi></div>
          <dl className="verification-metrics"><div><dt>{q.remaining}</dt><dd><strong>{localized(d.remaining_days)}</strong> <span>{q.days}</span></dd>{state === 'active' && d.remaining_days === 0 && <p>{q.expiresToday}</p>}</div><div><dt>{q.duration}</dt><dd><strong>{localized(timeline.duration)}</strong> <span>{q[timeline.unit]}</span></dd></div></dl>
          <div className="verification-timeline"><div className="verification-progress-heading"><span>{q.duration}</span><strong>{percent(timeline.percent)}</strong></div><div className="verification-progress" role="progressbar" aria-label={q.duration} aria-valuemin={0} aria-valuemax={100} aria-valuenow={timeline.percent}><span style={{width:`${timeline.percent}%`}}/></div><div className="verification-dates"><span><span>{q.starts}</span><time dateTime={d.starts_on}>{date(d.starts_on)}</time></span><span><span>{q.expires}</span><time dateTime={d.expires_on}>{date(d.expires_on)}</time></span></div><p>{percent(timeline.percent)} {q.elapsed}</p></div>
        </section>
        <div className="verification-details">
          <DetailCard title={q.vehicleHeading} subtitle={q.registered} icon={Truck} rows={[
            [q.plate_number,d.vehicle?.plate_number,Tag,true], [q.plate_issue,d.vehicle?.plate_issue,MapPin],
            [q.type,d.vehicle?.type,Truck], [q.model,d.vehicle?.model,Info], [q.color,d.vehicle?.color,Info],
            [q.capacity,d.vehicle?.capacity,UserRound], [q.chassis_number,d.vehicle?.chassis_number,Tag,true],
          ]}/>
          <DetailCard title={q.partiesDeviceHeading} subtitle={q.registered} icon={Crosshair} rows={[
            [q.deviceModel,d.device?.model,Info],
            [q.companyName,d.company?.name,Truck], [q.companyOwner,d.company?.owner,UserRound],
            [`${q.phone} · ${q.company}`,d.company?.phone,Phone,true], [`${q.address} · ${q.company}`,d.company?.address,MapPin],
            [q.driverName,d.driver?.name,UserRound], [`${q.phone} · ${q.driver}`,d.driver?.phone,Phone,true], [q.route,d.driver?.route,Route], [q.terminal,d.driver?.terminal,Building2],
            [q.ownerName,d.owner?.name,UserRound], [`${q.phone} · ${q.owner}`,d.owner?.phone,Phone,true], [q.nid,d.owner?.nid,Hash,true], [`${q.address} · ${q.owner}`,d.owner?.address,MapPin],
          ]}/>
        </div>
        <ContractAttachments key={`${number}:${d.contract_number}`} qrNumber={number} contractNumber={d.contract_number} language={language} />
        <footer className="verification-footer"><ShieldCheck size={17} aria-hidden="true"/><span>{q.asOf}: <time dateTime={d.as_of}>{date(d.as_of)}</time></span></footer>
      </>}
    </div>
  </main>
}
function Message({ title, text, number, label }) { return <section className="verification-message"><h2>{title}</h2><p>{text}</p>{number && <p>{label}: <bdi className="font-mono">{number}</bdi></p>}</section> }
export const hasVerificationValue = value => value !== null && value !== undefined && String(value).trim() !== ''
function DetailCard({ title, subtitle, icon: Icon, rows }) {
  const populated = rows.filter(([,value]) => hasVerificationValue(value))
  if (!populated.length) return null
  return <section className="verification-card"><header><span className="verification-card-icon"><Icon size={26} aria-hidden="true"/></span><div><h2>{title}</h2><p>{subtitle}</p></div></header><dl>{populated.map(([label,value,RowIcon,mono]) => <div className="verification-row" key={label}><dt><RowIcon size={17} aria-hidden="true"/><span>{label}</span></dt><dd className={mono ? 'verification-mono' : ''}><bdi>{value}</bdi></dd></div>)}</dl></section>
}
