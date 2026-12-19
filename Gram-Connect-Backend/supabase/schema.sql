-- Run this once in Supabase Dashboard -> SQL Editor.

-- ───────── Complaints ─────────
create table if not exists public.complaints (
  id                text primary key,
  category          text not null,
  category_key      text,
  icon              text,
  description       text not null check (char_length(description) between 1 and 2000),
  address           text not null default '',
  latitude          double precision,
  longitude         double precision,
  photo_url         text not null,
  status            text not null default 'Pending' check (status in ('Pending','Accepted','Solved')),
  status_message    text not null default '',
  submitted_at      timestamptz not null default now(),
  accepted_at       timestamptz,
  accepted_by       uuid,
  solved_at         timestamptz,
  solved_photo_url  text,
  resolution        text,
  feedback_rating   smallint check (feedback_rating between 1 and 5),
  feedback_comment  text,
  feedback_at       timestamptz
);
create index if not exists complaints_submitted_idx on public.complaints (submitted_at desc);
create index if not exists complaints_status_idx on public.complaints (status);

-- ───────── Self Help Groups ─────────
create table if not exists public.groups (
  id                   text primary key,
  name                 text not null,
  leader_name          text not null,
  leader_phone         text not null check (leader_phone ~ '^[0-9]{10}$'),
  members              jsonb not null default '[]'::jsonb,
  bank_account_number  text not null default '',
  account_open_date    date,
  loan_taken           numeric(14,2) not null default 0 check (loan_taken >= 0),
  loan_paid            numeric(14,2) not null default 0 check (loan_paid >= 0),
  loan_pending         numeric(14,2) not null default 0 check (loan_pending >= 0),
  loan_purpose         text not null default '',
  created_by           uuid,
  created_at           timestamptz not null default now()
);

-- Only the FastAPI backend (service-role key, bypasses RLS) touches these tables.
-- Enabling RLS with no policies blocks direct access with the public anon key.
alter table public.complaints enable row level security;
alter table public.groups     enable row level security;

-- ───────── Storage: photos ─────────
-- Public bucket so <img src> works; uploads happen only via the backend.
insert into storage.buckets (id, name, public)
values ('complaint-photos', 'complaint-photos', true)
on conflict (id) do nothing;
