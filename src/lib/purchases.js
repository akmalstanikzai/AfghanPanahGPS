import { purchaseText } from './purchaseText.js'
export const purchaseFields = type => ['purchase_date', 'vendor_id', ...(type === 'device' ? ['device_model','device_brand','device_imei'] : type === 'sim' ? ['sim_provider_name','sim_number'] : ['product_name']), 'quantity','unit_price', ...(type === 'device' ? ['other_expenses_per_device','payment_method'] : [])].filter(k => type !== 'other' || k !== 'vendor_id')
export function purchasePayload(form, type, vendors) {
 const row = { purchase_type:type, purchase_date:form.purchase_date, quantity:Number(form.quantity), unit_price:Number(form.unit_price), other_expenses_per_device:type === 'device' ? Number(form.other_expenses_per_device || 0) : 0 }
 if (!/^\d{4}-\d{2}-\d{2}$/.test(row.purchase_date || '') || !Number.isFinite(Date.parse(row.purchase_date)) || new Date(row.purchase_date).toISOString().slice(0,10) !== row.purchase_date || !Number.isFinite(row.quantity) || row.quantity <= 0 || !Number.isFinite(row.unit_price) || row.unit_price < 0 || String(form.unit_price).trim() === '' || !Number.isFinite(row.other_expenses_per_device) || row.other_expenses_per_device < 0) throw new Error('invalid')
 if(type==='device' && row.quantity!==1)throw new Error('PURCHASE_DEVICE_QUANTITY')
 if(type==='sim' && !Number.isSafeInteger(row.quantity))throw new Error('PURCHASE_STOCK_QUANTITY')
 if(type !== 'other') {
  const matches=vendors.filter(v => v.id === form.vendor_id || v.vendor_name.trim().toLowerCase() === String(form.vendor_id || '').trim().toLowerCase())
  if(matches.length !== 1) throw new Error('invalid')
  row.vendor_id=matches[0].id
 }
 for(const key of type === 'device' ? ['device_model','device_brand','device_imei','payment_method'] : type === 'sim' ? ['sim_provider_name','sim_number'] : ['product_name']) {
  row[key]=String(form[key] || '').trim(); if(!row[key]) throw new Error('invalid')
 }
 if(type === 'device' && !['cash','sarafi','bank'].includes(row.payment_method)) throw new Error('invalid')
 row.product_name=type === 'device' ? row.device_brand+' '+row.device_model : type === 'sim' ? row.sim_number : row.product_name
 return row
}
export function parsePurchaseRows(rows, type, vendors) {
 const seen=new Set(), result=[], errors=[]
 rows.forEach((source,index) => {
  if(!Object.values(source).some(v => String(v ?? '').trim())) return
  try {
   const form={}
   for(const key of purchaseFields(type)) {
    const header=[key,...['en','fa','ps'].map(l => purchaseText(l)[key])].find(h => Object.hasOwn(source,h))
    form[key]=source[header] ?? ''
   }
   if(typeof form.purchase_date === 'number') form.purchase_date=new Date(Math.round((form.purchase_date-25569)*86400000)).toISOString().slice(0,10)
   for(const method of ['cash','sarafi','bank']) if(['en','fa','ps'].some(l => purchaseText(l)[method] === form.payment_method)) form.payment_method=method
   const row=purchasePayload(form,type,vendors), identifier=row.device_imei || row.sim_number
   if(identifier && seen.has(identifier)) throw new Error('duplicate')
   if(identifier) seen.add(identifier)
   result.push(row)
  } catch(e) {errors.push({row:index+2,key:['duplicate','PURCHASE_DEVICE_QUANTITY','PURCHASE_STOCK_QUANTITY'].includes(e.message)?e.message:'invalid'})}
 })
 return {rows:result,errors}
}
