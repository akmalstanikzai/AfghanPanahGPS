-- Link technicians to a branch, or leave branch_id null for main-office technicians.
alter table public.technicians add column if not exists branch_id uuid references public.branches(id) on delete set null;
create index if not exists technicians_branch_id_idx on public.technicians(branch_id);
notify pgrst, 'reload schema';