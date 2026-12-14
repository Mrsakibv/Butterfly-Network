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

grant select, insert, update
  on table public.minecraft_server_players
  to service_role;

create table if not exists public.minecraft_plugin_reports (
  id uuid primary key default gen_random_uuid(),
  server_id text not null,
  submitted_by text not null,
  plugin_version text not null,
  online_players integer not null default 0 check (online_players >= 0),
  last_sync_state text not null default 'NEVER',
  last_sync_type text not null default '',
  last_http_status integer,
  last_response text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists minecraft_plugin_reports_recent_idx
  on public.minecraft_plugin_reports (server_id, created_at desc);

alter table public.minecraft_plugin_reports enable row level security;

grant select on table public.minecraft_plugin_reports to authenticated;
grant insert on table public.minecraft_plugin_reports to service_role;

drop policy if exists "Leaderboard staff can read plugin reports"
  on public.minecraft_plugin_reports;

create policy "Leaderboard staff can read plugin reports"
  on public.minecraft_plugin_reports
  for select
  to authenticated
  using (public.is_leaderboard_staff());
