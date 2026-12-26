begin;
create extension if not exists pg_net;
create extension if not exists supabase_vault;

create or replace function public.queue_incident_telegram() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  config jsonb;
  message text;
  incident jsonb := to_jsonb(new);
begin
  select jsonb_object_agg(name, decrypted_secret) into config
  from vault.decrypted_secrets
  where name in ('incident_tg_token', 'incident_tg_chat_id');

  if coalesce(config->>'incident_tg_token', '') !~ '^[0-9]+:[A-Za-z0-9_-]+$'
    or coalesce(config->>'incident_tg_chat_id', '') !~ '^[1-9][0-9]{0,15}$' then
    return new;
  end if;

  message := format(E'InvoiceFlow incident\nSource: %s\nService: %s\nError: %s',
    new.source, new.service, new.kind);
  if nullif(incident->>'location', 'Unavailable') is not null then
    message := message || format(E'\nWhere: %s', incident->>'location');
  end if;
  if coalesce(incident->>'status_code', '0') <> '0' then
    message := message || format(E'\nHTTP status: %s', incident->>'status_code');
  end if;

  perform net.http_post(
    url := 'https://api.telegram.org/bot' || (config->>'incident_tg_token') || '/sendMessage',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('chat_id', config->>'incident_tg_chat_id', 'text', message)
  );
  return new;
exception when others then
  raise warning 'InvoiceFlow Telegram alert could not be queued';
  return new;
end;
$$;

revoke all on function public.queue_incident_telegram() from public, anon, authenticated;
drop trigger if exists incident_whatsapp_after_insert on public.incident_counts;
drop trigger if exists incident_telegram_after_insert on public.incident_counts;
create trigger incident_telegram_after_insert after insert on public.incident_counts
for each row execute function public.queue_incident_telegram();
commit;
