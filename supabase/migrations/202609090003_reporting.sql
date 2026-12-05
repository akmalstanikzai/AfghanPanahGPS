begin;
create table public.generated_reports (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 report_type text not null check(report_type in ('today','installations','ministry','salary','inventory','branch','company','expenses')),
 filters jsonb not null default '{}'::jsonb,
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object'),
 created_at timestamptz not null default now()
);
alter table public.generated_reports enable row level security;
create policy "Read own reports" on public.generated_reports for select to authenticated using(owner_id=auth.uid());
create policy "Save own reports" on public.generated_reports for insert to authenticated with check(owner_id=auth.uid());
create index generated_reports_owner_date on public.generated_reports(owner_id,created_at desc);
notify pgrst, 'reload schema';
commit;
