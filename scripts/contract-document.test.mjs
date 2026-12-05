import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdir, unlink } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
test('only authorized document spacing and automatic-number form changes are present', async () => {
  for (const file of ['src/components/ContractDocument.tsx', 'src/data/defaultContract.ts', 'public/contract-template-pashto.pdf']) {
    let baseline = execFileSync('git', ['show', `HEAD:${file}`])
    if (file.endsWith('ContractDocument.tsx')) baseline = Buffer.from(baseline.toString().replace('className="p-1 text-[10px]"', 'className="px-2 py-2 text-[10px]"').replace('className="flex items-center justify-around gap-1 font-bold"', 'className="flex flex-col items-stretch gap-1 font-bold leading-relaxed"').replace('className="font-black border-r-2 border-black pr-1 font-mono text-xs"', 'className="font-black border-t border-black pt-1 font-mono text-xs"'))
    if (file.endsWith('ContractPage.jsx')) baseline = Buffer.from(baseline.toString().replace("${contract.contract_number || 'AP001076'}", '${contract.contract_number}').replace("onChange={(e) => updateContract('contract_number', e.target.value)}", 'readOnly'))
    if (file.endsWith('ContractDocument.tsx') && !baseline.toString().includes('import { serviceMonths }')) baseline = Buffer.from("import { serviceMonths } from '../lib/serviceMonths';\n" + baseline.toString().replace('مبلغ فیس خدمات ردیابی 12 ماه','مبلغ فیس خدمات ردیابی {serviceMonths(contract)} ماه'))
    if (file.endsWith('ContractDocument.tsx')) baseline = Buffer.from(baseline.toString().replace("{'FMC920'}","{d.device_type || ''}"))
    const current = await readFile(file)
    // Git normalizes text line endings on Windows.
    if (file.endsWith('.pdf')) assert.deepEqual(current, baseline)
    else assert.equal(current.toString().replace(/\r\n/g, '\n'), baseline.toString().replace(/\r\n/g, '\n'))
  }
})
test('internal discount and payment fields produce identical printable HTML', async () => {
  await mkdir('tmp', { recursive: true })
  const output = path.resolve('tmp/contract-document-test.mjs')
  await build({ entryPoints: ['src/components/ContractDocument.tsx'], outfile: output, bundle: true, platform: 'node', format: 'esm', packages: 'external', define: {'import.meta.env':'{}'}, define: { 'import.meta.env.BASE_URL': '"/"' } })
  const { ContractDocument } = await import(pathToFileURL(output).href)
  const contract = { contract_number: 'AP001', language: 'fa', contract_type: 'new', contract_data: { total_amount: 5400, total_amount_number: '5400', total_amount_words: 'Original amount', company_name: 'Company', owner_name: 'Owner' } }
  const sixMonthHtml=renderToStaticMarkup(React.createElement(ContractDocument,{contract:{...contract,contract_data:{...contract.contract_data,service_months:6}}}));assert.match(sixMonthHtml,/مبلغ فیس خدمات ردیابی 6 ماه/);
  const original = renderToStaticMarkup(React.createElement(ContractDocument, { contract }))
  for (const initial_payment of [0, 1000, 5000]) {
    const updated = { ...contract, payment_responsibility: 'company', transportation_company_id: 'co', discount_amount: 400, initial_payment }
    assert.equal(renderToStaticMarkup(React.createElement(ContractDocument, { contract: updated })), original)
  }
  await unlink(output)
})

test('blank contract keeps all statuses available and payment amount editable', async () => {
  const output = path.resolve('tmp/contract-finance-fields-test.mjs')
  await mkdir('tmp', { recursive: true })
  await build({ entryPoints: ['src/features/contracts/ContractFinanceFields.jsx'], outfile: output, bundle: true, platform: 'node', format: 'esm', packages: 'external', define: {'import.meta.env':'{}'} })
  try {
    const { default: Fields } = await import(pathToFileURL(output).href)
    for (const selection of [undefined, 'Paid', 'Partial paid', 'Unpaid']) {
      const contract = { contract_data: {}, payment_responsibility: 'company', discount_amount: 400, payment_status_selection: selection }
      const html = renderToStaticMarkup(React.createElement(Fields, { contract, setContract() {}, mode: 'new', records: [] }))
      assert.match(html, /<option value="Unpaid"(?: selected="")?>Unpaid/)
      assert.match(html, /<option value="Partial paid"(?: selected="")?>Partial paid/)
      const amountInput = html.match(/Amount received now \(AFN\)<input[^>]+>/)[0]
      assert.doesNotMatch(amountInput, /disabled|max="0"/)
      if (!selection) assert.match(html, /<option value="Unpaid" selected="">/)
    }
  } finally { await unlink(output) }
})

test('new form labels follow Dari and Pashto, and finance shows more than two records', async () => {
  const fieldsOutput = path.resolve('tmp/translated-finance-test.mjs'), listOutput = path.resolve('tmp/assigned-list-test.mjs')
  await build({ entryPoints: ['src/features/contracts/ContractFinanceFields.jsx'], outfile: fieldsOutput, bundle: true, platform: 'node', format: 'esm', packages: 'external', define: {'import.meta.env':'{}'} })
  await build({ entryPoints: ['src/features/finance/AssignedBalanceList.jsx'], outfile: listOutput, bundle: true, platform: 'node', format: 'esm', packages: 'external', define: {'import.meta.env':'{}'}, jsx: 'automatic' })
  try {
    const { default: Fields } = await import(pathToFileURL(fieldsOutput).href)
    const { default: List } = await import(pathToFileURL(listOutput).href)
    for (const [language, expected] of [['fa', 'وضعیت پرداخت'], ['ps', 'د تادیې حالت']]) {
      const html = renderToStaticMarkup(React.createElement(Fields, { contract: { contract_data: {} }, records: [], mode: 'new', language, setContract() {} }))
      assert.ok(html.includes(expected))
      assert.ok(!html.includes('Payment status'))
    }
    const groups = Array.from({ length: 4 }, (_, index) => ({ ownerId: String(index), ownerType: 'branch', ownerName: `Branch ${index}`, remaining: 100, contracts: Array.from({ length: 3 }, (_, row) => ({ contract: { id: `${index}-${row}`, contract_number: `AP${index}${row}` }, total: 100, received: 0, remaining: 100 })) }))
    const html = renderToStaticMarkup(React.createElement(List, { groups, onPayment() {} }))
    for (const group of groups) for (const row of group.contracts) assert.ok(html.includes(row.contract.contract_number))
  } finally { await unlink(fieldsOutput); await unlink(listOutput) }
})
