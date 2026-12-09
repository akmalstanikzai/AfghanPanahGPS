import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { pathToFileURL } from 'node:url'
import { unlink, mkdir } from 'node:fs/promises'
import path from 'node:path'

test('new and saved contracts expose five upload placeholders after the final form fields, outside printing', async () => {
  await mkdir('tmp', { recursive: true })
  const output = path.resolve('tmp/contract-attachment-form-test.mjs')
  await build({
    stdin: { contents: "export {default as Attachments} from './src/features/contracts/ContractAttachments.jsx'; export {default as Page, INITIAL_CONTRACT} from './src/features/contracts/ContractPage.jsx'", resolveDir: process.cwd() },
    outfile: output, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', define: { 'import.meta.env': '{}' },
  })
  try {
    const { Attachments, Page, INITIAL_CONTRACT } = await import(pathToFileURL(output).href)
    for (const contractId of [undefined, '22222222-2222-4222-8222-222222222222']) {
      const panel = React.createElement(Attachments, { contractId, language: 'en' })
      const markup = renderToStaticMarkup(panel)
      assert.equal((markup.match(/type="file"/g) || []).length, 5)
      for (const label of ['Driving license', 'Card', 'Notebook', 'Driver’s picture', 'Car registration']) assert.ok(markup.includes(label), label)
      assert.ok(markup.includes('Choose a file'))
      if (!contractId) assert.ok(markup.includes('They will upload when you save the contract.'))
      const html = renderToStaticMarkup(React.createElement(Page, { contract: INITIAL_CONTRACT, setContract() {}, uiLanguage: 'en', attachmentField: panel }))
      const attachmentIndex = html.indexOf('class="contract-attachments')
      const printableIndex = html.indexOf('id="contract-printable-document"')
      assert.ok(attachmentIndex > html.lastIndexOf('</fieldset>'))
      assert.ok(printableIndex > attachmentIndex)
      assert.ok(!html.slice(printableIndex).includes('type="file"'))
    }
  } finally { await unlink(output) }
})
