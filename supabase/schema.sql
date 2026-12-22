-- Casa em Dia: somente Marcelo tem acesso neste primeiro momento.
create table if not exists public.household_members(email text primary key, name text);
insert into public.household_members values
 ('marcelo1983davi@gmail.com','Marcelo')
 on conflict (email) do nothing;
create table if not exists public.transactions(
 id bigint generated always as identity primary key,
 kind text check(kind in ('in','out')), who text, category text, description text,
 amount numeric(12,2) check(amount>0), date date, fixed boolean default false,
 created_by text, created_at timestamptz default now());
alter table public.household_members enable row level security;
alter table public.transactions enable row level security;
create or replace function public.is_household() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from public.household_members where email=auth.jwt()->>'email') $$;
drop policy if exists tx_household on public.transactions;
create policy tx_household on public.transactions for all to authenticated
 using(public.is_household()) with check(public.is_household());
drop policy if exists members_household on public.household_members;
create policy members_household on public.household_members for select to authenticated
 using(public.is_household());
create or replace function public.delete_my_account() returns void language plpgsql security definer as
$$ begin delete from auth.users where id=auth.uid(); end $$;
grant select, insert, update, delete on public.transactions to authenticated;
grant select on public.household_members to authenticated;
grant usage, select on sequence public.transactions_id_seq to authenticated;
