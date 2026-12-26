begin;
alter table public.incident_counts add column location text not null default 'Unavailable',
  add column status_code integer not null default 0;
alter table public.incident_counts drop constraint incident_counts_pkey,
  add primary key(bucket,source,service,kind,location,status_code);
create function public.report_incident(source_name text, service_name text, error_kind text, page_name text, http_status integer)
returns void language plpgsql security definer set search_path = '' as $$
declare safe_place text; safe_status integer;
begin
 if source_name is distinct from 'Website' or service_name is null or service_name not in ('runtime','database','authentication','storage','functions')
 or error_kind is null or error_kind not in ('Network failure','Service failure','Unhandled error') then raise exception 'Invalid incident'; end if;
 safe_place := case when page_name in ('dashboard','public','invoices','clients','payments','expenses','recovery','analytics','exports','search','notifications','announcements','settings','membership','admin','reminder-settings','help') then page_name else 'Other page' end;
 safe_status := case when http_status between 500 and 599 then http_status else 0 end;
 insert into public.incident_counts(bucket,source,service,kind,location,status_code)
 values(date_trunc('hour',now()),source_name,service_name,error_kind,safe_place,safe_status)
 on conflict(bucket,source,service,kind,location,status_code)
 do update set occurrences=public.incident_counts.occurrences+1,last_seen=now();
end; $$;
-- Keep the existing Android and backend reporters compatible with the new key.
create or replace function public.report_incident(source_name text, service_name text, error_kind text) returns void
language plpgsql security definer set search_path = '' as $$
begin
 if source_name is null or source_name not in ('Website','Android','Backend') or
   (source_name='Backend' and auth.role() is distinct from 'service_role') or
   service_name is null or service_name not in ('runtime','database','authentication','storage','functions','admin-api','delete-account','gumroad-membership','provision-account','razorpay-billing','razorpay-setup','razorpay-webhook','send-invoice') or
   error_kind is null or error_kind not in ('Network failure','Service failure','Unhandled error') then raise exception 'Invalid incident'; end if;
 insert into public.incident_counts(bucket,source,service,kind) values(date_trunc('hour',now()),source_name,service_name,error_kind)
 on conflict(bucket,source,service,kind,location,status_code)
 do update set occurrences=public.incident_counts.occurrences+1,last_seen=now();
end; $$;
revoke all on function public.report_incident(text,text,text,text,integer) from public,anon;
grant execute on function public.report_incident(text,text,text,text,integer) to authenticated;
commit;
