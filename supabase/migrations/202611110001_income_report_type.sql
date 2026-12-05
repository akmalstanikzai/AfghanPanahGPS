begin;

alter table public.generated_reports
  drop constraint if exists generated_reports_report_type_check;

alter table public.generated_reports
  add constraint generated_reports_report_type_check
  check (report_type in ('today', 'installations', 'ministry', 'salary', 'inventory', 'branch', 'company', 'expenses', 'income'));

commit;
