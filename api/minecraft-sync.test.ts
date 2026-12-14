import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import handler from './minecraft-sync';

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(),
}));

const makeResponse = () => {
  const response = {
    statusCode: 0,
    body: null as Record<string, unknown> | null,
    setHeader: vi.fn(),
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: Record<string, unknown>) {
      this.body = body;
      return this;
    },
  };

  return response;
};

describe('Minecraft plugin status reports', () => {
  const insert = vi.fn();
  const from = vi.fn();

  beforeEach(() => {
    vi.stubEnv('MINECRAFT_API_KEY', 'test-secret');
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-role-test-key');
    insert.mockResolvedValue({ error: null });
    from.mockReturnValue({ insert });
    vi.mocked(createClient).mockReturnValue({ from } as never);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('stores the status report without running a player-stat sync', async () => {
    const response = makeResponse();

    await handler(
      {
        method: 'POST',
        headers: { 'x-api-key': 'test-secret' },
        body: {
          serverId: 'main',
          bridgeVersion: '1.3.2',
          syncType: 'report',
          players: [],
          report: {
            submittedBy: 'Sakib',
            onlinePlayers: 4,
            lastSyncState: 'SUCCESS',
            lastSyncType: 'periodic',
            lastHttpStatus: 200,
            lastResponse: 'Website accepted 4 player(s).',
          },
        },
      },
      response
    );

    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      syncType: 'report',
    });
    expect(from).toHaveBeenCalledOnce();
    expect(from).toHaveBeenCalledWith('minecraft_plugin_reports');
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        server_id: 'main',
        submitted_by: 'Sakib',
        plugin_version: '1.3.2',
        online_players: 4,
        last_sync_state: 'SUCCESS',
        last_http_status: 200,
      })
    );
  });

  it('rejects a status report without a submitter', async () => {
    const response = makeResponse();

    await handler(
      {
        method: 'POST',
        headers: { 'x-api-key': 'test-secret' },
        body: {
          serverId: 'main',
          syncType: 'report',
          players: [],
          report: {},
        },
      },
      response
    );

    expect(response.statusCode).toBe(400);
    expect(insert).not.toHaveBeenCalled();
  });
});
