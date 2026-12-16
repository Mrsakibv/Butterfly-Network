import React, { useEffect, useState } from 'react';
import { Activity, Bot, Save, Sparkles, Wifi } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface BlogAiSettings {
  enabled: boolean;
  previewMode: boolean;
  intervalDays: number;
  publishTime: string;
  language: 'both' | 'bengali' | 'english';
  researchTrends: boolean;
  topics: string;
  customInstruction: string;
}

interface BlogAiStatus {
  lastRunAt: string | null;
  lastRunStatus: 'success' | 'failed' | 'skipped' | null;
  lastRunMessage: string | null;
  lastApiCheckAt: string | null;
  lastApiStatus: 'connected' | 'failed' | null;
  lastApiMessage: string | null;
}

const defaultSettings: BlogAiSettings = {
  enabled: false,
  previewMode: true,
  intervalDays: 7,
  publishTime: '14:00',
  language: 'both',
  researchTrends: true,
  topics:
    'Butterfly Network updates, game-mode guides, community events, Minecraft tips, and relevant gaming trends. Do not invent unverified server facts.',
  customInstruction: '',
};

const emptyStatus: BlogAiStatus = {
  lastRunAt: null,
  lastRunStatus: null,
  lastRunMessage: null,
  lastApiCheckAt: null,
  lastApiStatus: null,
  lastApiMessage: null,
};

