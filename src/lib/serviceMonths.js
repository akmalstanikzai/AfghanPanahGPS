export function serviceMonths(contract){
 const saved=Number(contract?.contract_data?.service_months)
 if(Number.isInteger(saved)&&saved>0)return saved
 const start=new Date(contract?.starts_on),end=new Date(contract?.expires_on)
 if(Number.isFinite(+start)&&Number.isFinite(+end)&&end>start){const months=(end.getUTCFullYear()-start.getUTCFullYear())*12+end.getUTCMonth()-start.getUTCMonth();if(months>0)return months}
 const term=Number(contract?.contract_term_months)
 return Number.isInteger(term)&&term>0?term:12
}
export function serviceFeeLabel(months,language='en'){
 return language==='fa'?`فیس خدمات ${months} ماهه`:language==='ps'?`د ${months} میاشتو د خدمت فیس`:`Service fee for ${months} months`
}
