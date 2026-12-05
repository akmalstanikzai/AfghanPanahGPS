export const isStockInstallation=c=>c.finance_active!==false&&c.contract_operation!=='update'&&!['renewal','extension'].includes(c.contract_data?.contract_type)&&c.contract_data?.history_action!=='renewal'
export function installationCount(contracts,ownerType,ownerId,kind,identifier){return contracts.filter(isStockInstallation).filter(c=>(ownerType==='branch'?c.branch_id===ownerId:c.technician_id===ownerId)&&String(c.contract_data?.[kind==='device'?'imei':'sim_number']||'').trim()&&(identifier===undefined||String(c.contract_data?.[kind==='device'?'imei':'sim_number']||'').trim()===String(identifier).trim())).length}
export function assignmentBalances(assignments,contracts){const groups=new Map();for(const row of assignments){const ownerId=row.ownerType==='technician'?row.technician_id:row.branch_id;const identifier=String(row.kind==='device'?row.device_imei:row.sim_number).trim();const key=[row.ownerType,ownerId,row.kind,identifier].join(':');const previous=groups.get(key);groups.set(key,{...row,quantity:Number(row.quantity)+(previous?.quantity||0),installed:installationCount(contracts,row.ownerType,ownerId,row.kind,identifier)})}return [...groups.values()].map(row=>({...row,available:row.quantity-row.installed}))}

export function holderStock(devices, sims, contracts, ownerType, ownerId) {
  const belongs = c => ownerType === 'branch' ? c.branch_id === ownerId : c.technician_id === ownerId;
  const installations = contracts.filter(isStockInstallation).filter(belongs);
  const assignments = [ ...devices.map(r=>({...r,kind:'device'})), ...sims.map(r=>({...r,kind:'sim'})) ]
    .filter(r=>r[`${ownerType}_id`]===ownerId).map(r=>({...r,ownerType}));
  const rows = assignmentBalances(assignments,contracts).map(row=>({ ...row,
    identifier:String(row.kind==='device'?row.device_imei:row.sim_number).trim(),
    contracts:installations.filter(c=>String(c.contract_data?.[row.kind==='device'?'imei':'sim_number']||'').trim()===String(row.kind==='device'?row.device_imei:row.sim_number).trim())
  }));
  const unmatched = installations.flatMap(c=>['device','sim'].flatMap(kind=>{
    const identifier=String(c.contract_data?.[kind==='device'?'imei':'sim_number']||'').trim();
    return identifier&&!rows.some(r=>r.kind===kind&&r.identifier===identifier)?[{kind,identifier,contract:c}]:[];
  }));
  const totals = kind => rows.filter(r=>r.kind===kind).reduce((sum,r)=>({assigned:sum.assigned+r.quantity,installed:sum.installed+r.installed,available:sum.available+r.available}),{assigned:0,installed:0,available:0});
  return {rows,unmatched,device:totals('device'),sim:totals('sim')};
}
