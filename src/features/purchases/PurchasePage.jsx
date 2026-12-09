import usePopupState from '../../lib/usePopupState'
import { useEffect, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from '../../lib/supabase'
import { allRows } from '../../lib/allRows'
import { purchaseText } from '../../lib/purchaseText'
import { purchaseFields, purchasePayload, parsePurchaseRows } from '../../lib/purchases'
const today = () => new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const blank = () => ({purchase_date:today(), vendor_id:'', quantity:1, unit_price:'', other_expenses_per_device:0, payment_method:'cash'})
const money = value => Number(value || 0).toLocaleString(undefined,{maximumFractionDigits:2})+' AFN'
export default function PurchasePage({t}) {
 const p=purchaseText(t.language), [rows,setRows]=useState([]), [vendors,setVendors]=useState([]), [loading,setLoading]=useState(true), [busy,setBusy]=useState(false), [error,setError]=usePopupState(), [notice,setNotice]=usePopupState('success'), [open,setOpen]=useState(false), [type,setType]=useState('device'), [form,setForm]=useState(blank), [search,setSearch]=useState(''), [preview,setPreview]=useState(null)
 const lock=useRef(false)
 async function load() {
  setLoading(true)
  const [a,b]=await Promise.all([allRows(supabase.from('vendor_purchases').select('*').order('purchased_at',{ascending:false})),allRows(supabase.from('vendors').select('id,vendor_name'))])
  if(a.error || b.error) setError((a.error || b.error).message)
  else {setRows(a.data);setVendors(b.data)}
  setLoading(false)
 }
 useEffect(() => {load()},[])
 async function save(records) {
  if(lock.current)return
  lock.current=true;setBusy(true);setError('');setNotice('')
  try {
   const {error}=await supabase.from('vendor_purchases').insert(records)
   if(error)throw error
   setOpen(false);setPreview(null);setForm(blank());setNotice(p.saved);await load()
  } catch(e){setError(e.code==='23505'?p.PURCHASE_DEVICE_EXISTS:p[e.message] || e.message)} finally {lock.current=false;setBusy(false)}
 }
 function download(template=false) {
  const keys=template ? purchaseFields(type) : ['purchase_code',...purchaseFields(type),'subtotal']
  const data=template ? [] : rows.filter(r=>r.purchase_type===type || (!r.purchase_type && type==='other')).map(r=>keys.map(k=>k==='subtotal'?r.total_price:k==='vendor_id'?vendors.find(v=>v.id===r.vendor_id)?.vendor_name || '':k==='payment_method'?p[r[k]] || '':r[k] ?? ''))
  const sheet=XLSX.utils.aoa_to_sheet([keys.map(k=>p[k]),...data]);sheet['!cols']=keys.map(()=>({wch:25}))
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,sheet,'Purchases');XLSX.writeFile(wb,`purchases-${type}${template?'-template':''}.xlsx`)
 }
 async function upload(event) {
  const file=event.target.files?.[0];event.target.value='';if(!file)return
  setError('');setNotice('')
  try {const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});const result=parsePurchaseRows(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''}),type,vendors);setPreview(result)}catch(e){setError(p.invalid)}
 }
 const visible=rows.filter(r=>[r.purchase_code,r.product_name,r.device_imei,r.sim_number,vendors.find(v=>v.id===r.vendor_id)?.vendor_name].join(' ').toLowerCase().includes(search.toLowerCase()))
 const totalPerDevice=Number(form.unit_price || 0)+Number(form.other_expenses_per_device || 0)
 return <section><div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold">{p.purchases}</h1><button className="rounded-xl bg-brand-orange px-5 py-3 font-semibold text-white shadow-sm disabled:opacity-50" onClick={()=>{setOpen(true);setForm(blank());setPreview(null);setError('')}}>{p.newPurchase}</button></div>
 <p className="mb-5 text-sm text-brand-slate">{p.stockHelp}</p>{error && <div role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}{notice && <p role="status" className="mb-4 text-green-700">{notice}</p>}
 <div className="mb-5 flex flex-wrap items-center gap-3"><select className="input" style={{width:'auto'}} value={type} disabled={busy} onChange={e=>{setType(e.target.value);setForm(blank());setPreview(null)}}>{['device','sim','other'].map(k=><option key={k} value={k}>{p[k]}</option>)}</select><button className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold disabled:opacity-50" onClick={()=>download()} disabled={loading}>{p.export}</button>{type!=='other' && <><button className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold disabled:opacity-50" onClick={()=>download(true)}>{p.template}</button><label className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold disabled:opacity-50 cursor-pointer">{p.import}<input type="file" accept=".xlsx,.xls,.csv" className="hidden" disabled={busy || loading} onChange={upload}/></label></>}</div>
 {preview && <div className="mb-6 rounded-2xl bg-white p-6 shadow-card"><h2 className="text-xl font-bold">{p.review} ({preview.rows.length})</h2><p className="my-3 text-brand-slate">{p.help}</p>{preview.errors.map(e=><p className="text-red-700" key={e.row}>{p.row} {e.row}: {p[e.key]}</p>)}<div className="max-h-72 overflow-auto">{preview.rows.map((r,i)=><div className="flex justify-between border-b py-2" key={i}><span>{r.product_name} · {r.device_imei || r.sim_number} · {r.quantity}</span><b>{money((r.unit_price+r.other_expenses_per_device)*r.quantity)}</b></div>)}</div><div className="mt-4 flex gap-3"><button className="rounded-xl bg-brand-orange px-5 py-3 font-semibold text-white shadow-sm disabled:opacity-50" disabled={busy || !!preview.errors.length || !preview.rows.length} onClick={()=>save(preview.rows)}>{p.save}</button><button className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold disabled:opacity-50" disabled={busy} onClick={()=>setPreview(null)}>{p.cancel}</button></div></div>}
 {open && <form onSubmit={e=>{e.preventDefault();try{save([purchasePayload(form,type,vendors)])}catch(e){setError(p[e.message] || p.invalid)}}} className="mb-6 rounded-2xl bg-white p-6 shadow-card"><h2 className="mb-5 text-xl font-bold">{p.newPurchase} · {p[type]}</h2><p className="mb-4 text-sm text-brand-slate">{p.purchase_code}: {p.automatic}</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{purchaseFields(type).map(key=><label key={key} className="text-sm font-medium">{p[key]}{key==='vendor_id' ? <select className="input mt-2" required value={form[key] || ''} onChange={e=>setForm({...form,[key]:e.target.value})}><option value="">{p.selectVendor}</option>{vendors.map(v=><option key={v.id} value={v.id}>{v.vendor_name}</option>)}</select>:key==='payment_method'?<select className="input mt-2" value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}>{['cash','sarafi','bank'].map(k=><option key={k} value={k}>{p[k]}</option>)}</select>:<input className="input mt-2" required type={key==='purchase_date'?'date':['quantity','unit_price','other_expenses_per_device'].includes(key)?'number':'text'} readOnly={type==='device'&&key==='quantity'} min={key==='quantity'&&type!=='other'?'1':'0'} step={key==='quantity'&&type!=='other'?'1':'0.01'} value={form[key] ?? ''} onChange={e=>setForm({...form,[key]:e.target.value})}/>}</label>)}</div><div className="my-5 rounded-xl bg-orange-50 p-4">{type==='device' && <p>{p.totalPerDevice}: <b>{money(totalPerDevice)}</b></p>}<p>{p.subtotal}: <b>{money((type==='device'?totalPerDevice:Number(form.unit_price || 0))*Number(form.quantity || 0))}</b></p></div><div className="flex gap-3"><button className="rounded-xl bg-brand-orange px-5 py-3 font-semibold text-white shadow-sm disabled:opacity-50" disabled={busy || loading}>{busy?p.loading:p.save}</button><button type="button" className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold disabled:opacity-50" disabled={busy} onClick={()=>setOpen(false)}>{p.cancel}</button></div></form>}
 <div className="overflow-hidden rounded-2xl bg-white shadow-card"><div className="flex flex-wrap justify-between gap-3 p-5"><h2 className="text-xl font-bold">{p.purchaseList} ({visible.length})</h2><input className="input" style={{maxWidth:320}} placeholder={p.search} aria-label={p.search} value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="overflow-x-auto"><table className="w-full text-start text-sm"><thead><tr>{['purchase_code','purchase_date','vendor_id','product_name','quantity','unit_price','subtotal'].map(k=><th className="p-4 text-start" key={k}>{p[k]}</th>)}</tr></thead><tbody>{visible.map(r=><tr className="border-t" key={r.id}><td className="p-4 font-semibold">{r.purchase_code || '—'}<p className="font-normal text-brand-slate">{p[r.purchase_type || 'other']}</p></td><td className="p-4 whitespace-nowrap">{r.purchase_date || r.purchased_at?.slice(0,10)}</td><td className="p-4">{vendors.find(v=>v.id===r.vendor_id)?.vendor_name || '—'}</td><td className="p-4">{r.product_name}<p className="text-brand-slate">{r.device_imei}</p>{r.payment_method && <p>{p[r.payment_method]}</p>}</td><td className="p-4">{r.quantity}</td><td className="p-4 whitespace-nowrap">{money(r.unit_price)}{Number(r.other_expenses_per_device)>0 && <p>{p.other_expenses_per_device}: {money(r.other_expenses_per_device)}</p>}</td><td className="p-4 whitespace-nowrap font-bold">{money(r.total_price)}</td></tr>)}</tbody></table></div>{!visible.length && <p className="p-10 text-center text-brand-slate">{loading?p.loading:p.empty}</p>}</div></section>
}
