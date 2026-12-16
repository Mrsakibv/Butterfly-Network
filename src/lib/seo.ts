export const SITE_URL = 'https://butterfly.cc.cd';

interface SeoConfig {
  title: string;
  description: string;
  index?: boolean;
}

const routeSeo: Record<string, SeoConfig> = {
  '/': {
    title: 'Butterfly Network | Minecraft Server Network',
    description:
      'Join Butterfly Network for Skyblock, BedWars, SkyWars, Survival, Lifesteal and more. Java and Bedrock IP: play.butterfly.cc.cd.',
  },
  '/games': {
    title: 'Minecraft Game Modes | Butterfly Network',
    description:
      'Explore Butterfly Network game modes including Skyblock, BedWars, SkyWars, Survival and Lifesteal.',
  },
  '/how-to-play': {
    title: 'How to Join Butterfly Network',
    description:
      'Connect to Butterfly Network on Java or Bedrock Minecraft using the server IP play.butterfly.cc.cd.',
  },
  '/leaderboard': {
    title: 'Leaderboards | Butterfly Network',
    description:
      'View Butterfly Network players, rankings, seasons and server statistics.',
  },
  '/store': {
    title: 'Minecraft Store | Butterfly Network',
    description:
      'Browse Butterfly Network ranks and in-game packages for Java and Bedrock players.',
  },
  '/store/rank-comparison': {
    title: 'Compare Ranks | Butterfly Network',
    description:
      'Compare Butterfly Network ranks and choose the package that fits your gameplay.',
  },
  '/faq': {
    title: 'FAQ & Help | Butterfly Network',
    description:
      'Find answers about joining Butterfly Network, supported Minecraft editions and server features.',
  },
  '/rules': {
    title: 'Server Rules | Butterfly Network',
    description:
      'Read the official Butterfly Network Minecraft server rules and community guidelines.',
  },
  '/contact': {
    title: 'Contact | Butterfly Network',
    description:
      'Contact the Butterfly Network team for support, questions and server assistance.',
  },
  '/events': {
    title: 'Events | Butterfly Network',
    description:
      'View upcoming Butterfly Network tournaments, community events and special activities.',
  },
  '/gallery': {
    title: 'Gallery | Butterfly Network',
    description:
      'Explore screenshots and highlights from the Butterfly Network Minecraft community.',
  },
  '/commands': {
    title: 'In-Game Commands | Butterfly Network',
    description:
      'Browse the available Butterfly Network Minecraft commands and their uses.',
  },
  '/vote': {
    title: 'Vote for Butterfly Network',
    description:
      'Vote for Butterfly Network and support the server while earning in-game rewards.',
  },
  '/terms': {
    title: 'Terms of Service | Butterfly Network',
    description:
      'Read the terms of service for using Butterfly Network services and accounts.',
  },
  '/players': {
    title: 'Players Online | Butterfly Network',
    description:
      'Check Butterfly Network players and live server activity.',
  },
  '/privacy': {
    title: 'Privacy Policy | Butterfly Network',
    description:
      'Learn how Butterfly Network collects, uses and protects personal information.',
  },
  '/blog': {
    title: 'Blog & News | Butterfly Network',
    description:
      'Read the latest Butterfly Network news, updates, events and Minecraft server announcements.',
  },
  '/memories': {
    title: 'Season Memories | Butterfly Network',
    description:
      'Explore Butterfly Network seasons, achievements and memorable community moments.',
  },
  '/apply': {
    title: 'Staff Applications | Butterfly Network',
    description:
      'Apply to join the Butterfly Network staff and help manage the Minecraft community.',
  },
  '/more': {
    title: 'More | Butterfly Network',
    description:
      'Discover more Butterfly Network pages, resources and community services.',
  },
  '/social': {
    title: 'Community Social Feed | Butterfly Network',
    description:
      'Explore the Butterfly Network community feed and player discussions.',
  },
};

const privatePrefixes = [
  '/admin',
  '/login',
  '/login-required',
  '/afk',
  '/profile',
  '/apply/form',
  '/update-password',
  '/store/checkout',
  '/store/order-confirmation',
];

function setMetaTag(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);

  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.setAttribute('content', content);
}

export function updateSeo(path: string, pageOverride?: Partial<SeoConfig>) {
  const isPrivate = privatePrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  const matchedConfig =
    routeSeo[path] ||
    (path.startsWith('/games/') && {
      title: 'Minecraft Game Mode | Butterfly Network',
      description:
        'View details, features and information for this Butterfly Network Minecraft game mode.',
    }) ||
    (path.startsWith('/store/product/') && {
      title: 'Minecraft Store Item | Butterfly Network',
      description:
        'View this Butterfly Network Minecraft store rank or package and its included features.',
    }) ||
    (path.startsWith('/blog/') && {
      title: 'Butterfly Network Blog',
      description:
        'Read news, guides and gaming updates from Butterfly Network.',
    }) ||
    {
      title: 'Page Not Found | Butterfly Network',
      description:
        'The requested Butterfly Network page could not be found.',
      index: false,
    };

  const config: SeoConfig = isPrivate
    ? {
        title: 'Butterfly Network',
        description: 'Private Butterfly Network account or administration page.',
        index: false,
      }
    : { ...matchedConfig, ...pageOverride };

  const normalizedPath =
    path === '/' ? '/' : `/${path.replace(/^\/+|\/+$/g, '')}`;
  const canonicalUrl = `${SITE_URL}${normalizedPath === '/' ? '/' : normalizedPath}`;

  document.title = config.title;
  setMetaTag('meta[name="description"]', 'name', 'description', config.description);
  setMetaTag('meta[name="robots"]', 'name', 'robots', config.index === false
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', config.title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', config.description);
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', config.title);
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', config.description);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalUrl;
}
