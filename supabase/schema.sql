-- ============================================================================
-- Evenly — Phase 1 schema (Supabase / PostgreSQL)
-- Run this in the Supabase SQL editor (or as a migration).
--
-- Security model:
--   * RLS is ENABLED on every public table with NO policies.
--     → anon/authenticated clients CANNOT read or write these tables directly.
--   * All access goes through Next.js API routes using the service-role key,
--     which bypasses RLS, after the route authenticates the caller and
--     enforces authorization in code.
--   * This keeps a single, auditable access path and prevents IDOR by default.
-- ============================================================================

create extension if not exists pgcrypto;

-- ── Profiles ────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  full_name      text,
  phone          text,
  phone_hash     text unique,           -- HMAC(phone) for contact matching
  avatar_url     text,
  upi_vpa        text,
  phone_verified boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Auto-create a profile when a user signs up (Supabase Auth → public.profiles).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Contacts (synced from the device, privacy-preserving) ───────────────────
create table if not exists public.contacts (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references public.profiles(id) on delete cascade,
  name            text,
  phone_hash      text not null,
  phone_last4     text,
  matched_user_id uuid references public.profiles(id) on delete set null,
  invited         boolean not null default false,
  created_at      timestamptz not null default now(),
  unique (owner_id, phone_hash)
);
create index if not exists contacts_owner_idx on public.contacts (owner_id);
create index if not exists contacts_phone_hash_idx on public.contacts (phone_hash);

-- ── Groups ──────────────────────────────────────────────────────────────────
create table if not exists public.groups (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id  uuid not null references public.groups(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  role      text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- ── Expenses & splits ───────────────────────────────────────────────────────
create table if not exists public.expenses (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid references public.groups(id) on delete set null,
  description  text not null,
  amount_minor bigint not null check (amount_minor > 0),
  currency     text not null default 'INR',
  category     text,
  expense_date date,
  paid_by      uuid not null references public.profiles(id),
  created_by   uuid not null references public.profiles(id),
  status       text not null default 'open' check (status in ('open', 'settled')),
  created_at   timestamptz not null default now()
);
create index if not exists expenses_group_idx on public.expenses (group_id);
create index if not exists expenses_created_by_idx on public.expenses (created_by);

create table if not exists public.expense_splits (
  id            uuid primary key default gen_random_uuid(),
  expense_id    uuid not null references public.expenses(id) on delete cascade,
  user_id       uuid not null references public.profiles(id),
  share_minor   bigint not null check (share_minor >= 0),
  settled_minor bigint not null default 0 check (settled_minor >= 0),
  status        text not null default 'pending' check (status in ('pending', 'partial', 'settled')),
  unique (expense_id, user_id)
);
create index if not exists expense_splits_user_idx on public.expense_splits (user_id);

-- ── Transactions (ledger of record) ─────────────────────────────────────────
create table if not exists public.transactions (
  id              uuid primary key default gen_random_uuid(),
  reference       text not null unique default ('TX-' || upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 16))),
  payer_id        uuid references public.profiles(id),
  payee_id        uuid references public.profiles(id),
  amount_minor    bigint not null check (amount_minor > 0),
  currency        text not null default 'INR',
  method          text not null default 'ledger' check (method in ('ledger', 'upi', 'bank')),
  status          text not null default 'recorded'
                    check (status in ('pending', 'authorized', 'captured', 'recorded', 'failed', 'refunded')),
  description     text,
  group_id        uuid references public.groups(id) on delete set null,
  provider        text,
  provider_ref    text,
  idempotency_key text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create unique index if not exists transactions_idem_idx
  on public.transactions (idempotency_key) where idempotency_key is not null;
create index if not exists transactions_payer_idx on public.transactions (payer_id);
create index if not exists transactions_payee_idx on public.transactions (payee_id);

-- Double-entry ledger lines. Every transaction posts a debit + a credit that
-- sum to zero, so balances are always reconstructable and auditable.
create table if not exists public.ledger_entries (
  id             uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  account_id     uuid references public.profiles(id),
  direction      text not null check (direction in ('debit', 'credit')),
  amount_minor   bigint not null check (amount_minor > 0),
  created_at     timestamptz not null default now()
);
create index if not exists ledger_entries_tx_idx on public.ledger_entries (transaction_id);
create index if not exists ledger_entries_account_idx on public.ledger_entries (account_id);

-- ── Settlements ─────────────────────────────────────────────────────────────
create table if not exists public.settlements (
  id             uuid primary key default gen_random_uuid(),
  group_id       uuid references public.groups(id) on delete set null,
  from_user      uuid not null references public.profiles(id),
  to_user        uuid not null references public.profiles(id),
  amount_minor   bigint not null check (amount_minor > 0),
  status         text not null default 'completed'
                   check (status in ('pending', 'completed', 'failed')),
  transaction_id uuid references public.transactions(id) on delete set null,
  note           text,
  created_at     timestamptz not null default now()
);

-- ── Payment requests (ask a friend to pay) ──────────────────────────────────
create table if not exists public.payment_requests (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id),
  payer_id     uuid not null references public.profiles(id),
  amount_minor bigint not null check (amount_minor > 0),
  note         text,
  status       text not null default 'pending'
                 check (status in ('pending', 'paid', 'declined', 'cancelled')),
  transaction_id uuid references public.transactions(id) on delete set null,
  created_at   timestamptz not null default now()
);

