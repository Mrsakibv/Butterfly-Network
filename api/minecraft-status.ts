import { createClient } from '@supabase/supabase-js';

const ONLINE_WINDOW_MS = 90 * 60 * 1000;

const sendJson = (
  res: any,
  status: number,
  body: Record<string, unknown>
) => {
  return res.status(status).json(body);
};

export default async function handler(
  req: any,
  res: any
) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    return sendJson(res, 405, {
      success: false,
      message: 'Method not allowed.',
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const serverId =
    process.env.MINECRAFT_SERVER_ID || 'main';

  if (!supabaseUrl || !serviceRoleKey) {
    return sendJson(res, 500, {
      success: false,
      message: 'Minecraft status storage is not configured.',
    });
  }

  const supabase = createClient(
    supabaseUrl,
    serviceRoleKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  const { data: heartbeat, error: heartbeatError } =
    await supabase
      .from('leaderboard_sync_state')
      .select('last_success_at')
      .eq('server_id', serverId)
      .maybeSingle();

  if (heartbeatError) {
    console.error(
      '[Minecraft Status] Heartbeat lookup error:',
      heartbeatError
    );

    return sendJson(res, 500, {
      success: false,
      message: 'Failed to read Minecraft server status.',
    });
  }

  const lastUpdatedAt =
    typeof heartbeat?.last_success_at === 'string'
      ? heartbeat.last_success_at
      : null;
  const isFresh =
    lastUpdatedAt !== null &&
    Date.now() - Date.parse(lastUpdatedAt) <= ONLINE_WINDOW_MS;

  if (!isFresh) {
    return sendJson(res, 200, {
      success: true,
      fresh: false,
      online: false,
      playersOnline: 0,
      playerList: [],
      lastUpdatedAt,
    });
  }

  const onlineSince = new Date(
    Date.now() - ONLINE_WINDOW_MS
  ).toISOString();
  const { data: players, error: playersError } =
    await supabase
      .from('minecraft_server_players')
      .select('minecraft_uuid, minecraft_username')
      .eq('server_id', serverId)
      .eq('is_online', true)
      .gte('last_seen_at', onlineSince)
      .order('minecraft_username', {
        ascending: true,
      });

  if (playersError) {
    console.error(
      '[Minecraft Status] Player lookup error:',
      playersError
    );

    return sendJson(res, 500, {
      success: false,
      message: 'Failed to read connected Minecraft players.',
    });
  }

  const playerList = (players ?? []).map((player) => ({
    name: player.minecraft_username,
    uuid: player.minecraft_uuid,
  }));

  return sendJson(res, 200, {
    success: true,
    fresh: true,
    online: true,
    playersOnline: playerList.length,
    playerList,
    lastUpdatedAt,
  });
}
