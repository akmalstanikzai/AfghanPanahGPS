// IMEI is the device identity; model names are never inferred from a template default.
export function withInventoryDevice(contract,devices=[]){
 const data=contract.contract_data||{},imei=String(data.imei||'').trim();
 const matches=devices.filter(d=>d.kind==='device'&&String(d.device_imei||'').trim()===imei&&(!contract.owner_id||!d.owner_id||contract.owner_id===d.owner_id));
 const match=imei&&matches.length===1&&String(matches[0].device_model||'').trim()?matches[0]:null;
 const verified=imei&&data.device_model_imei===imei&&data.device_inventory_id;
 const model=match?String(match.device_model).trim():verified&&matches.length===0?data.device_type||'':'';
 return {...contract,contract_data:{...data,device_type:model,device_inventory_id:match?.id||(verified?data.device_inventory_id:null),device_model_imei:model?imei:null}};
}
