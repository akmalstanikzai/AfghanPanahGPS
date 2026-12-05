-- Saved QR stock and technician allocation. Run after the existing migrations.
begin;

create table public.qr_codes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  number text not null unique check (number ~ '^[1-9][0-9]{7}$'),
  url text not null check (length(url) <= 2048),
  created_at timestamptz not null default now(),
  constraint qr_url_matches_number check (url ~ ('^https?://[^/?#[:space:]]+/scan/' || number || '$'))
);
create index qr_codes_owner_idx on public.qr_codes(owner_id);
alter table public.qr_codes enable row level security;
create policy "Owners read QR codes" on public.qr_codes for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "Owners create QR codes" on public.qr_codes for insert to authenticated
  with check (owner_id = (select auth.uid()));
revoke all on public.qr_codes from public, anon, authenticated;
grant select on public.qr_codes to authenticated;
grant insert (number, url) on public.qr_codes to authenticated;

create table public.technician_qr_assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  qr_code_id uuid not null references public.qr_codes(id) on delete cascade,
  technician_id uuid not null references public.technicians(id) on delete cascade,
  assigned_on date not null default ((now() at time zone 'Asia/Kabul')::date),
  returned_on date,
  created_at timestamptz not null default now(),
  check (returned_on is null or returned_on >= assigned_on)
);
-- The unique partial index also prevents races between concurrent assignments.
create unique index technician_qr_one_active_idx on public.technician_qr_assignments(qr_code_id) where returned_on is null;
create index technician_qr_owner_idx on public.technician_qr_assignments(owner_id);
create index technician_qr_technician_idx on public.technician_qr_assignments(technician_id);
create index technician_qr_code_idx on public.technician_qr_assignments(qr_code_id);
alter table public.technician_qr_assignments enable row level security;
create policy "Owners read QR assignments" on public.technician_qr_assignments for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "Owners create QR assignments" on public.technician_qr_assignments for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Owners return QR assignments" on public.technician_qr_assignments for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.technician_qr_assignments from public, anon, authenticated;
grant select on public.technician_qr_assignments to authenticated;
grant insert (qr_code_id, technician_id, assigned_on) on public.technician_qr_assignments to authenticated;
grant update (returned_on) on public.technician_qr_assignments to authenticated;

create function public.validate_qr_assignment() returns trigger
language plpgsql security invoker set search_path = pg_catalog, public as $$
declare today date := (now() at time zone 'Asia/Kabul')::date; technician_status text;
begin
  if tg_op = 'UPDATE' then
    -- Allocation details and return history are immutable; reassign via a new row.
    if (new.id,new.owner_id,new.qr_code_id,new.technician_id,new.assigned_on,new.created_at)
       is distinct from (old.id,old.owner_id,old.qr_code_id,old.technician_id,old.assigned_on,old.created_at)
       or old.returned_on is not null then
      raise exception 'QR_ASSIGNMENT_IMMUTABLE' using errcode = '23514';
    end if;
    if new.returned_on is null or new.returned_on < new.assigned_on or new.returned_on > today then
      raise exception 'QR_DATE_INVALID' using errcode = '23514';
    end if;
    return new;
  end if;
  if new.assigned_on > today or new.returned_on is not null then
    raise exception 'QR_DATE_INVALID' using errcode = '23514';
  end if;
  if not exists (select 1 from public.qr_codes where id = new.qr_code_id and owner_id = new.owner_id) then
    raise exception 'RELATED_RECORD_NOT_OWNED' using errcode = '23514';
  end if;
  select status into technician_status from public.technicians
    where id = new.technician_id and owner_id = new.owner_id for share;
  if not found or technician_status <> 'active' then
    raise exception 'QR_TECHNICIAN_UNAVAILABLE' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function public.validate_qr_assignment() from public, anon, authenticated;
create trigger validate_qr_assignment before insert or update on public.technician_qr_assignments
  for each row execute function public.validate_qr_assignment();

-- Public scanning still displays only the number encoded in the URL.
-- No anonymous access to QR inventory, staff details, or assignment history.
notify pgrst, 'reload schema';
commit;
