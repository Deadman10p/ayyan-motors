-- Deploy the server with SUPABASE_SECRET_KEY (never VITE_*) before applying.
-- Review existing administrators, sessions and approvals before the first sale.
begin;
set local lock_timeout = '3s';
-- Earlier deployments may only have the timestamp column. Guarantee that
-- every update, including two writes in one transaction, advances the version.
create function public.advance_auction_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end $$;
revoke execute on function public.advance_auction_version() from public, anon, authenticated;
drop trigger if exists handle_app_state_updated on public.app_state;
create trigger handle_app_state_updated before update on public.app_state
  for each row execute function public.advance_auction_version();

drop policy if exists "Anyone can read app_state" on public.app_state;
drop policy if exists "Anyone can insert app_state" on public.app_state;
drop policy if exists "Anyone can update app_state" on public.app_state;
revoke all on public.app_state from public, anon, authenticated;
grant select, insert, update on public.app_state to service_role;

create table public.auction_bids (
  lot_id text not null, seq integer not null check (seq > 0),
  bidder text not null, request_key text not null, amount_minor bigint not null check (amount_minor > 0),
  placed_at timestamptz not null, primary key (lot_id, seq), unique (bidder, request_key)
);
create table public.auction_events (
  id uuid primary key default gen_random_uuid(), recorded_at timestamptz not null default clock_timestamp(),
  event jsonb not null
);
alter table public.auction_bids enable row level security;
alter table public.auction_events enable row level security;
revoke all on public.auction_bids, public.auction_events from public, anon, authenticated, service_role;
grant select, insert on public.auction_bids, public.auction_events to service_role;

-- One consistent view of account, approval, sale and any previous receipt.
-- No vehicle catalogue, unrelated sessions or historical ledger sent to the API.
create function public.auction_snapshot(token text, request_key_in text)
returns jsonb language sql security invoker set search_path = '' as $$
  select jsonb_build_object(
    'version', updated_at, 'time', floor(extract(epoch from clock_timestamp())*1000),
    'state', jsonb_build_object(
      'users', (select jsonb_agg(u) from jsonb_array_elements(data->'users') u
                where u->>'id' = s->>'userId' or u->>'role' = 'admin'),
      'sessions', jsonb_build_array(s), 'sale', data->'sale', 'auctions', data->'auctions',
      'applications', coalesce((select jsonb_agg(a order by n) from jsonb_array_elements(data->'applications')
        with ordinality as apps(a,n) where a->>'userId' = s->>'userId' and a->>'kind' = 'auction'),'[]'),
      'auctionBids', coalesce((select jsonb_agg(jsonb_build_object('key', request_key,'userId',bidder,
        'lotId',lot_id,'sequence',seq,'amountMinor',amount_minor)) from public.auction_bids
        where bidder = s->>'userId' and request_key = request_key_in),'[]')
    )
  ) from public.app_state cross join lateral jsonb_array_elements(data->'sessions') s
    where id='current' and s->>'tokenHash'=token limit 1
$$;

-- Compare under lock. Any competing admin edit, revocation, close or bid forces
-- the server to re-read and re-run all rules. Never commit across a time boundary.
create function public.auction_commit(expected timestamptz, sampled bigint, lots jsonb, room jsonb, events jsonb, bid jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  old_state jsonb;
  v timestamptz;
  t bigint;
  a jsonb;
  deadline bigint;
  topic text;
begin
  select data, updated_at into strict old_state, v from public.app_state where id='current' for update;
  t := floor(extract(epoch from clock_timestamp())*1000);
  if v is distinct from expected or t - sampled > 10000 then return false; end if;
  for a in select value from jsonb_array_elements(old_state->'auctions') loop
    if a->>'saleId' = old_state#>>'{sale,id}' or a->>'lifecycle' = 'scheduled' then
      deadline := floor(extract(epoch from (a->>'closesAt')::timestamptz)*1000);
      if deadline > sampled and deadline <= t then return false; end if;
      if bid is not null and a->>'id'=bid->>'lotId' and
         (deadline <= t or (deadline-120000 > sampled and deadline-120000 <= t)) then return false; end if;
    end if;
  end loop;
  if bid is not null then
    insert into public.auction_bids values (bid->>'lotId',(bid->>'sequence')::int,
      bid->>'userId',bid->>'key',(bid->>'amountMinor')::bigint,(bid->>'at')::timestamptz);
  end if;
  insert into public.auction_events(event) select value from jsonb_array_elements(events);
  update public.app_state set data = old_state || jsonb_build_object('auctions',lots,'sale',room)
    where id='current';
  topic := coalesce(old_state#>>'{sale,id}', room->>'id');
  if topic is not null then
    -- Only a wake-up signal. Clients must re-authenticate to fetch a snapshot.
    perform realtime.send('{}'::jsonb,'refresh','auction-' || topic,false);
  end if;
  return true;
end $$;
revoke execute on function public.auction_snapshot(text,text), public.auction_commit(timestamptz,bigint,jsonb,jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.auction_snapshot(text,text), public.auction_commit(timestamptz,bigint,jsonb,jsonb,jsonb,jsonb) to service_role;
-- Fail closed if privilege inheritance or project-specific roles defeat isolation.
do $$
begin
  if has_table_privilege('anon','public.app_state','SELECT,INSERT,UPDATE,DELETE')
     or has_table_privilege('authenticated','public.app_state','SELECT,INSERT,UPDATE,DELETE')
     or has_table_privilege('service_role','public.auction_bids','UPDATE,DELETE')
     or has_function_privilege('anon','public.auction_snapshot(text,text)','EXECUTE')
     or has_function_privilege('authenticated','public.auction_commit(timestamptz,bigint,jsonb,jsonb,jsonb,jsonb)','EXECUTE')
  then raise exception 'Auction privileges are unsafe'; end if;
end $$;
commit;