export const AdminBlogAiPanel: React.FC<{ onGenerated: () => void }> = ({
  onGenerated,
}) => {
  const [settings, setSettings] = useState(defaultSettings);
  const [status, setStatus] = useState(emptyStatus);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [testingApi, setTestingApi] = useState(false);
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);

  const sendAction = async (action: string, value?: BlogAiSettings) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error('Please sign in again to manage Blog AI.');
    }

    const response = await fetch('/api/blog-ai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ action, settings: value }),
    });
    const result = (await response.json()) as {
      success?: boolean;
      settings?: BlogAiSettings;
      status?: BlogAiStatus;
      skipped?: string;
      message?: string;
      checkedAt?: string;
      post?: { title?: string };
    };

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Blog AI request failed.');
    }
    return result;
  };

  useEffect(() => {
    let active = true;
    sendAction('get-settings')
      .then((result) => {
        if (!active) return;
        if (result.settings) setSettings({ ...defaultSettings, ...result.settings });
        if (result.status) setStatus({ ...emptyStatus, ...result.status });
      })
      .catch((error: unknown) => {
        if (active) {
          setMessage(error instanceof Error ? error.message : 'Could not load Blog AI settings.');
          setMessageIsError(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const saveSettings = async () => {
    setSaving(true);
    setMessage('');
    try {
      const result = await sendAction('save-settings', settings);
      if (result.settings) setSettings({ ...defaultSettings, ...result.settings });
      setMessage('Bot settings saved.');
      setMessageIsError(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save Blog AI settings.');
      setMessageIsError(true);
    } finally {
      setSaving(false);
    }
  };

  const generateDraft = async () => {
    setGenerating(true);
    setMessage('');
    try {
      const result = await sendAction('generate');
      setMessage(
        result.skipped ||
          `Draft created: ${result.post?.title || 'review it in the posts list below'}.`
      );
      setMessageIsError(false);
      if (result.status) setStatus({ ...emptyStatus, ...result.status });
      if (result.post) onGenerated();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not generate a blog draft.');
      setMessageIsError(true);
    } finally {
      setGenerating(false);
    }
  };

  const testApi = async () => {
    setTestingApi(true);
    setMessage('');
    try {
      const result = await sendAction('test-api');
      setStatus((current) => ({
        ...current,
        ...(result.status ?? {}),
        lastApiStatus: 'connected',
        lastApiCheckAt: result.checkedAt ?? new Date().toISOString(),
        lastApiMessage: result.message ?? 'Gemini API is connected.',
      }));
      setMessage(result.message ?? 'Gemini API is connected.');
      setMessageIsError(false);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Gemini API test failed.';
      setStatus((current) => ({
        ...current,
        lastApiStatus: 'failed',
        lastApiCheckAt: new Date().toISOString(),
        lastApiMessage: errorMessage,
      }));
      setMessage(errorMessage);
      setMessageIsError(true);
    } finally {
      setTestingApi(false);
    }
  };

  const updateSettings = (patch: Partial<BlogAiSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  };

  const formatDate = (value: string | null) =>
    value ? new Date(value).toLocaleString() : 'Not yet';

  return (
    <section className="mb-8 space-y-5 rounded-2xl border border-purple-400/20 bg-purple-950/15 p-5 md:p-6">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-purple-500/15 p-2.5 text-purple-300">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">AI Blog Bot</h2>
          <p className="mt-1 text-sm text-slate-400">
            Turn the bot on to create posts on its schedule. Preview mode keeps them as drafts.
          </p>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-white/10 bg-black/20 p-4 text-sm md:grid-cols-2">
        <p className="flex items-center gap-2 text-slate-200">
          <Activity className="h-4 w-4 text-purple-300" />
          Bot: <strong>{settings.enabled ? 'ON' : 'OFF'}</strong>
          {settings.enabled && (
            <span className="text-slate-400">
              · {settings.previewMode ? 'Preview drafts' : 'Auto-publish'}
            </span>
          )}
        </p>
        <p className="flex items-center gap-2 text-slate-200">
          <Wifi
            className={`h-4 w-4 ${
              status.lastApiStatus === 'connected'
                ? 'text-emerald-400'
                : status.lastApiStatus === 'failed'
                  ? 'text-red-400'
                  : 'text-slate-500'
            }`}
          />
          Gemini API: <strong>{status.lastApiStatus ?? 'Not checked'}</strong>
        </p>
        <p className="text-xs text-slate-400">
          Last bot run: {formatDate(status.lastRunAt)}
          {status.lastRunStatus && ` · ${status.lastRunStatus}`}
          {status.lastRunMessage && ` · ${status.lastRunMessage}`}
        </p>
        <p className="text-xs text-slate-400">
          Last API test: {formatDate(status.lastApiCheckAt)}
          {status.lastApiMessage && ` · ${status.lastApiMessage}`}
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading bot settings...</p>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/20 p-4">
              <span className="text-sm text-slate-200">AI blog bot</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.enabled}
                onClick={() => updateSettings({ enabled: !settings.enabled })}
                className={`inline-flex min-w-24 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                  settings.enabled
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                    : 'bg-slate-700/50 text-slate-300 ring-1 ring-white/10'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    settings.enabled ? 'bg-emerald-400' : 'bg-slate-500'
                  }`}
                />
                {settings.enabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={settings.previewMode}
                onChange={(event) => updateSettings({ previewMode: event.target.checked })}
                className="h-4 w-4 accent-purple-500"
              />
              Preview mode (save drafts, do not publish)
            </label>
            <label className="space-y-2 text-sm text-slate-300">
              <span>Gap between posts (days, 1–30)</span>
              <input
                type="number"
                min={1}
                max={30}
                value={settings.intervalDays}
                onChange={(event) =>
                  updateSettings({
                    intervalDays: Math.max(1, Math.min(30, Number(event.target.value) || 1)),
                  })
                }
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none focus:border-purple-500"
              />
            </label>
            <label className="space-y-2 text-sm text-slate-300">
              <span>Post time (Bangladesh time, Asia/Dhaka)</span>
              <input
                type="time"
                step={3600}
                value={settings.publishTime}
                onChange={(event) => {
                  const hour = event.target.value.slice(0, 2);
                  if (/^(?:[01]\d|2[0-3])$/.test(hour)) {
                    updateSettings({ publishTime: `${hour}:00` });
                  }
                }}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none focus:border-purple-500"
              />
            </label>
            <label className="space-y-2 text-sm text-slate-300">
              <span>Article language</span>
              <select
                value={settings.language}
                onChange={(event) =>
                  updateSettings({
                    language: event.target.value as BlogAiSettings['language'],
                  })
                }
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none focus:border-purple-500"
              >
                <option value="both">English and Bengali</option>
                <option value="english">English</option>
                <option value="bengali">Bengali</option>
              </select>
            </label>
          </div>

          <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-200">
            Vercel Hobby schedule is approximate: it may run at any time within the selected hour
            (up to 59 minutes later). Minimum interval is 1 day.
          </p>

          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={settings.researchTrends}
              onChange={(event) => updateSettings({ researchTrends: event.target.checked })}
              className="h-4 w-4 accent-purple-500"
            />
            Research gaming trends and attach source links
          </label>

          <label className="block space-y-2 text-sm text-slate-300">
            <span>Topics (optional)</span>
            <textarea
              value={settings.topics}
              onChange={(event) => updateSettings({ topics: event.target.value.slice(0, 1200) })}
              rows={2}
              maxLength={1200}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </label>

          <label className="block space-y-2 text-sm text-slate-300">
            <span>Custom instructions (optional)</span>
            <textarea
              value={settings.customInstruction}
              onChange={(event) =>
                updateSettings({ customInstruction: event.target.value.slice(0, 2000) })
              }
              rows={3}
              maxLength={2000}
              placeholder="Leave empty and the bot will use its built-in writing instructions."
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </label>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={saveSettings}
              disabled={saving || generating || testingApi}
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-3 text-sm font-semibold text-white hover:bg-purple-500 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Bot Settings'}
            </button>
            <button
              type="button"
              onClick={generateDraft}
              disabled={saving || generating || testingApi}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-white/5 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {generating ? 'Generating...' : 'Create Draft Now'}
            </button>
            <button
              type="button"
              onClick={testApi}
              disabled={saving || generating || testingApi}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-white/5 disabled:opacity-50"
            >
              <Wifi className="h-4 w-4" />
              {testingApi ? 'Checking...' : 'Test Gemini API'}
            </button>
          </div>
        </>
      )}

      {message && (
        <p className={`text-sm ${messageIsError ? 'text-red-300' : 'text-emerald-300'}`}>
          {message}
        </p>
      )}
    </section>
  );
};
