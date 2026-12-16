export interface BlogAiSettings {
  enabled: boolean;
  previewMode: boolean;
  intervalDays: number;
  publishTime: string;
  language: 'both' | 'bengali' | 'english';
  researchTrends: boolean;
  topics: string;
  customInstruction: string;
}

export interface BlogAiStatus {
  lastRunAt: string | null;
  lastRunStatus: 'success' | 'failed' | 'skipped' | null;
  lastRunMessage: string | null;
  lastApiCheckAt: string | null;
  lastApiStatus: 'connected' | 'failed' | null;
  lastApiMessage: string | null;
}

export const DEFAULT_BLOG_AI_SETTINGS: BlogAiSettings = {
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

export const DEFAULT_BLOG_AI_STATUS: BlogAiStatus = {
  lastRunAt: null,
  lastRunStatus: null,
  lastRunMessage: null,
  lastApiCheckAt: null,
  lastApiStatus: null,
  lastApiMessage: null,
};

export const BLOG_AI_TIME_ZONE = 'Asia/Dhaka';

export function normalizeBlogAiSettings(
  value: unknown
): BlogAiSettings {
  const extra =
    value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {};
  const language =
    extra.language === 'bengali' || extra.language === 'english'
      ? extra.language
      : 'both';
  const oldPostsPerWeek = Number(extra.postsPerWeek);
  const requestedInterval = Number(extra.intervalDays);
  const time =
    typeof extra.publishTime === 'string' &&
    /^(?:[01]\d|2[0-3]):00$/.test(extra.publishTime)
      ? extra.publishTime
      : DEFAULT_BLOG_AI_SETTINGS.publishTime;

  return {
    enabled: extra.enabled === true,
    previewMode:
      typeof extra.previewMode === 'boolean'
        ? extra.previewMode
        : extra.autoPublish !== true,
    intervalDays: Number.isFinite(requestedInterval)
      ? Math.max(1, Math.min(30, Math.floor(requestedInterval)))
      : Number.isFinite(oldPostsPerWeek) && oldPostsPerWeek > 0
        ? Math.max(1, Math.min(30, Math.ceil(7 / oldPostsPerWeek)))
        : DEFAULT_BLOG_AI_SETTINGS.intervalDays,
    publishTime: time,
    language,
    researchTrends: extra.researchTrends !== false,
    topics:
      typeof extra.topics === 'string' && extra.topics.trim()
        ? extra.topics.trim().slice(0, 1200)
        : DEFAULT_BLOG_AI_SETTINGS.topics,
    customInstruction:
      typeof extra.customInstruction === 'string'
        ? extra.customInstruction.trim().slice(0, 2000)
        : '',
  };
}

export function normalizeBlogAiStatus(value: unknown): BlogAiStatus {
  const extra =
    value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {};

  return {
    lastRunAt:
      typeof extra.lastRunAt === 'string' ? extra.lastRunAt : null,
    lastRunStatus:
      extra.lastRunStatus === 'success' ||
      extra.lastRunStatus === 'failed' ||
      extra.lastRunStatus === 'skipped'
        ? extra.lastRunStatus
        : null,
    lastRunMessage:
      typeof extra.lastRunMessage === 'string' ? extra.lastRunMessage : null,
    lastApiCheckAt:
      typeof extra.lastApiCheckAt === 'string' ? extra.lastApiCheckAt : null,
    lastApiStatus:
      extra.lastApiStatus === 'connected' || extra.lastApiStatus === 'failed'
        ? extra.lastApiStatus
        : null,
    lastApiMessage:
      typeof extra.lastApiMessage === 'string' ? extra.lastApiMessage : null,
  };
}

export function getDateInTimeZone(
  date: Date,
  timeZone = BLOG_AI_TIME_ZONE
): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function isScheduledHour(
  date: Date,
  publishTime: string,
  timeZone = BLOG_AI_TIME_ZONE
): boolean {
  const localHour = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  return localHour === publishTime.slice(0, 2);
}

export function hasIntervalElapsed(
  lastGeneratedAt: string | null,
  intervalDays: number,
  now: Date,
  timeZone = BLOG_AI_TIME_ZONE
): boolean {
  if (!lastGeneratedAt) return true;

  const previousDate = new Date(lastGeneratedAt);
  if (Number.isNaN(previousDate.getTime())) return true;

  const todayKey = getDateInTimeZone(now, timeZone);
  const previousKey = getDateInTimeZone(previousDate, timeZone);
  const [todayYear, todayMonth, todayDay] = todayKey.split('-').map(Number);
  const [previousYear, previousMonth, previousDay] = previousKey.split('-').map(Number);
  const todayUtc = Date.UTC(todayYear, todayMonth - 1, todayDay);
  const previousUtc = Date.UTC(previousYear, previousMonth - 1, previousDay);

  return (todayUtc - previousUtc) / 86400000 >= intervalDays;
}

export function toBlogSlug(title: string): string {
  return title
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}
