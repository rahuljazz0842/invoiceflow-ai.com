begin;
create table public.incident_counts (
  bucket timestamptz not null, source text not null, service text not null, kind text not null,
  occurrences bigint not null default 1, last_seen timestamptz not null default now(),
  primary key (bucket, source, service, kind)
);
alter table public.incident_counts enable row level security;
revoke all on public.incident_counts from public, anon, authenticated;
create policy incident_admin_read on public.incident_counts for select to authenticated using
(exists (select 1 from public.admin_members a where a.firebase_uid = auth.jwt()->>'sub' and a.enabled and a.role='super'));
-- Read through a restricted function because the admin membership table is private.
create function public.incident_overview() returns setof public.incident_counts
language plpgsql security definer set search_path = '' as $$
begin
 if not exists (select 1 from public.admin_members where firebase_uid=auth.jwt()->>'sub' and enabled and role='super') then
   raise exception 'Administrator access required';
 end if;
 return query select * from public.incident_counts where bucket >= date_trunc('hour',now())-interval '23 hours' order by last_seen desc;
end; $$;
create function public.report_incident(source_name text, service_name text, error_kind text) returns void
language plpgsql security definer set search_path = '' as $$
begin
 if source_name is null or source_name not in ('Website','Android','Backend') or
   (source_name='Backend' and auth.role() is distinct from 'service_role') or
   service_name not in ('runtime','database','authentication','storage','functions','admin-api','delete-account','gumroad-membership','provision-account','razorpay-billing','razorpay-setup','razorpay-webhook','send-invoice') or
   error_kind not in ('Network failure','Service failure','Unhandled error') then raise exception 'Invalid incident'; end if;
 insert into public.incident_counts(bucket,source,service,kind) values(date_trunc('hour',now()),source_name,service_name,error_kind)
 on conflict(bucket,source,service,kind) do update set occurrences=public.incident_counts.occurrences+1,last_seen=now();
end; $$;
revoke all on function public.incident_overview(),public.report_incident(text,text,text) from public,anon;
grant execute on function public.incident_overview() to authenticated;
grant execute on function public.report_incident(text,text,text) to authenticated,service_role;
commit;
