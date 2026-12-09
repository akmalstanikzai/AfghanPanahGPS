begin;
-- R2 credentials and object keys are never exposed through the public Data API.
create table public.contract_attachments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  contract_id uuid not null references public.contracts(id) on delete restrict,
  category text not null check (category in ('driving_license','card','notebook','driver_picture','car_registration')),
  file_name text not null check (length(file_name) between 1 and 200),
  content_type text not null check (content_type in ('image/jpeg','image/png','image/webp','application/pdf')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  object_key text not null unique,
  created_at timestamptz not null default now(),
  check (object_key = 'contracts/' || owner_id::text || '/' || contract_id::text || '/' || id::text)
);
create index contract_attachments_contract_idx on public.contract_attachments(contract_id, created_at, id);
create index contract_attachments_owner_idx on public.contract_attachments(owner_id);
alter table public.contract_attachments enable row level security;
revoke all on public.contract_attachments from public, anon, authenticated;
grant select on public.contract_attachments to authenticated;
grant select, insert, delete on public.contract_attachments to service_role;
create policy "Owners read their contract attachments" on public.contract_attachments
  for select to authenticated using (owner_id = (select auth.uid()));
-- Only the backend may write; still enforce ownership at the database boundary.
create function public.validate_contract_attachment() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists(select 1 from public.contracts c where c.id=new.contract_id and c.owner_id=new.owner_id) then
    raise exception 'RELATED_RECORD_NOT_OWNED' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function public.validate_contract_attachment() from public, anon, authenticated;
create trigger validate_contract_attachment before insert or update on public.contract_attachments
  for each row execute function public.validate_contract_attachment();

-- Uses exactly the same term selection as the QR contract lookup. The service
-- signs the selected objects; anonymous callers cannot list storage keys.
grant usage on schema qr_private to service_role;
create function qr_private.contract_attachments(qr_number text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('contract_number', selected.contract_number, 'files',
    coalesce((select jsonb_agg(jsonb_build_object(
      'id',a.id,'category',a.category,'file_name',a.file_name,'content_type',a.content_type,
      'size_bytes',a.size_bytes,'object_key',a.object_key,'created_at',a.created_at
    ) order by a.created_at,a.id) from public.contract_attachments a
      where a.contract_id=selected.id and a.owner_id=selected.owner_id),'[]'::jsonb))
  from (
    select c.id,c.owner_id,c.contract_number from public.qr_codes q
      join public.contracts c on c.qr_code_id=q.id and c.owner_id=q.owner_id
    where qr_number ~ '^[1-9][0-9]{7}$' and q.number=qr_number and c.finance_active
    order by case when c.starts_on<=(now() at time zone 'Asia/Kabul')::date then 0 else 1 end,
      case when c.starts_on<=(now() at time zone 'Asia/Kabul')::date then c.starts_on end desc,
      case when c.starts_on>(now() at time zone 'Asia/Kabul')::date then c.starts_on end asc,
      c.created_at desc,c.id limit 1
  ) selected
$$;
revoke all on function qr_private.contract_attachments(text) from public,anon,authenticated;
grant execute on function qr_private.contract_attachments(text) to service_role;
create function public.lookup_qr_attachments(qr_number text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select qr_private.contract_attachments(qr_number)
$$;
revoke all on function public.lookup_qr_attachments(text) from public,anon,authenticated;
grant execute on function public.lookup_qr_attachments(text) to service_role;
notify pgrst,'reload schema';
commit;
