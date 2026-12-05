
// Resolve older snapshots as well as contracts assigned through a technician.
export function ministryBranchId(contract, technicians = []) {
 const d = contract.contract_data || {}
 return contract.branch_id || d.branch_id || technicians.find(t => t.id === (contract.technician_id || d.technician_id))?.branch_id || 'main'
}
const persian=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'})
export function solarParts(date){return Object.fromEntries(persian.formatToParts(new Date(date+'T12:00:00Z')).filter(p=>['year','month','day'].includes(p.type)).map(p=>[p.type,Number(p.value)]))}
export function solarDate(date){const p=solarParts(date);return `${p.year}/${String(p.month).padStart(2,'0')}/${String(p.day).padStart(2,'0')}`}
const shift=(date,n)=>new Date(Date.parse(date+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)
export function ministryRange(anchor,period){let start=anchor,end=anchor;if(period==='weekly'){const weekday=new Date(anchor+'T12:00:00Z').getUTCDay();start=shift(anchor,-((weekday+1)%7));end=shift(start,5)}else if(['monthly','yearly'].includes(period)){const p=solarParts(anchor),same=d=>{const q=solarParts(d);return q.year===p.year&&(period==='yearly'||q.month===p.month)};while(same(shift(start,-1)))start=shift(start,-1);while(same(shift(end,1)))end=shift(end,1)}return {start,end}}
export const ministryColumns=['number','vehicle','plate','plateIssue','sim','company','province','new','renewal','engineer','phone']
const normalizeVehicleText=value=>String(value||'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u0640\u064b-\u065f\u0670\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[\u200c\u200d]/g,' ').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).trim().toLowerCase()
export function vehicleCategory(value){const v=normalizeVehicleText(value);if(/تکسی|تاکسی|taxi/.test(v))return 'taxi';if(/شخصی|private/.test(v))return 'private';if(/لاری|لارۍ|truck|lorry|باربری|اکتروز|اکتروس|actros|ترانگو|trago/.test(v)||v==='ل')return 'truck';if(/هایس|هايس|hiace/.test(v))return 'hiace';if(/کاستر|کوسټر|coaster/.test(v))return 'coaster';if(/(?:^|[^0-9])(?:580|404)(?:$|[^0-9])/.test(v))return 'bus';if(/بس|bus/.test(v)||v==='ب')return 'regularBus';return 'other'}
// Older saved rows without a specific bus model remain unclassified, never guessed as 580-404.
export function ministryTotals(rows){const categoryOf=r=>r.category==='regularBus'?'other':r.category;return ['bus','truck','coaster','hiace','taxi','private','other'].map(category=>({category,new:rows.filter(r=>categoryOf(r)===category&&!r.renewal).length,renewal:rows.filter(r=>categoryOf(r)===category&&r.renewal).length})).filter(r=>!['taxi','private','other'].includes(r.category)||r.new+r.renewal>0)}
// Plate use retains taxi/private; the vehicle-type field determines specific models.
export function ministryContractVehicle(data){
 const plate=normalizeVehicleText(data.plate_issue)
 const tokens=plate.match(/[\p{L}\p{N}]+/gu)||[]
 // Preserve specific subcategories even when a general plate letter is also entered.
 const specific=tokens.find(v=>/^(تکسی|تاکسی|شخصی|هایس|کاستر|کوسټر|404|580)$/u.test(v))
 const declared=specific||tokens.find(v=>/^(بس|لاری|ب|ل)$/u.test(v))||''
 const plateCategory=vehicleCategory(declared),modelCategory=vehicleCategory(data.vehicle_type)
 const resolved=['taxi','private'].includes(plateCategory)?plateCategory:modelCategory!=='other'?modelCategory:plateCategory
 const category=resolved==='regularBus'?'other':resolved
 return {vehicle:ministryVehicle(declared||data.vehicle_type,resolved),category}
}
export function buildMinistryReport(filters,data){
 const f={...filters,allTime:false,ministryPeriod:filters.ministryPeriod || 'custom'}
 if(!/^\d{4}-\d{2}-\d{2}$/.test(f.start || '')||!/^\d{4}-\d{2}-\d{2}$/.test(f.end || '')||!Number.isFinite(Date.parse(f.start))||!Number.isFinite(Date.parse(f.end))||new Date(f.start).toISOString().slice(0,10)!==f.start||new Date(f.end).toISOString().slice(0,10)!==f.end||f.start>f.end)throw new Error('invalid')
 const {contracts=[],branches=[],technicians=[],companies=[]}=data
 const rows=contracts.filter(c=>c.finance_active!==false&&c.starts_on>=f.start&&c.starts_on<=f.end&&(!f.branchId||ministryBranchId(c,technicians)===f.branchId)&&(!f.term||Number(c.contract_term_months)===Number(f.term))).sort((a,b)=>a.starts_on.localeCompare(b.starts_on)||String(a.contract_number).localeCompare(String(b.contract_number))).map((c,i)=>{const d=c.contract_data || {},tech=technicians.find(t=>t.id===(c.technician_id || d.technician_id)),branch=branches.find(b=>b.id===ministryBranchId(c,technicians));return {number:i+1,contract:c.contract_number,date:c.starts_on,...ministryContractVehicle(d),plate:d.plate_number || '',plateIssue:ministryProvince(d.plate_issue),sim:d.sim_number || '',company:companies.find(x=>x.id===(c.transportation_company_id || d.transportation_company_id))?.name || d.company_name || '',province:branch?.branch_location || d.install_address || tech?.assigned_location || '',renewal:c.contract_operation==='update'||d.contract_type==='renewal'||d.history_action==='renewal',engineer:tech?.full_name || d.technician_name || '',phone:tech?.phone_number || d.technician_phone || ''}})
 return {kind:'ministry',templateVersion:1,filters:f,generatedAt:new Date().toISOString(),ministry:{companyName:f.ministryCompany || 'شرکت خدمات ردیابی افغان پناه',representative:f.ministryRepresentative || '',phone:f.ministryPhone || '',rows},summary:[],notes:[],sections:[]}
}

export function ministryVehicle(value,category){
 const text=String(value||'').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/ي/g,'ی').trim()
 const resolved=category&&category!=='other'?category:vehicleCategory(text)
 return {taxi:'تکسی',private:'شخصی',hiace:'ل',coaster:'ب',bus:'ب',regularBus:'ب',truck:'ل'}[resolved]||text
}
export function ministryProvince(value){
 const text=String(value||'').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200d]/g,' ').trim();
 const provinces=['کابل','هرات','فراه','بلخ','قندهار','کندهار','ننگرهار','لغمان','کنر','نورستان','بدخشان','تخار','کندز','بغلان','سمنگان','سرپل','جوزجان','فاریاب','بادغیس','غور','بامیان','دایکندی','ارزگان','زابل','غزنی','پکتیا','پکتیکا','خوست','لوگر','وردک','پروان','کاپیسا','پنجشیر','نیمروز','هلمند'];
 return provinces.find(p=>text.includes(p)) || text.replace(/^(?:[لپت]\s*[.،:\-]?\s+|ولایت\s+)/,'').replace(/[^\p{L}\s]/gu,'').trim();
}
