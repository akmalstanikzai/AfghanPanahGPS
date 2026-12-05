begin;
grant update (report_type, filters, snapshot) on public.generated_reports to authenticated;
drop policy if exists "Update own reports" on public.generated_reports;
create policy "Update own reports" on public.generated_reports
 for update to authenticated
 using (owner_id = auth.uid())
 with check (owner_id = auth.uid());
notify pgrst, 'reload schema';
commit;
