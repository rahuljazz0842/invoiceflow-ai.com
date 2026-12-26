begin;
create extension if not exists pg_net;
create extension if not exists supabase_vault;

create function public.queue_incident_whatsapp() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  config jsonb;
begin
  select jsonb_object_agg(name, decrypted_secret) into config
  from vault.decrypted_secrets where name in
    ('incident_wa_token','incident_wa_sender','incident_wa_recipient','incident_wa_template');

  if coalesce(config->>'incident_wa_token','') = ''
    or coalesce(config->>'incident_wa_sender','') !~ '^[0-9]+$'
    or coalesce(config->>'incident_wa_recipient','') !~ '^[1-9][0-9]{6,14}$'
    or coalesce(config->>'incident_wa_template','') !~ '^[a-z0-9_]+$' then
    return new;
  end if;

  perform net.http_post(
    url := 'https://graph.facebook.com/v27.0/' || (config->>'incident_wa_sender') || '/messages',
    headers := jsonb_build_object('Authorization','Bearer ' || (config->>'incident_wa_token'),'Content-Type','application/json'),
    body := jsonb_build_object('messaging_product','whatsapp','to',config->>'incident_wa_recipient','type','template',
      'template',jsonb_build_object('name',config->>'incident_wa_template','language',jsonb_build_object('code','en_US'),
        'components',jsonb_build_array(jsonb_build_object('type','body','parameters',jsonb_build_array(
          jsonb_build_object('type','text','text',new.source),
          jsonb_build_object('type','text','text',new.service),
          jsonb_build_object('type','text','text',new.kind),
          jsonb_build_object('type','text','text',new.location)
        )))))
  );
  return new;
exception when others then
  raise warning 'InvoiceFlow WhatsApp alert could not be queued';
  return new;
end;
$$;
revoke all on function public.queue_incident_whatsapp() from public, anon, authenticated;
create trigger incident_whatsapp_after_insert after insert on public.incident_counts
for each row execute function public.queue_incident_whatsapp();
commit;
