-- AgencyOS Phase 1 — Fundação comercial
-- Executar no Supabase SQL Editor ou via CLI

create extension if not exists "pgcrypto";

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  full_name text,
  email text not null,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  company_name text not null,
  segment text,
  country text,
  city text,
  region text,
  website_url text,
  score integer check (score between 0 and 100),
  status text not null default 'identified' check (
    status in (
      'identified',
      'qualified',
      'contacted',
      'negotiating',
      'briefing_sent',
      'preview_shown',
      'awaiting_approval',
      'won',
      'in_development',
      'delivered',
      'lost'
    )
  ),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lead_contacts (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  name text,
  email text,
  phone text,
  role text,
  created_at timestamptz not null default now()
);

create table if not exists public.sales_deals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  lead_id uuid not null references public.leads (id) on delete cascade,
  title text not null,
  value numeric(12, 2),
  stage text not null default 'identified',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete set null,
  company_name text not null,
  contact_name text,
  contact_email text,
  contact_phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.briefings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  deal_id uuid references public.sales_deals (id) on delete set null,
  client_id uuid references public.clients (id) on delete set null,
  title text not null,
  status text not null default 'draft' check (
    status in ('draft', 'sent', 'in_progress', 'completed')
  ),
  public_token text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.briefing_answers (
  id uuid primary key default gen_random_uuid(),
  briefing_id uuid not null references public.briefings (id) on delete cascade,
  question_key text not null,
  question_label text not null,
  answer text,
  created_at timestamptz not null default now(),
  unique (briefing_id, question_key)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  client_id uuid references public.clients (id) on delete set null,
  briefing_id uuid references public.briefings (id) on delete set null,
  name text not null,
  mode text not null default 'professional' check (mode in ('cinematic', 'professional')),
  status text not null default 'draft' check (
    status in ('draft', 'preview', 'in_development', 'review', 'ready', 'delivered')
  ),
  preview_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_org_idx on public.leads (organization_id);
create index if not exists leads_status_idx on public.leads (status);
create index if not exists deals_org_idx on public.sales_deals (organization_id);
create index if not exists projects_org_idx on public.projects (organization_id);

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.lead_contacts enable row level security;
alter table public.sales_deals enable row level security;
alter table public.clients enable row level security;
alter table public.briefings enable row level security;
alter table public.briefing_answers enable row level security;
alter table public.projects enable row level security;
