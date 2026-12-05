import { qrContractOptions } from '../../lib/contractQr'
import { qrText } from '../../lib/qrText'

export default function ContractQrField({ contract, setContract, references, language, readOnly, mode, parentId }) {
  const q = qrText(language)
  const codes = references.qrCodes || []
  const options = qrContractOptions(codes, references.qrAssignments || [], references.technicians || [], references.qrContracts || [], contract, { currentId: mode === 'renewal' ? null : contract.id, parentId })
  const selected = codes.find(code => code.id === contract.qr_code_id)
  return <label className="block text-sm font-semibold">{q.number}<select disabled={readOnly} value={contract.qr_code_id || ''} onChange={event => setContract(previous => ({ ...previous, qr_code_id: event.target.value || null }))} className="input mt-2 px-3"><option value="">{q.noContractQr}</option>{options.map(code => <option key={code.id} value={code.id}>{code.number}</option>)}{selected && !options.some(code => code.id === selected.id) && <option disabled value={selected.id}>{selected.number} · {q.unavailable}</option>}</select><span className="mt-2 block text-xs font-normal text-brand-slate">{q.contractQrHelp}</span></label>
}
