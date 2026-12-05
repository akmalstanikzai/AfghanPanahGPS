import {netAmount} from './contractFinance.js'
import {serviceMonths} from './serviceMonths.js'
export function branchCommission(branch, contract) {
 const renewal=contract.contract_operation==='update'||['renewal','extension'].includes(contract.contract_data?.contract_type)||contract.contract_data?.history_action==='renewal'
 const months=serviceMonths(contract)
 const key=(renewal?'update':'install')+(months===12?'_one_year':'_six_month')
 if(contract.finance_active===false)return 0
 const amount=branch[key+'_amount']
 return Math.round((amount!=null?Number(amount):netAmount(contract)*Number(branch[key+'_percentage']||0)/100)*100)/100
}
