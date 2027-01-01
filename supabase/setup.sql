-- Supabase > SQL Editor'de çalıştırın. Tekrar çalıştırmak güvenlidir, veri silmez.
create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id)
);
alter table public.user_data
  add column if not exists vocab jsonb default '[]',
  add column if not exists alex jsonb default '{}',
  add column if not exists reading jsonb default '{}',
  add column if not exists learner_profile jsonb,
  add column if not exists df_words jsonb default '[]',
  add column if not exists keys jsonb default '{}',
  add column if not exists extra jsonb default '{}',
  add column if not exists updated_at timestamptz default now();

-- Herkes yalnızca kendi satırını görür ve değiştirir.
alter table public.user_data enable row level security;
revoke all on public.user_data from anon;
grant select, insert, update on public.user_data to authenticated;
drop policy if exists "own select" on public.user_data;
drop policy if exists "own insert" on public.user_data;
drop policy if exists "own update" on public.user_data;
create policy "own select" on public.user_data for select to authenticated using (auth.uid() = user_id);
create policy "own insert" on public.user_data for insert to authenticated with check (auth.uid() = user_id);
create policy "own update" on public.user_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- PostgREST'in yeni sütunu hemen görmesi için
notify pgrst, 'reload schema';
