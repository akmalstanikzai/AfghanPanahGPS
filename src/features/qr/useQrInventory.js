import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { allRows } from '../../lib/allRows'
import { generateQrNumbers, publicQrUrl, qrInventory } from '../../lib/qrCodes'

export default function useQrInventory() {
  const request = useRef(0)
  const [records, setRecords] = useState({ codes: [], assignments: [], technicians: [], contracts: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const load = useCallback(async () => {
    const current = ++request.current
    setLoading(true)
    setError(null)
    try {
      if (!supabase) throw new Error('Connect Supabase to manage QR codes.')
      const results = await Promise.all(['qr_codes', 'technician_qr_assignments', 'technicians', 'contracts'].map(table => allRows(supabase.from(table).select(table === 'contracts' ? 'id,contract_number,qr_code_id,starts_on,finance_active' : '*'))))
      const failed = results.find(result => result.error)
      if (failed) throw failed.error
      if (current !== request.current) return
      setRecords({ codes: results[0].data, assignments: results[1].data, technicians: results[2].data, contracts: results[3].data })
    } catch (failure) { if (current === request.current) setError(failure) }
    finally { if (current === request.current) setLoading(false) }
  }, [])
  useEffect(() => {
    load()
    window.addEventListener('focus', load)
    return () => { request.current++; window.removeEventListener('focus', load) }
  }, [load])
  const codes = useMemo(() => qrInventory(records.codes, records.assignments, records.technicians, records.contracts).sort((a, b) => b.created_at.localeCompare(a.created_at) || a.number.localeCompare(b.number)), [records])
  const available = useMemo(() => codes.filter(code => !code.assignment && !code.contract), [codes])

  async function generate(count) {
    // The unique database constraint is authoritative across concurrent sessions.
    for (let attempt = 0; attempt < 3; attempt++) {
      const rows = generateQrNumbers(records.codes.map(code => code.number), count).map(number => ({ number, url: publicQrUrl(number) }))
      const { data, error } = await supabase.from('qr_codes').insert(rows).select('*')
      if (error?.code === '23505') continue
      if (error) throw error
      ++request.current
      setLoading(false)
      setRecords(previous => ({ ...previous, codes: [...data, ...previous.codes] }))
      return
    }
    throw new Error('Could not generate unique QR numbers. Please try again.')
  }
  async function assign(technicianId, codeIds, date) {
    if (!technicianId || !codeIds.length) throw new Error('Select a technician and at least one QR code.')
    const { error } = await supabase.from('technician_qr_assignments').insert(codeIds.map(qr_code_id => ({ qr_code_id, technician_id: technicianId, assigned_on: date })))
    if (error) throw error
    await load()
  }
  async function returnCode(assignmentId, date) {
    const { data, error } = await supabase.from('technician_qr_assignments').update({ returned_on: date }).eq('id', assignmentId).is('returned_on', null).select('id')
    if (error) throw error
    if (!data?.length) throw new Error('This assignment has changed. Refresh and try again.')
    await load()
  }
  return { ...records, codes, available, loading, error, load, generate, assign, returnCode }
}
