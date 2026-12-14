import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Server,
  Users,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const SERVER_ID = 'main';
const CONNECTION_WINDOW_MS = 90 * 60 * 1000;

interface SyncState {
  server_id: string;
  bridge_version: string;
  last_success_at: string | null;
}

interface PluginReport {
  id: string;
  server_id: string;
  submitted_by: string;
  plugin_version: string;
  online_players: number;
  last_sync_state: string;
  last_sync_type: string;
  last_http_status: number | null;
  last_response: string;
  created_at: string;
}

const formatDate = (value: string | null | undefined) => {
  if (!value) return 'Never';

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Unknown'
    : date.toLocaleString();
};

export const LeaderboardPluginReports: React.FC = () => {
  const [syncState, setSyncState] = useState<SyncState | null>(null);
  const [reports, setReports] = useState<PluginReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    const [syncResult, reportResult] = await Promise.all([
      supabase
        .from('leaderboard_sync_state')
        .select('server_id, bridge_version, last_success_at')
        .eq('server_id', SERVER_ID)
        .maybeSingle(),
      supabase
        .from('minecraft_plugin_reports')
        .select(
          'id, server_id, submitted_by, plugin_version, online_players, last_sync_state, last_sync_type, last_http_status, last_response, created_at'
        )
        .eq('server_id', SERVER_ID)
        .order('created_at', { ascending: false })
        .limit(10),
    ]);

    if (syncResult.error) {
      setError(syncResult.error.message);
    } else {
      setSyncState((syncResult.data as SyncState | null) ?? null);
    }

    if (reportResult.error) {
      setError((current) => current || reportResult.error.message);
    } else {
      setReports((reportResult.data ?? []) as PluginReport[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
    const intervalId = window.setInterval(() => void refresh(), 30000);
    return () => window.clearInterval(intervalId);
  }, [refresh]);

  const latestReport = reports[0] ?? null;
  const latestContact = useMemo(() => {
    const timestamps = [
      syncState?.last_success_at,
      latestReport?.created_at,
    ]
      .filter((value): value is string => Boolean(value))
      .map((value) => Date.parse(value))
      .filter((value) => Number.isFinite(value));

    return timestamps.length > 0 ? Math.max(...timestamps) : null;
  }, [latestReport?.created_at, syncState?.last_success_at]);

  const connected =
    latestContact !== null &&
    Date.now() - latestContact <= CONNECTION_WINDOW_MS;

  return (
    <section className="space-y-5 rounded-2xl border border-white/10 bg-black/20 p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-300">
            <Server className="h-3.5 w-3.5" />
            Minecraft Plugin
          </div>
          <h2 className="text-xl font-extrabold text-white">
            Plugin Connection &amp; Reports
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Connection status and status reports sent from the in-game GUI.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              connected
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/25 bg-amber-500/10 text-amber-300'
            }`}
          >
            {connected ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5" />
            )}
            {connected ? 'Connected' : 'Not connected'}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.08] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: 'Server ID',
            value: syncState?.server_id || latestReport?.server_id || SERVER_ID,
            icon: Server,
          },
          {
            label: 'Plugin Version',
            value:
              latestReport?.plugin_version ||
              syncState?.bridge_version ||
              'Not reported',
            icon: CheckCircle2,
          },
          {
            label: 'Online Players',
            value:
              latestReport === null
                ? 'Not reported'
                : latestReport.online_players.toLocaleString(),
            icon: Users,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-xl border border-white/10 bg-white/[0.025] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                  {item.label}
                </span>
                <Icon className="h-4 w-4 text-purple-300" />
              </div>
              <p className="mt-2 truncate text-lg font-bold text-white">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <h3 className="font-bold text-white">Latest Sent Response</h3>
          {latestReport ? (
            <div className="mt-3 space-y-2 text-sm">
              <p className="text-slate-400">
                Sent by <span className="font-semibold text-white">{latestReport.submitted_by}</span>
              </p>
              <p className="flex items-center gap-2 text-slate-400">
                <Clock3 className="h-3.5 w-3.5" />
                {formatDate(latestReport.created_at)}
              </p>
              <p className="text-slate-400">
                Last sync: <span className="text-white">{latestReport.last_sync_state}</span>
                {latestReport.last_http_status
                  ? ` · HTTP ${latestReport.last_http_status}`
                  : ''}
              </p>
              <p className="break-words rounded-lg border border-white/5 bg-black/20 p-3 text-xs leading-5 text-slate-300">
                {latestReport.last_response || 'No previous API response recorded.'}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">
              No status report has been sent from the in-game GUI yet.
            </p>
          )}
          <p className="mt-3 text-xs text-slate-500">
            Last successful plugin contact: {formatDate(
              syncState?.last_success_at
            )}
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
          <div className="border-b border-white/10 px-4 py-3">
            <h3 className="font-bold text-white">Recent Responses</h3>
          </div>
          {reports.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">
              Reports sent using the in-game “Send Response” button will appear here.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {report.submitted_by}
                      <span className="ml-2 text-xs font-normal text-slate-500">
                        v{report.plugin_version} · {report.online_players} online
                      </span>
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-400">
                      {report.last_response || report.last_sync_state}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-slate-500">
                    {formatDate(report.created_at)}
                  </time>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
