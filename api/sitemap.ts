import { createClient } from '@supabase/supabase-js';
import { toBlogSlug } from './blog-ai-logic';

const SITE_URL = 'https://butterfly.cc.cd';

const staticRoutes = [
  '/',
  '/games',
  '/how-to-play',
  '/leaderboard',
  '/store',
  '/store/rank-comparison',
  '/blog',
  '/events',
  '/memories',
  '/gallery',
  '/faq',
  '/rules',
  '/commands',
  '/vote',
  '/players',
  '/apply',
  '/contact',
  '/terms',
  '/privacy',
  '/more',
];

type SitemapRequest = { method?: string };
type SitemapResponse = {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => SitemapResponse;
  send: (body: string) => void;
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default async function handler(
  req: SitemapRequest,
  res: SitemapResponse
) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(405).send('Method not allowed.');
  }

  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(503).send('Sitemap data source is not configured.');
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: posts, error } = await supabase
    .from('site_page_items')
    .select('title, extra, created_at, updated_at')
    .eq('page_key', 'blog')
    .eq('is_visible', true)
    .neq('item_type', 'blog_ai_settings');

  if (error) {
    console.error('[Sitemap] Could not load published blog posts:', error);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(500).send('Could not generate sitemap.');
  }

  const entries = staticRoutes.map((route) => {
    const loc = `${SITE_URL}${route === '/' ? '/' : route}`;
    return `  <url><loc>${escapeXml(loc)}</loc></url>`;
  });
  const blogEntries = (posts ?? [])
    .map((post) => {
      const extra =
        post.extra && typeof post.extra === 'object'
          ? (post.extra as Record<string, unknown>)
          : {};
      const title = typeof post.title === 'string' ? post.title : '';
      const storedSlug = typeof extra.slug === 'string' ? extra.slug : '';
      const slug = storedSlug || toBlogSlug(title.split('|')[0] || title);
      if (!slug) return null;

      const loc = `${SITE_URL}/blog/${encodeURIComponent(slug)}`;
      const dateValue =
        typeof post.updated_at === 'string' && post.updated_at
          ? post.updated_at
          : post.created_at;
      const lastmodTag =
        typeof dateValue === 'string' && !Number.isNaN(Date.parse(dateValue))
          ? `<lastmod>${escapeXml(new Date(dateValue).toISOString())}</lastmod>`
          : '';

      return `  <url><loc>${escapeXml(loc)}</loc>${lastmodTag}</url>`;
    })
    .filter((entry): entry is string => entry !== null);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    ...blogEntries,
    '</urlset>',
  ].join('\n');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
  return res.status(200).send(req.method === 'HEAD' ? '' : xml);
}
