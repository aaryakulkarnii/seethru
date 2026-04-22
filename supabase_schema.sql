-- ── Supabase table for detection history ─────────────────────────────────────
-- Run this in your Supabase SQL editor (Dashboard → SQL Editor → New Query)

create table if not exists detection_results (
  id          uuid default gen_random_uuid() primary key,
  created_at  timestamptz default now() not null,
  input_type  text not null,        -- 'image' | 'video'
  label       text not null,        -- 'REAL'  | 'FAKE'
  confidence  float8 not null,
  probability float8 not null,
  elapsed_s   float8,
  filename    text
);

-- Enable Row Level Security
alter table detection_results enable row level security;

-- Public insert policy (anon users can save results)
create policy "Public insert" on detection_results
  for insert to anon with check (true);

-- Public read policy
create policy "Public read" on detection_results
  for select to anon using (true);
