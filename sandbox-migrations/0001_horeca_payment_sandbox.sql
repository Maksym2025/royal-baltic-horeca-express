-- Empty, verified isolated Neon TEST database only. Never run via the normal migration runner.
begin;
do $$
begin
  if current_database() <> 'horeca_payment_sandbox' then
    raise exception 'P5 migration requires its dedicated empty Neon test database';
  end if;
  if to_regrole('horeca_payment_sandbox_app') is null then
    raise exception 'Create only the dedicated, unprivileged P5 application login before this migration';
  end if;
  if exists (
    select 1 from pg_roles where rolname = 'horeca_payment_sandbox_app'
    and (not rolcanlogin or rolsuper or rolcreaterole or rolcreatedb or rolreplication or rolbypassrls)
  ) or exists (
    select 1 from pg_auth_members m
    where m.member = to_regrole('horeca_payment_sandbox_app')
  ) then
    raise exception 'Unexpected P5 application privileges';
  end if;
end $$;

create schema horeca_payment_sandbox;
revoke all on schema horeca_payment_sandbox from public;

create table horeca_payment_sandbox.marker (
  scope text primary key check (scope = 'horeca_payment_sandbox_v1')
);
insert into horeca_payment_sandbox.marker values ('horeca_payment_sandbox_v1');

create table horeca_payment_sandbox.catalog (
  id text primary key,
  title text not null,
  box_label text not null,
  unit_amount integer not null check (unit_amount between 50 and 999999),
  stock integer not null check (stock >= 0),
  min_boxes integer not null check (min_boxes between 1 and 50)
);
insert into horeca_payment_sandbox.catalog values
  ('p5-zander','Sandre démo P5','1 carton / 20 kg',2400,4,2),
  ('p5-herring-last','Hareng démo P5','1 carton / 10 kg',1500,1,1),
  ('p5-pike-empty','Brochet démo P5','1 carton / 10 kg',1800,0,1);

create table horeca_payment_sandbox.delivery (
  id text primary key,
  label text not null,
  amount integer not null check (amount between 0 and 999999)
);
insert into horeca_payment_sandbox.delivery values
  ('warehouse-fixture','Retrait démo',0),
  ('cold-chain-fixture','Livraison frigorifique démo',500);

create table horeca_payment_sandbox.orders (
  attempt_id uuid primary key,
  owner_hash text not null check (owner_hash ~ '^[0-9a-f]{64}$'),
  request_hash text not null check (request_hash ~ '^[0-9a-f]{64}$'),
  lines jsonb not null check (jsonb_typeof(lines) = 'array'),
  delivery jsonb not null check (jsonb_typeof(delivery) = 'object'),
  total_amount integer not null check (total_amount between 50 and 99999999),
  currency text not null default 'eur' check (currency = 'eur'),
  status text not null default 'pending'
    check (status in ('pending','expired','paid','stock_unavailable','partially_refunded','refunded')),
  stripe_session text unique,
  stripe_payment text unique,
  checkout_url text,
  reserved boolean not null default false,
  refunded_amount integer not null default 0 check (refunded_amount >= 0 and refunded_amount <= total_amount),
  created_at timestamptz not null default clock_timestamp()
);
create index orders_owner_idx on horeca_payment_sandbox.orders(owner_hash, created_at);

create table horeca_payment_sandbox.events (
  provider_event_id text primary key,
  attempt_id uuid not null references horeca_payment_sandbox.orders,
  event_type text not null,
  recorded_at timestamptz not null default clock_timestamp()
);
create table horeca_payment_sandbox.financial_entries (
  entry_key text primary key,
  attempt_id uuid not null references horeca_payment_sandbox.orders,
  provider_event_id text not null references horeca_payment_sandbox.events,
  kind text not null check (kind in ('payment','refund')),
  amount integer not null check (amount > 0),
  currency text not null default 'eur' check (currency = 'eur'),
  recorded_at timestamptz not null default clock_timestamp()
);
-- Stripe can deliver a refund observation before the payment webhook. Keep
-- provider IDs privately in this isolated sandbox; only join matched attempts.
create table horeca_payment_sandbox.refund_events (
  provider_event_id text primary key,
  provider_refund_id text not null,
  stripe_payment text not null,
  amount integer not null check (amount between 1 and 99999999),
  currency text not null check (currency='eur'),
  status text not null check (status in ('pending','requires_action','succeeded','failed','canceled')),
  stripe_event_at bigint not null check (stripe_event_at > 0),
  recorded_at timestamptz not null default clock_timestamp()
);
create index refund_events_payment_idx on horeca_payment_sandbox.refund_events(stripe_payment, provider_refund_id, stripe_event_at);
revoke all on all tables in schema horeca_payment_sandbox from public;
grant usage on schema horeca_payment_sandbox to horeca_payment_sandbox_app;
grant select on all tables in schema horeca_payment_sandbox to horeca_payment_sandbox_app;
grant update (stock) on horeca_payment_sandbox.catalog to horeca_payment_sandbox_app;
grant insert (attempt_id, owner_hash, request_hash, lines, delivery, total_amount, currency)
on horeca_payment_sandbox.orders to horeca_payment_sandbox_app;
grant update (status, stripe_session, stripe_payment, checkout_url, reserved, refunded_amount)
on horeca_payment_sandbox.orders to horeca_payment_sandbox_app;
grant insert on horeca_payment_sandbox.events, horeca_payment_sandbox.financial_entries,
  horeca_payment_sandbox.refund_events to horeca_payment_sandbox_app;
commit;