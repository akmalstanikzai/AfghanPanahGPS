begin;

alter table public.expenses add column if not exists category text;

update public.expenses set category = 'Miscellaneous Expenses'
where category is null or btrim(category) = '';

alter table public.expenses
  alter column category set default 'Miscellaneous Expenses',
  alter column category set not null;

alter table public.expenses drop constraint if exists expenses_category_check;
alter table public.expenses add constraint expenses_category_check check (category in (
  'Salaries & Wages', 'Office Rent', 'Utilities', 'Internet & Communication',
  'Transportation', 'Fuel', 'Office Supplies', 'Equipment & Maintenance',
  'Software & Subscriptions', 'Marketing & Advertising', 'Travel & Accommodation',
  'Meals & Hospitality', 'Government Fees & Taxes', 'Bank & Transfer Fees',
  'Vehicle Expenses', 'Technical / Installation Expenses', 'Inventory / Purchases',
  'Professional Services', 'Training & Development', 'Miscellaneous Expenses'
));

create index if not exists expenses_owner_category_date_idx
  on public.expenses(owner_id, category, expense_date desc);

notify pgrst, 'reload schema';
commit;
