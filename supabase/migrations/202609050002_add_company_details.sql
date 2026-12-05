-- Run after 202609050001_initial_gps_management.sql for existing projects.
alter table public.transportation_companies
  add column if not exists company_owner text,
  add column if not exists phone_number text,
  add column if not exists address text;

-- Legacy rows can remain visible; all newly created companies are validated by
-- the application and must include these three fields.
create index if not exists transportation_companies_phone_number_idx
  on public.transportation_companies(phone_number);

notify pgrst, 'reload schema';
