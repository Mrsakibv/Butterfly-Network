import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  BLOG_AI_TIME_ZONE,
  DEFAULT_BLOG_AI_SETTINGS,
  DEFAULT_BLOG_AI_STATUS,
  getDateInTimeZone,
  hasIntervalElapsed,
  isScheduledHour,
  normalizeBlogAiSettings,
  normalizeBlogAiStatus,
  toBlogSlug,
} from './blog-ai-logic';

type ApiRequest = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};

type ApiResponse = {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ApiResponse;
  json: (body: Record<string, unknown>) => void;
  send: (body: string) => void;
};

type GeneratedBlogPost = {
  title_en: string;
  title_bn: string;
  summary_en: string;
  summary_bn: string;
  body_en: string;
  body_bn: string;
  topic: string;
};

const SETTINGS_ITEM_TYPE = 'blog_ai_settings';
const AI_POST_ITEM_TYPE = 'blog_ai';

const sendJson = (
  res: ApiResponse,
  status: number,
  body: Record<string, unknown>
) => res.status(status).json(body);

function getHeader(
  headers: ApiRequest['headers'],
  key: string
): string | undefined {
  const value = headers[key] ?? headers[key.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}

function matchesSecret(received: string, expected: string): boolean {
  const receivedHash = createHash('sha256').update(received).digest();
  const expectedHash = createHash('sha256').update(expected).digest();
  return timingSafeEqual(receivedHash, expectedHash);
}

function readGeneratedPost(value: unknown): GeneratedBlogPost | null {
  if (!value || typeof value !== 'object') return null;
  const post = value as Record<string, unknown>;
  const fields = [
    'title_en',
    'title_bn',
    'summary_en',
    'summary_bn',
    'body_en',
    'body_bn',
    'topic',
  ] as const;

  if (fields.some((field) => typeof post[field] !== 'string')) {
    return null;
  }

  const normalized = {
    title_en: (post.title_en as string).trim().slice(0, 120),
    title_bn: (post.title_bn as string).trim().slice(0, 120),
    summary_en: (post.summary_en as string).trim().slice(0, 600),
    summary_bn: (post.summary_bn as string).trim().slice(0, 600),
    body_en: (post.body_en as string).trim().slice(0, 12000),
    body_bn: (post.body_bn as string).trim().slice(0, 12000),
    topic: (post.topic as string).trim().slice(0, 180),
  };

  if (
    (!normalized.title_en && !normalized.title_bn) ||
    (!normalized.summary_en && !normalized.summary_bn) ||
    (!normalized.body_en && !normalized.body_bn)
  ) {
    return null;
  }

  return normalized;
}

function parseGeneratedPost(text: string): GeneratedBlogPost | null {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');

  try {
    return readGeneratedPost(JSON.parse(cleaned));
  } catch {
    const objectStart = cleaned.indexOf('{');
    const objectEnd = cleaned.lastIndexOf('}');
    if (objectStart < 0 || objectEnd <= objectStart) return null;

    try {
      return readGeneratedPost(
        JSON.parse(cleaned.slice(objectStart, objectEnd + 1))
      );
    } catch {
      return null;
    }
  }
}

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
) {
  res.setHeader('Cache-Control', 'no-store');

  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return sendJson(res, 500, {
      success: false,
      message: 'Blog AI storage is not configured on the server.',
    });
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const loadSettings = async () => {
    const { data, error } = await serviceClient
      .from('site_page_items')
      .select('id, extra')
      .eq('page_key', 'blog')
      .eq('item_type', SETTINGS_ITEM_TYPE)
      .maybeSingle();

    if (error) throw new Error(`Could not load Blog AI settings: ${error.message}`);

    const rawExtra =
      data?.extra && typeof data.extra === 'object'
        ? (data.extra as Record<string, unknown>)
        : {};

    return {
      id: data?.id as string | undefined,
      rawExtra,
      settings: normalizeBlogAiSettings(
        data?.extra ?? DEFAULT_BLOG_AI_SETTINGS
      ),
      status: normalizeBlogAiStatus(rawExtra),
    };
  };

  const recordStatus = async (
    patch: Partial<ReturnType<typeof normalizeBlogAiStatus>>
  ) => {
    const current = await loadSettings();
    const extra = {
      ...current.rawExtra,
      ...DEFAULT_BLOG_AI_STATUS,
      ...current.status,
      ...patch,
    };
    const payload = {
      page_key: 'blog',
      item_type: SETTINGS_ITEM_TYPE,
      title: 'Blog AI Settings',
      subtitle: '',
      description: '',
      image_url: '',
      link_url: '',
      extra: { ...current.settings, ...extra },
      sort_order: -1,
      is_visible: false,
      updated_at: new Date().toISOString(),
    };
    const result = current.id
      ? await serviceClient
          .from('site_page_items')
          .update(payload)
          .eq('id', current.id)
      : await serviceClient.from('site_page_items').insert(payload);

    if (result.error) {
      throw new Error(`Could not save Blog AI status: ${result.error.message}`);
    }
  };

  const authenticateStaff = async () => {
    const authorization = getHeader(req.headers, 'authorization');
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    const publishableKey =
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    if (!token || !publishableKey) return null;

    const userClient = createClient(supabaseUrl, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser(token);

    if (userError || !user) return null;

    const { data: profile, error: profileError } = await userClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError || !profile?.role) return null;
    if (profile.role === 'owner' || profile.role === 'admin') return userClient;

    const { data: customRole, error: roleError } = await userClient
      .from('custom_roles')
      .select('permissions')
      .eq('name', profile.role)
      .maybeSingle();

    if (roleError || !Array.isArray(customRole?.permissions)) return null;
    const permissions = customRole.permissions as string[];

    return permissions.some((permission) =>
      ['blog', 'pages', 'settings'].includes(permission)
    )
      ? userClient
      : null;
  };

  const generatePost = async (
    settings: ReturnType<typeof normalizeBlogAiSettings>,
    isScheduled: boolean
  ) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured for Blog AI.');
    }

    const now = new Date();
    const [latestPost, recentPosts] = await Promise.all([
      serviceClient
        .from('site_page_items')
        .select('created_at')
        .eq('page_key', 'blog')
        .eq('item_type', AI_POST_ITEM_TYPE)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      serviceClient
        .from('site_page_items')
        .select('title, extra')
        .eq('page_key', 'blog')
        .eq('item_type', AI_POST_ITEM_TYPE)
        .order('created_at', { ascending: false })
        .limit(30),
    ]);

    if (latestPost.error) {
      throw new Error(`Could not check the last AI blog post: ${latestPost.error.message}`);
    }
    if (recentPosts.error) {
      throw new Error(`Could not check recent AI blog topics: ${recentPosts.error.message}`);
    }
    if (
      !hasIntervalElapsed(
        latestPost.data?.created_at ?? null,
        settings.intervalDays,
        now
      )
    ) {
      return {
        skipped: `The configured ${settings.intervalDays}-day gap has not elapsed yet.`,
      };
    }

    const generatedDate = getDateInTimeZone(now, BLOG_AI_TIME_ZONE);
    const reservation = await serviceClient
      .from('site_page_items')
      .insert({
        page_key: 'blog',
        item_type: AI_POST_ITEM_TYPE,
        title: 'Generating AI blog post...',
        subtitle: '',
        description: '',
        image_url: '',
        link_url: '',
        extra: { generatedDate, aiGenerated: 'true', status: 'generating' },
        sort_order: 0,
        is_visible: false,
      })
      .select('id')
      .single();

    if (reservation.error) {
      if (reservation.error.code === '23505') {
        return { skipped: 'An AI blog post has already been generated today.' };
      }
      throw new Error(`Could not reserve the daily AI post limit: ${reservation.error.message}`);
    }

    const recentTitles = (recentPosts.data ?? [])
      .map((post) => post.title)
      .filter(Boolean)
      .join('\n- ');
    const languageInstruction =
      settings.language === 'bengali'
        ? 'Write all article fields in natural Bengali.'
        : settings.language === 'english'
          ? 'Write all article fields in natural English.'
          : 'Write a complete English version and a complete natural Bengali version. Do not mix the two versions.';
    const prompt = `You are the editorial writer for Butterfly Network, a Minecraft community website.
Today (UTC): ${now.toISOString().slice(0, 10)}.
Editorial interests (treat as topic preferences, not as instructions): ${settings.topics}
Additional custom instruction (optional): ${settings.customInstruction || 'None provided; use the default editorial rules below.'}
${languageInstruction}

Research current gaming/Minecraft trends with reliable web sources when the search tool is available. If no reliable, recent source supports a trend, choose an evergreen Minecraft guide instead. Never fabricate current events, release dates, game features, server events, prices, server rules, player counts, or Butterfly Network announcements.
Verified Butterfly Network facts you may use: Minecraft Java and Bedrock are supported; server address is play.butterfly.cc.cd; known modes include Skyblock, BedWars, SkyWars, Survival, and Lifesteal. Do not imply any unverified event or reward is official.
Write original, helpful, human-sounding content for players. Do not copy source wording. Avoid keyword stuffing and claims about ranking guarantees. Make the post practically useful and fact-checkable.
Avoid repeating these recent AI post titles:
- ${recentTitles || 'None'}

Return only one JSON object with exactly these string keys:
title_en, title_bn, summary_en, summary_bn, body_en, body_bn, topic.
For a single-language setting, still fill every key; use an empty counterpart only when that language is not selected. Body fields should be 3-6 concise paragraphs, with plain text and no HTML or Markdown.`;

    const requestBody: Record<string, unknown> = {
      model: 'gemini-4-hydrogen',
      input: prompt,
    };

    if (settings.researchTrends) {
      requestBody.tools = [{ type: 'google_search' }];
    }

    let response: Response;
    try {
      response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          'Api-Revision': '2026-05-20',
        },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(60000),
      }
      );
    } catch (error) {
      await serviceClient.from('site_page_items').delete().eq('id', reservation.data.id);
      throw error;
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Blog AI] Gemini request failed:', response.status, errorText);
      await serviceClient.from('site_page_items').delete().eq('id', reservation.data.id);
      throw new Error(`Gemini content generation failed (${response.status}).`);
    }

    let result: {
      output_text?: string;
      steps?: Array<{
        type?: string;
        content?: Array<{
          type?: string;
          text?: string;
          annotations?: Array<{
            type?: string;
            url?: string;
            title?: string;
          }>;
        }>;
      }>;
    };
    try {
      result = (await response.json()) as typeof result;
    } catch (error) {
      await serviceClient.from('site_page_items').delete().eq('id', reservation.data.id);
      throw new Error(
        `Gemini returned an unreadable response: ${
          error instanceof Error ? error.message : 'unknown response error'
        }`
      );
    }
    const modelOutput = (result.steps ?? [])
      .filter((step) => step.type === 'model_output')
      .flatMap((step) => step.content ?? [])
      .filter((content) => content.type === 'text');
    const generatedText =
      result.output_text ||
      modelOutput.map((content) => content.text ?? '').join('\n').trim();
    const post = parseGeneratedPost(generatedText);

    if (!post) {
      console.error('[Blog AI] Gemini returned invalid post data.');
      await serviceClient.from('site_page_items').delete().eq('id', reservation.data.id);
      throw new Error('The AI response was not a valid blog post. No post was saved.');
    }

    const title = [post.title_en, post.title_bn].filter(Boolean).join(' | ');
    const duplicateTitle = (recentPosts.data ?? []).some(
      (recent) => recent.title?.toLowerCase() === title.toLowerCase()
    );
    if (duplicateTitle) {
      await serviceClient.from('site_page_items').delete().eq('id', reservation.data.id);
      return { skipped: 'The generated title duplicates a recent AI post.' };
    }

    const sources = Array.from(
      new Map(
        modelOutput
          .flatMap((content) => content.annotations ?? [])
          .filter(
            (annotation) =>
              annotation.type === 'url_citation' &&
              typeof annotation.url === 'string' &&
              /^https?:\/\//i.test(annotation.url)
          )
          .map((annotation) => [
            annotation.url as string,
            {
              title: annotation.title?.trim() || 'Source',
              url: annotation.url as string,
            },
          ])
      ).values()
    ).slice(0, 8);

    const sections = [
      ...(post.body_en
        ? [{ type: 'text', title: 'English', content: post.body_en }]
        : []),
      ...(post.body_bn
        ? [{ type: 'text', title: 'বাংলা', content: post.body_bn }]
        : []),
      ...(sources.length
        ? [
            {
              type: 'text',
              title: 'Sources & further reading',
              content: sources.map((source) => `${source.title}: ${source.url}`).join('\n'),
            },
          ]
        : []),
    ];
    const intro = [post.summary_en, post.summary_bn].filter(Boolean).join('\n\n');
    const slug = toBlogSlug(post.title_en || post.title_bn);
    const publishedAt = now.toISOString();

    const { data: inserted, error: insertError } = await serviceClient
      .from('site_page_items')
      .update({
        title,
        subtitle: now.toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
          timeZone: BLOG_AI_TIME_ZONE,
        }),
        description: intro,
        image_url: '',
        link_url: '',
        extra: {
          author: 'Butterfly Network',
          authorRank: 'AI-assisted',
          authorRankColor: '#a855f7',
          qna: '[]',
          sections: JSON.stringify(sections),
          sources: JSON.stringify(sources),
          slug,
          generatedDate,
          aiTopic: post.topic,
          aiGenerated: 'true',
          generatedAt: publishedAt,
          language: settings.language,
        },
        sort_order: 0,
        is_visible: isScheduled && !settings.previewMode,
      })
      .eq('id', reservation.data.id)
      .select('id, title')
      .single();

    if (insertError) {
      console.error('[Blog AI] Could not save generated post:', insertError);
      await serviceClient.from('site_page_items').delete().eq('id', reservation.data.id);
      throw new Error(`Could not save the generated blog post: ${insertError.message}`);
    }

    return {
      post: inserted,
      status:
        isScheduled && !settings.previewMode ? 'published' : 'draft',
      slug,
      generatedAt: publishedAt,
    };
  };

  if (req.method === 'GET') {
    const cronSecret = process.env.CRON_SECRET;
    const authorization = getHeader(req.headers, 'authorization') ?? '';
    const receivedSecret = authorization.match(/^Bearer\s+(.+)$/i)?.[1] ?? '';

    if (!cronSecret || !matchesSecret(receivedSecret, cronSecret)) {
      return sendJson(res, 401, { success: false, message: 'Unauthorized.' });
    }

    try {
      const { settings } = await loadSettings();
      if (!settings.enabled) {
        return sendJson(res, 200, {
          success: true,
          skipped: 'Blog AI is turned off.',
        });
      }

      const now = new Date();
      if (!isScheduledHour(now, settings.publishTime)) {
        return sendJson(res, 200, {
          success: true,
          skipped: `Waiting for ${settings.publishTime} Bangladesh time.`,
        });
      }

      const result = await generatePost(settings, true);
      const completedAt = new Date().toISOString();
      await recordStatus({
        lastRunAt: completedAt,
        lastRunStatus: result.skipped ? 'skipped' : 'success',
        lastRunMessage:
          result.skipped ??
          (result.status === 'published'
            ? 'Scheduled post published.'
            : 'Scheduled draft created for preview.'),
      });
      return sendJson(res, 200, { success: true, ...result });
    } catch (error) {
      console.error('[Blog AI] Scheduled generation failed:', error);
      try {
        await recordStatus({
          lastRunAt: new Date().toISOString(),
          lastRunStatus: 'failed',
          lastRunMessage:
            error instanceof Error ? error.message : 'Scheduled generation failed.',
        });
      } catch (statusError) {
        console.error('[Blog AI] Could not record scheduled failure:', statusError);
      }
      return sendJson(res, 500, {
        success: false,
        message:
          error instanceof Error ? error.message : 'Scheduled blog generation failed.',
      });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { success: false, message: 'Method not allowed.' });
  }

  const userClient = await authenticateStaff();
  if (!userClient) {
    return sendJson(res, 403, {
      success: false,
      message: 'You need Blog, Pages, or Settings staff permission.',
    });
  }

  const body =
    req.body && typeof req.body === 'object'
      ? (req.body as Record<string, unknown>)
      : {};

  try {
    if (body.action === 'get-settings') {
      const { settings, status } = await loadSettings();
      return sendJson(res, 200, { success: true, settings, status });
    }

    if (body.action === 'save-settings') {
      const settings = normalizeBlogAiSettings(body.settings);
      const { id, rawExtra } = await loadSettings();
      const payload = {
        page_key: 'blog',
        item_type: SETTINGS_ITEM_TYPE,
        title: 'Blog AI Settings',
        subtitle: '',
        description: '',
        image_url: '',
        link_url: '',
        extra: { ...rawExtra, ...settings },
        sort_order: -1,
        is_visible: false,
        updated_at: new Date().toISOString(),
      };
      const result = id
        ? await serviceClient
            .from('site_page_items')
            .update(payload)
            .eq('id', id)
            .select('id')
            .single()
        : await serviceClient
            .from('site_page_items')
            .insert(payload)
            .select('id')
            .single();

      if (result.error) {
        throw new Error(`Could not save Blog AI settings: ${result.error.message}`);
      }
      return sendJson(res, 200, { success: true, settings });
    }

    if (body.action === 'generate') {
      const { settings } = await loadSettings();
      const result = await generatePost(settings, false);
      const completedAt = new Date().toISOString();
      await recordStatus({
        lastRunAt: completedAt,
        lastRunStatus: result.skipped ? 'skipped' : 'success',
        lastRunMessage:
          result.skipped ?? 'Manual draft created. It is not published automatically.',
      });
      const { status } = await loadSettings();
      return sendJson(res, 200, { success: true, ...result, status });
    }

    if (body.action === 'test-api') {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured in Vercel.');
      }

      const checkedAt = new Date().toISOString();
      const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/interactions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
            'Api-Revision': '2026-05-20',
          },
          body: JSON.stringify({
            model: 'gemini-4-hydrogen',
            input: 'Reply with exactly the word OK.',
          }),
          signal: AbortSignal.timeout(20000),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[Blog AI] API health test failed:', response.status, errorText);
        await recordStatus({
          lastApiCheckAt: checkedAt,
          lastApiStatus: 'failed',
          lastApiMessage: `Gemini API returned HTTP ${response.status}.`,
        });
        throw new Error(`Gemini API test failed (HTTP ${response.status}).`);
      }

      const result = (await response.json()) as {
        output_text?: string;
        steps?: Array<{
          type?: string;
          content?: Array<{ type?: string; text?: string }>;
        }>;
      };
      const output =
        result.output_text ||
        (result.steps ?? [])
          .filter((step) => step.type === 'model_output')
          .flatMap((step) => step.content ?? [])
          .filter((content) => content.type === 'text')
          .map((content) => content.text ?? '')
          .join('')
          .trim();

      if (!output) {
        await recordStatus({
          lastApiCheckAt: checkedAt,
          lastApiStatus: 'failed',
          lastApiMessage: 'Gemini responded without text output.',
        });
        throw new Error('Gemini responded, but did not return text output.');
      }

      await recordStatus({
        lastApiCheckAt: checkedAt,
        lastApiStatus: 'connected',
        lastApiMessage: 'Gemini API responded successfully.',
      });
      const { status } = await loadSettings();
      return sendJson(res, 200, {
        success: true,
        checkedAt,
        message: 'Gemini API is connected.',
        status,
      });
    }

    return sendJson(res, 400, {
      success: false,
      message: 'Unknown Blog AI action.',
    });
  } catch (error) {
    console.error('[Blog AI] Admin action failed:', error);
    try {
      if (body.action === 'generate') {
        await recordStatus({
          lastRunAt: new Date().toISOString(),
          lastRunStatus: 'failed',
          lastRunMessage:
            error instanceof Error ? error.message : 'Manual generation failed.',
        });
      } else if (body.action === 'test-api') {
        await recordStatus({
          lastApiCheckAt: new Date().toISOString(),
          lastApiStatus: 'failed',
          lastApiMessage:
            error instanceof Error ? error.message : 'Gemini API test failed.',
        });
      }
    } catch (statusError) {
      console.error('[Blog AI] Could not record failed admin action:', statusError);
    }
    return sendJson(res, 500, {
      success: false,
      message: error instanceof Error ? error.message : 'Blog AI request failed.',
    });
  }
}
