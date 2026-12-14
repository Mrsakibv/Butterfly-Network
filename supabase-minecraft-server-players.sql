create table if not exists public.minecraft_server_players (
  server_id text not null,
  minecraft_uuid text not null,
  minecraft_username text not null,
  is_online boolean not null default false,
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (server_id, minecraft_uuid)
);

create index if not exists minecraft_server_players_online_idx
  on public.minecraft_server_players (server_id, is_online, last_seen_at desc);

alter table public.minecraft_server_players enable row level security;
