export const stockFields = kind => ['received_on',...(kind==='device'?['device_model','device_brand','device_imei']:['sim_provider_name','sim_number']),'quantity']
export function stockPayload(form,kind,existing=[]) {
 const row={kind}
 if(kind==='device' && form.quantity!=null && String(form.quantity).trim()!=='' && Number(form.quantity)!==1)throw new Error('deviceQuantity')
 if(kind==='device')form={...form,quantity:1}
 for(const key of stockFields(kind)) {row[key]=String(form[key] ?? '').trim();if(!row[key])throw new Error('invalid')}
 row.quantity=Number(row.quantity)
 if(!['device','sim'].includes(kind)||!Number.isSafeInteger(row.quantity)||row.quantity<=0||!/^\d{4}-\d{2}-\d{2}$/.test(row.received_on)||!Number.isFinite(Date.parse(row.received_on))||new Date(row.received_on).toISOString().slice(0,10)!==row.received_on)throw new Error('invalid')
 if(kind==='device' && existing.some(r=>r.kind==='device'&&String(r.device_imei).trim()===row.device_imei))throw new Error('duplicateDevice')
 return row
}
export const stockKey = row => row.kind+':'+String(row.kind==='device'?row.device_imei:row.sim_number).trim()
export function stockBalances(stock,assignments,sales=[]) {
 const map=new Map()
 for(const row of stock){const key=stockKey(row),old=map.get(key);map.set(key,{...row,quantity:row.kind==='device'?1:Number(row.quantity)+(old?.quantity || 0),recordedQuantity:Number(row.quantity)+(old?.recordedQuantity || 0),assigned:0,sold:0})}
 for(const row of assignments){const key=stockKey(row);if(!map.has(key))map.set(key,{...row,quantity:0,assigned:0,sold:0});map.get(key).assigned+=Number(row.quantity)}
 for(const row of sales){const key=stockKey({...row,kind:'device'});if(!map.has(key))map.set(key,{...row,kind:'device',quantity:0,assigned:0,sold:0});map.get(key).sold+=Number(row.quantity)}
 return [...map.values()].map(row=>({...row,available:row.quantity-row.assigned-row.sold}))
}
