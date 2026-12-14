import { SERVER_CONFIG } from '../config/server';
import { ServerStatusData } from '../types';

/**
 * Server Status Service
 * Connects to live Minecraft Server status API or falls back gracefully to a clearly labeled demo state.
 */
export async function fetchLiveServerStatus(ip: string = SERVER_CONFIG.javaIp): Promise<ServerStatusData> {
  const startTime = performance.now();
  const endpoint = SERVER_CONFIG.serverStatusApi || `https://api.mcstatus.io/v2/status/java/${encodeURIComponent(ip)}`;
  const bridgePromise = fetch('/api/minecraft-status', {
    headers: { Accept: 'application/json' },
  })
    .then(async (response) => {
      if (!response.ok) return null;
      const data = await response.json();
      if (
        data?.success !== true ||
        typeof data.fresh !== 'boolean' ||
        typeof data.online !== 'boolean' ||
        typeof data.playersOnline !== 'number' ||
        !Array.isArray(data.playerList)
      ) {
        return null;
      }

      return {
        fresh: data.fresh,
        online: data.online,
        playersOnline: data.playersOnline,
        playerList: data.playerList as { name: string; uuid?: string }[],
      };
    })
    .catch(() => null);

  const externalPromise = (async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(endpoint, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`Status API returned code ${response.status}`);
      }
      const data = await response.json();
      if (typeof data.online !== 'boolean') {
        throw new Error('Unrecognized response format from server status API');
      }
      return data;
    } finally {
      clearTimeout(timeoutId);
    }
  })().catch(() => null);

  const [bridgeStatus, externalStatus] = await Promise.all([
    bridgePromise,
    externalPromise,
  ]);
  const elapsedPing = Math.round(performance.now() - startTime);
  const useBridgeStatus = bridgeStatus?.fresh === true;

  if (useBridgeStatus || externalStatus) {
    const online = useBridgeStatus
      ? bridgeStatus.online
      : externalStatus.online;
    const playerList = useBridgeStatus
      ? bridgeStatus.playerList
      : Array.isArray(externalStatus.players?.list)
        ? externalStatus.players.list.map((player: { name?: string; uuid?: string } | string) => typeof player === 'string'
          ? { name: player }
          : { name: player.name || 'Unknown player', uuid: player.uuid })
        : [];

    return {
      state: online ? 'ONLINE' : 'OFFLINE',
      online,
      playersOnline: useBridgeStatus
        ? bridgeStatus.playersOnline
        : externalStatus.players?.online ?? 0,
      playersMax: externalStatus?.players?.max ?? 1000,
      version: externalStatus?.version?.name_clean || externalStatus?.version?.name || SERVER_CONFIG.version,
      ping: externalStatus ? elapsedPing : 0,
      motd: externalStatus?.motd?.clean || externalStatus?.motd?.raw || 'Welcome to Butterfly Network',
      icon: externalStatus?.icon,
      error: null,
      lastUpdated: Date.now(),
      isDemo: false,
      playerList: online ? playerList : [],
    };
  }

  return {
    state: 'ERROR',
    online: false,
    playersOnline: 0,
    playersMax: 0,
    version: SERVER_CONFIG.version,
    ping: 0,
    error: 'Live status is currently unavailable.',
    lastUpdated: Date.now(),
    isDemo: false,
    playerList: [],
  };
}
