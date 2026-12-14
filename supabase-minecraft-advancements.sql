-- Run in Supabase SQL Editor to enable seasonal Minecraft advancement sync.

create table if not exists public.player_season_advancements (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null,
  minecraft_uuid text not null,
  minecraft_username text not null,
  server_id text not null default 'main',
  advancement_key text not null,
  title text not null default '',
  description text not null default '',
  icon_material text not null default '',
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (season_id, minecraft_uuid, advancement_key)
);

create index if not exists player_season_advancements_profile_idx
  on public.player_season_advancements (season_id, minecraft_uuid);

alter table public.player_season_advancements enable row level security;

revoke all on table public.player_season_advancements
  from public, anon, authenticated;

grant select, insert, update
  on table public.player_season_advancements
  to service_role;

create or replace function public.sync_player_season_advancements(
  p_season_id uuid,
  p_minecraft_uuid text,
  p_minecraft_username text,
  p_server_id text,
  p_advancements jsonb
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  synced_count integer;
begin
  if p_season_id is null
    or nullif(btrim(p_minecraft_uuid), '') is null then
    return 0;
  end if;

  if jsonb_typeof(coalesce(p_advancements, '[]'::jsonb)) <> 'array' then
    raise exception 'p_advancements must be a JSON array';
  end if;

  insert into public.player_season_advancements (
    season_id,
    minecraft_uuid,
    minecraft_username,
    server_id,
    advancement_key,
    title,
    description,
    icon_material,
    completed,
    completed_at,
    updated_at
  )
  select
    p_season_id,
    lower(btrim(p_minecraft_uuid)),
    coalesce(nullif(btrim(p_minecraft_username), ''), p_minecraft_uuid),
    coalesce(nullif(btrim(p_server_id), ''), 'main'),
    btrim(item.value ->> 'key'),
    coalesce(nullif(btrim(item.value ->> 'title'), ''), btrim(item.value ->> 'key')),
    coalesce(item.value ->> 'description', ''),
    coalesce(item.value ->> 'iconMaterial', item.value ->> 'icon_material', ''),
    lower(coalesce(item.value ->> 'completed', 'false')) in ('true', '1'),
    case
      when lower(coalesce(item.value ->> 'completed', 'false')) in ('true', '1')
        then now()
      else null
    end,
    now()
  from jsonb_array_elements(coalesce(p_advancements, '[]'::jsonb)) as item(value)
  where jsonb_typeof(item.value) = 'object'
    and nullif(btrim(item.value ->> 'key'), '') is not null
  on conflict (season_id, minecraft_uuid, advancement_key)
  do update set
    minecraft_username = excluded.minecraft_username,
    server_id = excluded.server_id,
    title = excluded.title,
    description = excluded.description,
    icon_material = excluded.icon_material,
    completed =
      public.player_season_advancements.completed or excluded.completed,
    completed_at = coalesce(
      public.player_season_advancements.completed_at,
      excluded.completed_at
    ),
    updated_at = now();

  get diagnostics synced_count = row_count;
  return synced_count;
end;
$$;

revoke all on function public.sync_player_season_advancements(
  uuid, text, text, text, jsonb
) from public, anon, authenticated;

grant execute on function public.sync_player_season_advancements(
  uuid, text, text, text, jsonb
) to service_role;

-- PostgreSQL cannot replace a function when its OUT row type changes.
drop function if exists public.get_player_season_advancement_states(
  uuid, text
);

create function public.get_player_season_advancement_states(
  p_season_id uuid,
  p_minecraft_uuid text
)
returns table (
  id uuid,
  advancement_key text,
  title text,
  description text,
  icon_material text,
  completed boolean,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    advancement.id,
    advancement.advancement_key,
    advancement.title,
    advancement.description,
    advancement.icon_material,
    advancement.completed,
    advancement.completed_at
  from public.player_season_advancements as advancement
  where advancement.season_id = p_season_id
    and lower(advancement.minecraft_uuid) = lower(p_minecraft_uuid)
  order by advancement.completed desc, advancement.title;
$$;

revoke all on function public.get_player_season_advancement_states(
  uuid, text
) from public;

grant execute on function public.get_player_season_advancement_states(
  uuid, text
) to anon, authenticated, service_role;
