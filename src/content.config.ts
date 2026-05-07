import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { XMLParser } from 'fast-xml-parser';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SUBSTACK_FEED = 'https://parastoofalakaflaki.substack.com/feed';
const FEED_CACHE_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  'data',
  'substack-feed.xml',
);

async function fetchFeedXml(): Promise<string | null> {
  try {
    const res = await fetch(SUBSTACK_FEED, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) {
      console.warn(`[blog] Substack feed live fetch HTTP ${res.status}`);
      return null;
    }
    return await res.text();
  } catch (err) {
    console.warn(`[blog] Substack feed live fetch failed: ${err}`);
    return null;
  }
}

function readCachedFeedXml(): string | null {
  if (!existsSync(FEED_CACHE_PATH)) return null;
  try {
    return readFileSync(FEED_CACHE_PATH, 'utf8');
  } catch (err) {
    console.warn(`[blog] Cached Substack feed read failed: ${err}`);
    return null;
  }
}

const home = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/home' }),
  schema: z.object({
    tagline: z.string(),
    affiliations: z.string(),
    email: z.string().email().optional(),
    linkedin: z.string().url().optional(),
    github: z.string().optional(),
    talks: z
      .array(
        z.object({
          title: z.string(),
          venue: z.string().optional(),
          date: z.string().optional(),
          url: z.string().optional(),
        }),
      )
      .nullable()
      .optional(),
  }),
});

const research = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/research' }),
  schema: z.object({
    title: z.string(),
    authors: z.array(z.string()),
    venue: z.string(),
    date: z.coerce.date(),
    arxiv: z.string().url().optional(),
    doi: z.string().url().optional(),
    pdf: z.string().url().optional(),
    code: z.string().url().optional(),
    project: z.string().url().optional(),
    bibtex: z.string().optional(),
  }),
});

const cdata = (v: unknown): string => {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if ('__cdata' in o) return String(o.__cdata);
    if ('#text' in o) return String(o['#text']);
  }
  return '';
};

const blog = defineCollection({
  loader: async () => {
    const xml = (await fetchFeedXml()) ?? readCachedFeedXml();
    if (!xml) {
      console.warn('[blog] No Substack feed available (live + cache both empty)');
      return [];
    }
    try {
      const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '',
        cdataPropName: '__cdata',
      });
      const data = parser.parse(xml);
      const channel = data?.rss?.channel;
      if (!channel) return [];

      const channelImage: string = cdata(channel.image?.url);
      const itemsRaw = channel.item ?? [];
      const items: unknown[] = Array.isArray(itemsRaw) ? itemsRaw : [itemsRaw];

      return items
        .map((raw) => raw as Record<string, any>)
        .filter((item) => {
          const link = cdata(item.link).trim();
          const title = cdata(item.title).trim().toLowerCase();
          return !link.endsWith('/p/coming-soon') && title !== 'coming soon';
        })
        .map((item, idx) => {
          const link = cdata(item.link).trim();
          const enclosureUrl = item.enclosure?.url ? String(item.enclosure.url) : '';
          const isFallbackCover =
            !enclosureUrl ||
            enclosureUrl === channelImage ||
            /_144x144\.(png|jpe?g|webp)(\?|$)/i.test(enclosureUrl);
          const slug =
            link.split('/p/')[1]?.replace(/\/$/, '') || `post-${idx}`;

          return {
            id: slug,
            title: cdata(item.title).trim(),
            link,
            pubDate: cdata(item.pubDate),
            description: cdata(item.description).trim(),
            cover: isFallbackCover ? null : enclosureUrl,
          };
        });
    } catch (err) {
      console.warn(`[blog] Substack feed fetch failed: ${err}; rendering empty list`);
      return [];
    }
  },
  schema: z.object({
    title: z.string(),
    link: z.string().url(),
    pubDate: z.coerce.date(),
    description: z.string().optional(),
    cover: z.string().nullable().optional(),
  }),
});

const now = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/now' }),
  schema: z.object({
    date: z.coerce.date(),
    confidence: z.enum(['speculative', 'working hypothesis', 'settled']).optional(),
  }),
});

const notes = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/notes' }),
  schema: z.object({
    date: z.coerce.date(),
    kind: z.enum(['book', 'note']).default('note'),
    confidence: z.enum(['speculative', 'working hypothesis', 'settled']).optional(),
    title: z.string().optional(),
    author: z.string().optional(),
    rating: z.number().min(1).max(5).optional(),
  }),
});

export const collections = { home, research, blog, now, notes };
