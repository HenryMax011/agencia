alter table public.briefings
  add column if not exists type text not null default 'other';
