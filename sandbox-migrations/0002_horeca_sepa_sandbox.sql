-- Additive upgrade for the isolated P5 sandbox only. Never apply to regular CRM/store DB.
begin;
do $$
begin
  if current_database() <> 'horeca_payment_sandbox' or not exists
    (select 1 from horeca_payment_sandbox.marker where scope='horeca_payment_sandbox_v1') then
    raise exception 'P5 SEPA requires the dedicated empty-start Neon test database';
  end if;
end $$;

alter table horeca_payment_sandbox.orders
  add column payment_method text not null default 'stripe_card' check (payment_method in ('stripe_card','sepa_invoice')),
  add column invoice_reference text unique check (invoice_reference ~ '^RB-P5-[A-F0-9]{32}$'),
  add column received_amount bigint not null default 0 check (received_amount between 0 and 999999999999),
  drop constraint orders_status_check,
  add constraint orders_status_check check (status in (
    'pending','expired','paid','stock_unavailable','partially_refunded','refunded',
    'awaiting_bank_transfer','partially_paid','bank_reconciliation')),
  add constraint orders_payment_method_consistent check (
    (payment_method='stripe_card' and invoice_reference is null and received_amount=0 and
      status not in ('awaiting_bank_transfer','partially_paid','bank_reconciliation'))
    or
    (payment_method='sepa_invoice' and invoice_reference is not null and
      stripe_session is null and stripe_payment is null and checkout_url is null and refunded_amount=0 and
      status in ('awaiting_bank_transfer','partially_paid','bank_reconciliation','paid','stock_unavailable'))
  );

create table horeca_payment_sandbox.bank_credits (
  provider_transaction_id uuid not null,
  provider_leg_id uuid not null,
  receiving_account_id uuid not null,
  attempt_id uuid not null references horeca_payment_sandbox.orders,
  amount integer not null check (amount between 1 and 99999999),
  currency text not null default 'eur' check (currency='eur'),
  state text not null default 'credited' check (state in ('credited','reverted')),
  recorded_at timestamptz not null default clock_timestamp(),
  reverted_at timestamptz,
  primary key(provider_transaction_id,provider_leg_id),
  check ((state='reverted') = (reverted_at is not null))
);
create index bank_credit_attempt_idx on horeca_payment_sandbox.bank_credits(attempt_id);
create index bank_credit_tx_idx on horeca_payment_sandbox.bank_credits(provider_transaction_id);
create table horeca_payment_sandbox.bank_transaction_reversals (
  provider_transaction_id uuid primary key,
  observed_at timestamptz not null default clock_timestamp()
);
revoke all on horeca_payment_sandbox.bank_credits, horeca_payment_sandbox.bank_transaction_reversals from public;
grant select,insert on horeca_payment_sandbox.bank_transaction_reversals to horeca_payment_sandbox_app;
grant insert (payment_method,invoice_reference,status), update (received_amount) on horeca_payment_sandbox.orders to horeca_payment_sandbox_app;
grant select,insert,update (state,reverted_at) on horeca_payment_sandbox.bank_credits to horeca_payment_sandbox_app;
commit;