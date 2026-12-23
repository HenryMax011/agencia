alter table public.sales_deals
  add column if not exists priority text not null default 'medium',
  add column if not exists probability integer,
  add column if not exists expected_close_date date,
  add column if not exists owner text,
  add column if not exists source text,
  add column if not exists product text,
  add column if not exists next_step text,
  add column if not exists notes text;
