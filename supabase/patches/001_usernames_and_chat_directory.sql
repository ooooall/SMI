create extension if not exists citext;

create or replace function public.normalize_username(input_value text)
returns text
language sql
immutable
as $$
  select trim(both '_' from regexp_replace(lower(coalesce(input_value, '')), '[^a-z0-9_]+', '_', 'g'));
$$;

alter table public.profiles
add column if not exists username citext;

create or replace function public.generate_unique_username(base_value text)
returns citext
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_base text;
  candidate text;
  suffix text;
begin
  normalized_base := public.normalize_username(base_value);

  if normalized_base = '' then
    normalized_base := 'user';
  end if;

  candidate := left(normalized_base, 24);

  while exists (
    select 1
    from public.profiles p
    where p.username = candidate
  ) loop
    suffix := substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
    candidate := left(normalized_base, 17) || '_' || suffix;
  end loop;

  return candidate::citext;
end;
$$;

update public.profiles p
set username = public.generate_unique_username(coalesce(p.display_name, split_part(u.email, '@', 1)))
from auth.users u
where u.id = p.id
  and (p.username is null or trim(p.username::text) = '');

alter table public.profiles
alter column username set not null;

create unique index if not exists profiles_username_unique_idx
on public.profiles (username);

drop index if exists idx_profiles_username_search;
create index idx_profiles_username_search
on public.profiles (lower(username::text));

drop index if exists idx_profiles_display_name_search;
create index idx_profiles_display_name_search
on public.profiles (lower(display_name));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name, avatar_path, created_at, updated_at)
  values (
    new.id,
    public.generate_unique_username(
      coalesce(new.raw_user_meta_data ->> 'username', new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
    ),
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    null,
    timezone('utc', now()),
    timezone('utc', now())
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function public.search_profiles(q text, lim int default 20)
returns table (
  id uuid,
  username citext,
  display_name text,
  avatar_path text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.username,
    p.display_name,
    p.avatar_path
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and length(trim(coalesce(q, ''))) > 0
    and (
      p.username::text ilike public.normalize_username(q) || '%'
      or p.display_name ilike trim(q) || '%'
    )
  order by
    case
      when p.username::text = public.normalize_username(q) then 0
      when p.username::text ilike public.normalize_username(q) || '%' then 1
      when lower(p.display_name) = lower(trim(q)) then 2
      when lower(p.display_name) like lower(trim(q)) || '%' then 3
      else 4
    end,
    p.username
  limit greatest(1, least(coalesce(lim, 20), 50));
$$;

grant execute on function public.search_profiles(text, int) to authenticated;

create or replace function public.list_user_chats()
returns table (
  chat_id uuid,
  kind text,
  title text,
  avatar_path text,
  peer_id uuid,
  peer_username citext,
  peer_display_name text,
  last_message_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id as chat_id,
    c.kind,
    case
      when c.kind = 'direct' then coalesce(peer.display_name, peer.username::text, 'Direct chat')
      else coalesce(c.title, 'Group chat')
    end as title,
    case
      when c.kind = 'direct' then peer.avatar_path
      else c.avatar_path
    end as avatar_path,
    peer.id as peer_id,
    peer.username as peer_username,
    peer.display_name as peer_display_name,
    c.last_message_at,
    c.updated_at
  from public.chat_members self_member
  join public.chats c on c.id = self_member.chat_id
  left join lateral (
    select
      p.id,
      p.username,
      p.display_name,
      p.avatar_path
    from public.chat_members peer_member
    join public.profiles p on p.id = peer_member.user_id
    where peer_member.chat_id = c.id
      and peer_member.user_id <> auth.uid()
    order by peer_member.created_at asc
    limit 1
  ) peer on c.kind = 'direct'
  where self_member.user_id = auth.uid()
  order by coalesce(c.last_message_at, c.created_at) desc, c.updated_at desc;
$$;

grant execute on function public.list_user_chats() to authenticated;
