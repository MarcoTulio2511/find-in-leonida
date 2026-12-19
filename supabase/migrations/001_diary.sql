create schema leonida;
revoke all on schema leonida from public, anon, authenticated;
create table leonida.owner_email(email text primary key);
create function leonida.check_owner() returns trigger language plpgsql
security definer set search_path = '' as $$
begin
 if not exists(select from leonida.owner_email where email=lower(new.email)) then
 raise exception 'Access restricted';
 end if;
 return new;
end $$;
revoke execute on function leonida.check_owner() from public, anon, authenticated;
create trigger restrict_leonida before insert or update of email on auth.users
for each row execute function leonida.check_owner();

create table public.diary (
 user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 state jsonb not null default '{}',
 revision integer not null default 0
);
alter table public.diary enable row level security;
revoke all on public.diary from public,anon,authenticated;
grant select,insert,update on public.diary to authenticated;
create policy personal on public.diary for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
