export const expenseCategories = [
  'Salaries & Wages', 'Office Rent', 'Utilities', 'Internet & Communication',
  'Transportation', 'Fuel', 'Office Supplies', 'Equipment & Maintenance',
  'Software & Subscriptions', 'Marketing & Advertising', 'Travel & Accommodation',
  'Meals & Hospitality', 'Government Fees & Taxes', 'Bank & Transfer Fees',
  'Vehicle Expenses', 'Technical / Installation Expenses', 'Inventory / Purchases',
  'Professional Services', 'Training & Development', 'Miscellaneous Expenses'
]

export const defaultExpenseCategory = 'Miscellaneous Expenses'

export function validExpenseCategories(values) {
  return Array.isArray(values) && values.every(value => expenseCategories.includes(value))
}
