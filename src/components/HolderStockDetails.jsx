import {stockText} from '../lib/stockText'
const words={
 en:['Assigned and installed items','Contract','Contract items without a matching assignment','These items are listed on contracts but are not deducted from other assigned items.','Installation date'],
 fa:['اقلام تخصیص‌شده و نصب‌شده','قرارداد','اقلام قرارداد بدون تخصیص مطابق','این اقلام در قرارداد ثبت شده‌اند اما از اقلام دیگر تخصیص‌شده کم نمی‌شوند.','تاریخ نصب'],
 ps:['سپارل شوي او نصب شوي توکي','قرارداد','د قرارداد توکي چې ورته سپارنه نشته','دا توکي په قراردادونو کې دي خو له نورو سپارل شویو توکو نه کمېږي.','د نصب نېټه']
}
export default function HolderStockDetails({stock,language}){
 const s=stockText(language),w=words[language]||words.en;
 return <section className="mt-7" dir={language==='en'?'ltr':'rtl'}><h3 className="text-lg font-bold">{w[0]}</h3>
 <div className="mt-3 overflow-x-auto"><table className="w-full text-start text-sm"><thead><tr>{[`${s.device_imei} / ${s.sim_number}`,s.assigned,s.installed,s.available,w[1],w[4]].map(h=><th key={h} className="p-3 text-start">{h}</th>)}</tr></thead><tbody>{stock.rows.map((r,i)=><tr key={`${r.kind}:${r.identifier}:${i}`} className="border-t"><td className="p-3"><span className="block text-xs text-brand-slate">{s[r.kind]}</span><span dir="ltr">{r.identifier}</span></td><td className="p-3">{r.quantity}</td><td className="p-3">{r.installed}</td><td className={`p-3 ${r.available<0?'text-red-700':''}`}>{r.available}</td><td className="p-3" dir="ltr">{r.contracts.map(c=>c.contract_number).join(', ')||'—'}</td><td className="p-3" dir="ltr">{r.contracts.map(c=>c.starts_on).join(', ')||'—'}</td></tr>)}</tbody></table>{!stock.rows.length&&<p className="p-4 text-brand-slate">{s.empty}</p>}</div>
 {!!stock.unmatched.length&&<div className="mt-4 rounded-xl bg-amber-50 p-4 text-amber-900"><h4 className="font-bold">{w[2]}</h4><p className="mt-1 text-sm">{w[3]}</p><ul className="mt-3 space-y-2">{stock.unmatched.map((r,i)=><li key={i}>{s[r.kind]} · <span dir="ltr">{r.identifier}</span> · <span dir="ltr">{r.contract.contract_number}</span></li>)}</ul></div>}
 </section>
}
