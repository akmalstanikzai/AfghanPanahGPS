import useFeedback from '../lib/useFeedback'
import Feedback from '../components/Feedback'
import {kabulToday} from '../lib/contractNotifications'
import {remainingReturnRows} from '../lib/technicianReturns'
import {useEffect,useRef,useState} from 'react'
import {supabase} from '../lib/supabase'
import {allRows} from '../lib/allRows'
import {isStockInstallation} from '../lib/installationStock'
import {installationText} from '../lib/installationText'
const text={
 en:['Return to office','Return unused devices and SIM cards. Installed items cannot be returned.','Device','SIM card','Quantity','Return date','Note','Confirm return','Cancel','Return history','No returns recorded.','Stock returned to office.','Return failed. Check the date, quantity and stock availability.','Installed / in use'],
 fa:['برگشت به دفتر','دستگاه و سیم‌کارت استفاده‌نشده را به دفتر برگردانید. موارد نصب‌شده قابل برگشت نیستند.','دستگاه','سیم‌کارت','تعداد','تاریخ برگشت','یادداشت','تأیید برگشت','لغو','تاریخچه برگشت','هنوز برگشتی ثبت نشده است.','موجودی به دفتر برگشت داده شد.','برگشت ناموفق بود. تاریخ، تعداد و موجودی را بررسی کنید.','نصب‌شده / در حال استفاده'],
 ps:['دفتر ته بېرته سپارل','ناکارول شوې وسیلې او سیم کارتونه دفتر ته وسپارئ. نصب شوي توکي نه شي سپارل کېدای.','وسیله','سیم کارت','شمېر','د سپارلو نېټه','یادښت','سپارل تایید کړئ','لغوه','د سپارلو تاریخچه','تر اوسه څه نه دي سپارل شوي.','موجودي دفتر ته وسپارل شوه.','سپارل ناکام شول. نېټه، شمېر او موجودي وګورئ.','نصب شوی / په کار کې']}
export default function TechnicianReturns({technicianId,branchId,devices,sims,contracts,language='en',reload}){
 const s=text[language]||text.en,[draft,setDraft]=useState(null),[history,setHistory]=useState([]),[message, setMessage, feedbackType] = useFeedback(),[busy,setBusy]=useState(false),lock=useRef(false);
 const today=kabulToday();
 const holderId=branchId||technicianId,holderKey=branchId?'branch_id':'technician_id';
 const loadHistory=async()=>{const results=await Promise.all((branchId?['branch_stock_returns','technician_stock_returns']:['technician_stock_returns']).map(table=>allRows(supabase.from(table).select('*').eq(holderKey,holderId).order('created_at',{ascending:false}))));const failed=results.find(r=>r.error);if(failed)throw failed.error;setHistory(results.flatMap(r=>r.data||[]).sort((a,b)=>b.created_at.localeCompare(a.created_at)))};
 useEffect(()=>{loadHistory().catch(e=>setMessage(e.message))},[technicianId,branchId]);
 const rows=remainingReturnRows([...devices.map(r=>({...r,kind:'device',identifier:r.device_imei})),...sims.map(r=>({...r,kind:'sim',identifier:r.sim_number}))].filter(r=>r[holderKey]===holderId),history);
 const inUse=row=>contracts.some(c=>isStockInstallation(c)&&String(c.contract_data?.[row.kind==='device'?'imei':'sim_number']||'').trim()===String(row.identifier).trim()&&(row.kind==='device'||(row.technician_id&&c.technician_id===row.technician_id)||(row.branch_id&&c.branch_id===row.branch_id)));
 const submit=async e=>{e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setMessage('');try{
 const {error}=await supabase.rpc(branchId&&!draft.row.technician_id?'return_branch_stock':'return_technician_stock',{request_id:draft.requestId,assignment:draft.row.id,item_kind:draft.row.kind,return_quantity:Number(draft.quantity),return_date:draft.date,return_note:draft.note});
 if(error)throw error;
 // Hide/reduce this exact allocation immediately, even if the refresh fails.
 setHistory(previous=>[{id:draft.requestId,assignment_id:draft.row.id,kind:draft.row.kind,identifier:draft.row.identifier,quantity:Number(draft.quantity),returned_on:draft.date,note:draft.note,assignment_snapshot:{quantity:draft.row.quantity}},...previous]);
 setDraft(null);setMessage(s[11], 'success');await reload();await loadHistory();
 }catch(e){setMessage(e.message?.includes('RETURN_INVALID')?s[12]:installationText(e.message,language))}finally{lock.current=false;setBusy(false)}};
 return <section className="mt-6 border-t pt-5"><h3 className="font-bold text-brand-navy">{s[0]}</h3><p className="mt-2 text-sm text-brand-slate">{s[1]}</p>{message&&<Feedback type={feedbackType} className="mt-3 rounded-lg p-3 text-sm">{message}</Feedback>}
 <div className="mt-3 divide-y">{rows.map(row=><div key={row.kind+row.id} className="flex items-center justify-between gap-3 py-3"><span>{row.kind==='device'?s[2]:s[3]} · <bdi>{row.identifier}</bdi> · {row.quantity}</span><button disabled={busy||inUse(row)} className="secondary-button" onClick={()=>{setMessage('');setDraft({row,quantity:row.quantity,date:today,note:'',requestId:crypto.randomUUID()})}}>{inUse(row)?s[13]:s[0]}</button></div>)}</div>
 {draft&&<form onSubmit={submit} className="mt-4 rounded-xl bg-slate-50 p-4"><p className="font-bold"><bdi>{draft.row.identifier}</bdi></p><fieldset disabled={busy} className="mt-3 grid gap-3 sm:grid-cols-2"><label>{s[4]}<input className="input" required type="number" min="1" max={draft.row.quantity} step="1" value={draft.quantity} onChange={e=>setDraft({...draft,quantity:e.target.value})}/></label><label>{s[5]}<input className="input" required type="date" min={draft.row.assigned_on} max={today} value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})}/></label><label className="sm:col-span-2">{s[6]}<input className="input" maxLength={1000} value={draft.note} onChange={e=>setDraft({...draft,note:e.target.value})}/></label><button className="primary-button">{s[7]}</button><button type="button" className="secondary-button" onClick={()=>setDraft(null)}>{s[8]}</button></fieldset></form>}
 <h4 className="mt-5 font-bold">{s[9]}</h4>{history.length?<div className="mt-2 divide-y">{history.map(r=><div key={r.id} className="py-2 text-sm">{r.kind==='device'?s[2]:s[3]} · <bdi>{r.identifier}</bdi> · {r.quantity} · {r.returned_on}{r.note&&<p className="text-brand-slate">{r.note}</p>}</div>)}</div>:<p className="mt-2 text-sm text-brand-slate">{s[10]}</p>}</section>
}
