alter table public.projects
  add column if not exists lead_id uuid references public.leads (id) on delete set null,
  add column if not exists github_url text,
  add column if not exists agency_approved boolean not null default false,
  add column if not exists client_approved boolean not null default false,
  add column if not exists site_html text;