-- ── OTP (dev delivery via server logs; swap in an SMS provider later) ───────
create table if not exists public.otp_codes (
  id         uuid primary key default gen_random_uuid(),
  phone      text not null,
  code_hash  text not null,
  expires_at timestamptz not null,
  consumed   boolean not null default false,
  attempts   int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists otp_codes_phone_idx on public.otp_codes (phone, created_at desc);

-- ── Audit log ───────────────────────────────────────────────────────────────
create table if not exists public.audit_log (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references public.profiles(id),
  action     text not null,
  entity     text,
  entity_id  text,
  metadata   jsonb,
  created_at timestamptz not null default now()
);

-- ── updated_at trigger ──────────────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists transactions_touch on public.transactions;
create trigger transactions_touch before update on public.transactions
  for each row execute function public.touch_updated_at();

-- ── Atomic, idempotent ledger posting ───────────────────────────────────────
-- Ledger-only transfers post status 'recorded'. Real UPI/bank transfers must
-- start 'pending' and only become 'captured' after a signed provider webhook.
create or replace function public.post_transaction(
  p_payer uuid,
  p_payee uuid,
  p_amount_minor bigint,
  p_currency text default 'INR',
  p_method text default 'ledger',
  p_description text default null,
  p_idempotency_key text default null,
  p_group_id uuid default null
) returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tx public.transactions;
begin
  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'amount must be positive';
  end if;
  if p_payer is null or p_payee is null or p_payer = p_payee then
    raise exception 'invalid payer or payee';
  end if;

  if p_idempotency_key is not null then
    select * into v_tx from public.transactions where idempotency_key = p_idempotency_key;
    if found then
      return v_tx;  -- replay-safe
    end if;
  end if;

  insert into public.transactions (
    payer_id, payee_id, amount_minor, currency, method, status,
    description, group_id, idempotency_key
  ) values (
    p_payer, p_payee, p_amount_minor, coalesce(p_currency, 'INR'),
    coalesce(p_method, 'ledger'),
    case when coalesce(p_method, 'ledger') = 'ledger' then 'recorded' else 'pending' end,
    p_description, p_group_id, p_idempotency_key
  ) returning * into v_tx;

  insert into public.ledger_entries (transaction_id, account_id, direction, amount_minor)
  values
    (v_tx.id, p_payer, 'debit',  p_amount_minor),
    (v_tx.id, p_payee, 'credit', p_amount_minor);

  return v_tx;
end;
$$;

-- ── Lock down: RLS on, no policies (service role bypasses) ─────────────────
alter table public.profiles        enable row level security;
alter table public.contacts        enable row level security;
alter table public.groups          enable row level security;
alter table public.group_members   enable row level security;
alter table public.expenses        enable row level security;
alter table public.expense_splits  enable row level security;
alter table public.transactions    enable row level security;
alter table public.ledger_entries  enable row level security;
alter table public.settlements     enable row level security;
alter table public.payment_requests enable row level security;
alter table public.otp_codes       enable row level security;
alter table public.audit_log       enable row level security;

-- ============================================================================
-- Scan & Split
-- ============================================================================

-- Link settlements to the bill they settle (column added once bills exists).
-- A scanned/uploaded bill. The bill is the human-facing document; the linked
-- expense row is what actually moves the balance ledger.
create table if not exists public.bills (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null references public.profiles(id) on delete cascade,
  merchant_name     text,
  image_path        text,                       -- Supabase Storage object path
  bill_total_minor  bigint not null check (bill_total_minor > 0),
  currency          text not null default 'INR',
  category          text,
  expense_date      date,
  split_mode        text not null default 'equal'
                      check (split_mode in ('equal', 'unequal', 'item')),
  tax_minor         bigint not null default 0 check (tax_minor >= 0),
  service_minor     bigint not null default 0 check (service_minor >= 0),
  tip_minor         bigint not null default 0 check (tip_minor >= 0),
  other_minor       bigint not null default 0 check (other_minor >= 0),
  expense_id        uuid references public.expenses(id) on delete set null,
  group_id          uuid references public.groups(id) on delete set null,
  idempotency_key   text,
  status            text not null default 'open'
                      check (status in ('draft', 'open', 'settled', 'cancelled')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create unique index if not exists bills_idem_idx
  on public.bills (idempotency_key) where idempotency_key is not null;
create index if not exists bills_owner_idx on public.bills (owner_id);

alter table public.settlements
  add column if not exists bill_id uuid references public.bills(id) on delete set null;

-- Individual line items extracted from the bill.
create table if not exists public.bill_items (
  id            uuid primary key default gen_random_uuid(),
  bill_id       uuid not null references public.bills(id) on delete cascade,
  name          text not null,
  amount_minor  bigint not null check (amount_minor >= 0),
  position      int not null default 0,
  created_at    timestamptz not null default now()
);
create index if not exists bill_items_bill_idx on public.bill_items (bill_id);

-- People on the bill. `user_id` is null for a guest who has not joined Evenly
-- yet; those people get an invite instead of an expense split (an expense split
-- requires a real profile to hold a balance).
create table if not exists public.bill_participants (
  id             uuid primary key default gen_random_uuid(),
  bill_id        uuid not null references public.bills(id) on delete cascade,
  user_id        uuid references public.profiles(id) on delete set null,
  display_name   text not null,
  phone_hash     text,
  is_creator     boolean not null default false,
  share_minor    bigint not null default 0 check (share_minor >= 0),
  settled_minor  bigint not null default 0 check (settled_minor >= 0),
  status         text not null default 'pending'
                   check (status in ('pending', 'partial', 'paid', 'invited')),
  created_at     timestamptz not null default now()
);
create index if not exists bill_participants_bill_idx on public.bill_participants (bill_id);
create index if not exists bill_participants_user_idx on public.bill_participants (user_id);
create unique index if not exists bill_participants_user_unique
  on public.bill_participants (bill_id, user_id) where user_id is not null;

-- Item → person assignment for item-based splitting.
create table if not exists public.bill_item_assignments (
  bill_item_id        uuid not null references public.bill_items(id) on delete cascade,
  bill_participant_id uuid not null references public.bill_participants(id) on delete cascade,
  primary key (bill_item_id, bill_participant_id)
);

-- In-app notifications (participants are told when a bill is shared with them).
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  type       text not null,
  title      text not null,
  body       text,
  data       jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx
  on public.notifications (user_id, created_at desc);

-- Real UPI money movement. Nothing here is ever marked 'captured' except by a
-- verified provider webhook — the app never assumes success.
create table if not exists public.payment_intents (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  bill_id         uuid references public.bills(id) on delete set null,
  bill_participant_id uuid references public.bill_participants(id) on delete set null,
  amount_minor    bigint not null check (amount_minor > 0),
  currency        text not null default 'INR',
  method          text not null default 'upi' check (method in ('upi', 'bank')),
  provider        text,
  provider_ref    text,
  upi_vpa         text,
  status          text not null default 'created'
                    check (status in ('created', 'pending', 'captured', 'failed', 'expired')),
  idempotency_key text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create unique index if not exists payment_intents_idem_idx
  on public.payment_intents (idempotency_key) where idempotency_key is not null;
create index if not exists payment_intents_user_idx
  on public.payment_intents (user_id, created_at desc);

drop trigger if exists bills_touch on public.bills;
create trigger bills_touch before update on public.bills
  for each row execute function public.touch_updated_at();

drop trigger if exists payment_intents_touch on public.payment_intents;
create trigger payment_intents_touch before update on public.payment_intents
  for each row execute function public.touch_updated_at();

-- Net position per (creditor, debtor) pair: what is still owed on shared
-- expenses minus what has actually been recorded as paid.
create or replace view public.pair_balances as
with owed as (
  select e.paid_by as creditor,
         es.user_id as debtor,
         sum(es.share_minor - es.settled_minor) as amount_minor
  from public.expense_splits es
  join public.expenses e on e.id = es.expense_id
  where e.paid_by <> es.user_id
  group by 1, 2
),
paid as (
  select payer_id as debtor,
         payee_id as creditor,
         sum(amount_minor) as amount_minor
  from public.transactions
  where status in ('recorded', 'captured')
    and payer_id is not null
    and payee_id is not null
  group by 1, 2
)
select coalesce(o.creditor, p.creditor) as creditor,
       coalesce(o.debtor, p.debtor) as debtor,
       coalesce(o.amount_minor, 0) - coalesce(p.amount_minor, 0) as net_minor
from owed o
full outer join paid p on p.creditor = o.creditor and p.debtor = o.debtor;

alter table public.bills                enable row level security;
alter table public.bill_items           enable row level security;
alter table public.bill_participants    enable row level security;
alter table public.bill_item_assignments enable row level security;
alter table public.notifications        enable row level security;
alter table public.payment_intents      enable row level security;

-- Storage bucket for bill images. Created here so a fresh project is set up in
-- one step. Bucket is private: images are served via signed URLs from the API.
insert into storage.buckets (id, name, public)
values ('bills', 'bills', false)
on conflict (id) do nothing;

-- ── Privilege hardening ────────────────────────────────────────────────────
-- PostgreSQL grants EXECUTE on functions to PUBLIC and Supabase grants access
-- to views separately from RLS. Everything in this app is accessed through the
-- service-role key from server routes, so lock both down for client roles.
revoke all on public.pair_balances from anon, authenticated, public;

revoke all on function public.post_transaction(
  uuid, uuid, bigint, text, text, text, text, uuid
) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;

-- Bills and scan-related tables are service-role only, same as the rest.
revoke all on public.bills, public.bill_items, public.bill_participants,
  public.bill_item_assignments, public.notifications, public.payment_intents
  from anon, authenticated;

-- ── Additive migrations ────────────────────────────────────────────────────
-- `create table if not exists` does not add columns to projects that already
-- ran an earlier version of this file, so every later column is repeated here.
-- Safe to run repeatedly.
alter table public.bills    add column if not exists category text;
alter table public.bills    add column if not exists expense_date date;
alter table public.bills    add column if not exists idempotency_key text unique;
alter table public.expenses add column if not exists expense_date date;


