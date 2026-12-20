begin;
-- Only the account, message ID and time are needed for the rolling budget.
create table if not exists public.bokbok_chat_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id,request_id)
);
alter table public.bokbok_chat_usage enable row level security;
revoke all on public.bokbok_chat_usage from public, anon, authenticated;

create or replace function public.bokbok_chat_claim(request_id text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  total int;
  mine int;
begin
  if who is null or auth.role() is distinct from 'authenticated'
    or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false'
    or $1 is null or $1 !~ '^[a-zA-Z0-9.-]{10,64}$' then
    return false;
  end if;
  -- Serialize the check and insert across devices and server instances.
  perform pg_catalog.pg_advisory_xact_lock(725318, 1);
  delete from public.bokbok_chat_usage where sent_at < now() - interval '24 hours';
  select count(*), count(*) filter(where user_id=who) into total,mine
    from public.bokbok_chat_usage;
  if total >= 10 or mine >= 3 then return false; end if;
  insert into public.bokbok_chat_usage(user_id,request_id) values(who,$1)
    on conflict do nothing;
  return found;
end;
$$;
revoke all on function public.bokbok_chat_claim(text) from public,anon;
grant execute on function public.bokbok_chat_claim(text) to authenticated;
commit;
select has_function_privilege('authenticated','public.bokbok_chat_claim(text)','execute') as signed_in,
       has_function_privilege('anon','public.bokbok_chat_claim(text)','execute') as guest,
       has_table_privilege('authenticated','public.bokbok_chat_usage','select') as direct_read;
