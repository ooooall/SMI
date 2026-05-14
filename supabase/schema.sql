create extension if not exists pgcrypto;
create extension if not exists citext;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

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

create or replace function public.normalize_username(input_value text)
returns text
language sql
immutable
as $$
  select trim(both '_' from regexp_replace(lower(coalesce(input_value, '')), '[^a-z0-9_]+', '_', 'g'));
$$;

create or replace function public.touch_chat_last_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.chats
  set
    last_message_at = new.created_at,
    updated_at = timezone('utc', now())
  where id = new.chat_id;

  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext not null unique,
  display_name text not null check (char_length(display_name) between 2 and 50),
  avatar_path text,
  bio text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct', 'group')),
  title text,
  avatar_path text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  last_message_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_chats_updated_at
before update on public.chats
for each row
execute function public.set_updated_at();

create table if not exists public.chat_members (
  chat_id uuid not null references public.chats(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  last_read_message_id uuid,
  last_read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (chat_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  client_nonce uuid not null default gen_random_uuid(),
  body text,
  message_type text not null default 'text' check (message_type in ('text', 'image', 'file', 'system')),
  attachments jsonb not null default '[]'::jsonb,
  reply_to_id uuid references public.messages(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint messages_has_payload check (
    coalesce(length(trim(body)), 0) > 0 or jsonb_array_length(attachments) > 0
  ),
  constraint messages_chat_nonce_unique unique (chat_id, client_nonce)
);

create index if not exists idx_chats_last_message_at on public.chats(last_message_at desc nulls last);
create index if not exists idx_chat_members_user_id on public.chat_members(user_id);
create index if not exists idx_messages_chat_created_at on public.messages(chat_id, created_at desc);
create index if not exists idx_messages_sender_id on public.messages(sender_id);

create trigger trg_messages_updated_at
before update on public.messages
for each row
execute function public.set_updated_at();

create trigger trg_messages_touch_chat
after insert on public.messages
for each row
execute function public.touch_chat_last_message();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

create or replace function public.generate_unique_username(base_value text)
returns citext
language plpgsql
security definer
set search_path = public
as $$
declare
  candidate text;
  suffix text;
begin
  candidate := public.normalize_username(base_value);

  if candidate = '' then
    candidate := 'user';
  end if;

  candidate := left(candidate, 24);

  while exists (
    select 1
    from public.profiles p
    where p.username = candidate
  ) loop
    suffix := substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
    candidate := left(public.normalize_username(base_value), 17) || '_' || suffix;

    if candidate = '' then
      candidate := 'user_' || suffix;
    end if;
  end loop;

  return candidate::citext;
end;
$$;

create or replace function public.is_chat_member(target_chat_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.chat_members cm
    where cm.chat_id = target_chat_id
      and cm.user_id = auth.uid()
  );
$$;

create or replace function public.create_direct_chat(peer_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_chat_id uuid;
  new_chat_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if peer_id = auth.uid() then
    raise exception 'Cannot create direct chat with yourself';
  end if;

  select c.id
  into existing_chat_id
  from public.chats c
  join public.chat_members cm1 on cm1.chat_id = c.id and cm1.user_id = auth.uid()
  join public.chat_members cm2 on cm2.chat_id = c.id and cm2.user_id = peer_id
  where c.kind = 'direct'
    and (select count(*) from public.chat_members x where x.chat_id = c.id) = 2
  limit 1;

  if existing_chat_id is not null then
    return existing_chat_id;
  end if;

  insert into public.chats (kind, created_by)
  values ('direct', auth.uid())
  returning id into new_chat_id;

  insert into public.chat_members (chat_id, user_id, role)
  values
    (new_chat_id, auth.uid(), 'owner'),
    (new_chat_id, peer_id, 'member');

  return new_chat_id;
end;
$$;

grant execute on function public.create_direct_chat(uuid) to authenticated;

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

alter table public.profiles enable row level security;
alter table public.chats enable row level security;
alter table public.chat_members enable row level security;
alter table public.messages enable row level security;

create policy "profiles_select_authenticated"
on public.profiles
for select
to authenticated
using (true);

create policy "profiles_insert_self"
on public.profiles
for insert
to authenticated
with check (id = auth.uid());

create policy "profiles_update_self"
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "chats_select_members"
on public.chats
for select
to authenticated
using (public.is_chat_member(id));

create policy "chats_insert_authenticated"
on public.chats
for insert
to authenticated
with check (created_by = auth.uid());

create policy "chats_update_owner_or_admin"
on public.chats
for update
to authenticated
using (
  exists (
    select 1
    from public.chat_members cm
    where cm.chat_id = id
      and cm.user_id = auth.uid()
      and cm.role in ('owner', 'admin')
  )
)
with check (
  exists (
    select 1
    from public.chat_members cm
    where cm.chat_id = id
      and cm.user_id = auth.uid()
      and cm.role in ('owner', 'admin')
  )
);

create policy "chat_members_select_same_chat_members"
on public.chat_members
for select
to authenticated
using (public.is_chat_member(chat_id));

create policy "chat_members_insert_chat_creator"
on public.chat_members
for insert
to authenticated
with check (
  exists (
    select 1
    from public.chats c
    where c.id = chat_id
      and c.created_by = auth.uid()
  )
);

create policy "chat_members_update_owner_or_admin"
on public.chat_members
for update
to authenticated
using (
  exists (
    select 1
    from public.chat_members me
    where me.chat_id = chat_id
      and me.user_id = auth.uid()
      and me.role in ('owner', 'admin')
  )
)
with check (
  exists (
    select 1
    from public.chat_members me
    where me.chat_id = chat_id
      and me.user_id = auth.uid()
      and me.role in ('owner', 'admin')
  )
);

create policy "chat_members_delete_owner_or_admin"
on public.chat_members
for delete
to authenticated
using (
  exists (
    select 1
    from public.chat_members me
    where me.chat_id = chat_id
      and me.user_id = auth.uid()
      and me.role in ('owner', 'admin')
  )
);

create policy "messages_select_chat_members"
on public.messages
for select
to authenticated
using (public.is_chat_member(chat_id));

create policy "messages_insert_own"
on public.messages
for insert
to authenticated
with check (
  public.is_chat_member(chat_id)
  and sender_id = auth.uid()
  and deleted_at is null
);

create policy "messages_update_own"
on public.messages
for update
to authenticated
using (sender_id = auth.uid())
with check (sender_id = auth.uid());

create policy "messages_delete_own"
on public.messages
for delete
to authenticated
using (sender_id = auth.uid());

alter table public.messages replica identity full;
alter publication supabase_realtime add table public.messages;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-media',
  'chat-media',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']
)
on conflict (id) do nothing;

create policy "storage_chat_media_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'chat-media'
  and public.is_chat_member(((storage.foldername(name))[1])::uuid)
);

create policy "storage_chat_media_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'chat-media'
  and public.is_chat_member(((storage.foldername(name))[1])::uuid)
);

create policy "storage_chat_media_delete_owner"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'chat-media'
  and owner = auth.uid()
);
