import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchLiveServerStatus } from './serverStatus';

const response = (data: unknown) =>
  new Response(JSON.stringify(data), { status: 200 });

describe('fetchLiveServerStatus', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses the fresh plugin roster instead of stale provider counts', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) =>
      Promise.resolve(
        String(input) === '/api/minecraft-status'
          ? response({
              success: true,
              fresh: true,
              online: true,
              playersOnline: 1,
              playerList: [{ name: 'LivePlayer', uuid: 'uuid-1' }],
            })
          : response({
              online: true,
              players: { online: 9, max: 100, list: [] },
            })
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const status = await fetchLiveServerStatus();

    expect(status.playersOnline).toBe(1);
    expect(status.playerList).toEqual([
      { name: 'LivePlayer', uuid: 'uuid-1' },
    ]);
  });

  it('uses the external provider when the bridge has no recent heartbeat', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) =>
      Promise.resolve(
        String(input) === '/api/minecraft-status'
          ? response({
              success: true,
              fresh: false,
              online: false,
              playersOnline: 0,
              playerList: [],
            })
          : response({
              online: true,
              players: { online: 2, max: 100, list: ['FallbackPlayer'] },
            })
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const status = await fetchLiveServerStatus();

    expect(status.playersOnline).toBe(2);
    expect(status.playerList).toEqual([{ name: 'FallbackPlayer' }]);
  });

  it('does not present fabricated metrics when both sources fail', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const status = await fetchLiveServerStatus();

    expect(status.state).toBe('ERROR');
    expect(status.online).toBe(false);
    expect(status.playersOnline).toBe(0);
    expect(status.isDemo).toBe(false);
  });
});
