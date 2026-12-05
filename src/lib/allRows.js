// Supabase limits responses to 1,000 rows by default. Ledger totals need every row.
export async function allRows(query) {
  const rows = []
  try {
    query = query.order('id')
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await query.range(offset, offset + 999)
      if (error) return { data: null, error }
      rows.push(...data)
      if (data.length < 1000) return { data: rows, error: null }
    }
  } catch (error) { return { data: null, error } }
}
