import AccountSelect from '../../components/AccountSelect'
import { financeUi } from '../../lib/financeUi'
import React from 'react'
import { grossAmount, netAmount, paymentSummary } from '../../lib/contractFinance'

export default function ContractFinanceFields({ contract, setContract, readOnly, mode, records, savedSummary, language = 'en' }) {
  const money = value => Number(value || 0).toLocaleString() + ' ' + financeUi(language)('AFN')
  const f = financeUi(language)
  const summary = savedSummary || paymentSummary(contract, records)
  const change = (field, value) => setContract(previous => ({ ...previous, [field]: value }))
  const companyPays = contract.payment_responsibility === 'company'
  const net = netAmount(contract)
  const initial = !companyPays ? 0 : contract.payment_status_selection === 'Paid' ? net : Number(contract.initial_payment || 0)
  const received = mode === 'view' || mode === 'edit' ? summary.received : initial
  const status = grossAmount(contract) > 0 && received >= net ? 'Paid' : received > 0 ? 'Partial paid' : 'Unpaid'
  const selectedStatus = !companyPays ? status : mode === 'view' || mode === 'edit' ? status : contract.payment_status_selection || status
  const selectStatus = value => setContract(previous => ({ ...previous, payment_status_selection: value, initial_payment: value === 'Paid' ? netAmount(previous) : value === 'Unpaid' ? 0 : '' }))
  return <fieldset disabled={readOnly} className="my-5 rounded-xl border bg-white p-5 print:hidden">
    <h2 className="font-bold text-brand-navy">{f("Payment and discount")}</h2>
    <p className="mt-1 text-sm text-brand-slate">{f("For internal financial records only. The contract document keeps its original amount and wording.")}</p>
    <div className="mt-4 grid gap-4 sm:grid-cols-3">
      <label className="text-sm font-semibold">{f("Payment responsibility")}<select disabled={readOnly || (mode === 'edit' && summary.received > 0)} className="input mt-1" value={contract.payment_responsibility || 'assigned'} onChange={e => change('payment_responsibility', e.target.value)}><option value="assigned">{f("Assigned branch / technician")}</option><option value="company">{f("Transportation company pays")}</option></select></label>
      <label className="text-sm font-semibold">{f("Discount (AFN)")}<input type="number" min="0" step="0.01" max={grossAmount(contract)} className="input mt-1" value={contract.discount_amount ?? ''} onChange={e => change('discount_amount', e.target.value)} /></label>
      <label className="text-sm font-semibold">{f("Payment status")}<select className="input mt-1" disabled={readOnly || mode === 'edit' || !companyPays} value={selectedStatus} onChange={e => selectStatus(e.target.value)}><option value="Unpaid">{f("Unpaid")}</option><option value="Partial paid">{f("Partial paid")}</option><option value="Paid">{f("Paid")}</option></select></label>
      {companyPays && mode !== 'edit' && mode !== 'view' && <label className="text-sm font-semibold">{f("Amount received now (AFN)")}<input type="number" min="0" step="0.01" max={grossAmount(contract) > 0 ? net : undefined} className="input mt-1" value={selectedStatus === 'Paid' ? net : contract.initial_payment ?? ''} onChange={e => setContract(previous => ({ ...previous, initial_payment: e.target.value, payment_status_selection: net > 0 && Number(e.target.value) >= net ? 'Paid' : Number(e.target.value) > 0 ? 'Partial paid' : 'Unpaid' }))} /></label>}
    </div>
    {companyPays && mode !== 'view' && mode !== 'edit' && received>0 && <AccountSelect language={language} value={contract.payment_account_id} onChange={id=>change('payment_account_id',id)} disabled={readOnly}/>}
    {!companyPays && <p className="mt-3 text-sm text-brand-slate">{f('Branch and technician payments must be entered using Record payment in Finance. Saving a contract does not record money received.')}</p>}
    {companyPays && mode !== 'view' && mode !== 'edit' && selectedStatus === 'Partial paid' && <p className="mt-3 text-sm text-brand-slate">{f("Enter the amount received; it must be greater than zero and less than the amount after discount.")}</p>}
    {contract.payment_responsibility === 'company' && <p className="mt-3 text-sm">{f("Company")}: {contract.contract_data?.company_name || f('Select a transportation company in the contract form below.')}</p>}
    <div className="mt-4 flex flex-wrap gap-5 text-sm"><span>{f("Original amount")}: <b>{money(grossAmount(contract))}</b></span><span>{f("After discount")}: <b>{money(net)}</b></span><span>{f("Received")}: <b>{money(mode === 'view' || mode === 'edit' ? summary.received : initial)}</b></span><span>{f("Payment status")}: <b>{f(contract.finance_active === false ? 'Previous version' : selectedStatus)}</b></span></div>
    {mode === 'view' && <p className="mt-3 text-sm text-brand-slate">{f("Record further payments in Finance.")}</p>}
  </fieldset>
}
