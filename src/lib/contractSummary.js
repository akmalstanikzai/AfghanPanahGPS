// Count saved records by their creation action, keeping edits separate from renewals.
export function summarizeContracts(records) {
  return records.reduce((counts, record) => {
    const data = record.contract_data || {};
    counts.total += 1;
    if (data.history_action === 'edit') counts.edited += 1;
    else if (data.history_action === 'renewal' || data.contract_type === 'renewal' || record.parent_contract_id) counts.extended += 1;
    else counts.new += 1;
    return counts;
  }, { total: 0, new: 0, extended: 0, edited: 0 });
}
