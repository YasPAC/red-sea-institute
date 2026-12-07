import { hasSupabase, supabasePublic } from './supabase/server';
import type { Article, EventRow, Expert, VideoRow } from './types';
import { CORE_TOPICS, CORE_REGIONS } from './util';

const nowIso = () => new Date().toISOString();

async function safe<T>(fallback: T, fn: () => Promise<T>): Promise<T> {
  if (!hasSupabase()) return fallback;
  try { return await fn(); } catch (e) { console.error(e); return fallback; }
}

const flatten = (rows: any[]): Article[] =>
  rows.map((r) => ({
    ...r,
    authors: (r.article_authors ?? [])
      .sort((a: any, b: any) => a.position - b.position)
      .map((x: any) => x.experts)
      .filter(Boolean)
      .concat([...(r.article_guest_authors ?? [])].sort((a: any, b: any) => a.position - b.position).map((g: any) => ({ id: g.id ?? g.name, slug: '', name: g.name, title: g.title, photo_url: g.photo_url, url: g.url, guest: true }))),
  }));

const ART_SELECT = '*, article_authors(position, experts(*)), article_guest_authors(position, name, title, url, photo_url)';

export type ArticleFilter = {
  limit?: number; offset?: number; types?: string[]; topics?: string[]; regions?: string[];
  year?: string; q?: string; featured?: boolean; sort?: 'new' | 'old'; expertId?: string; programme?: string;
};

export const getArticles = (f: ArticleFilter = {}) =>
  safe<{ items: Article[]; total: number }>({ items: [], total: 0 }, async () => {
    const sb = supabasePublic();
    let q = sb.from('articles').select(ART_SELECT, { count: 'exact' })
      .in('status', ['published', 'scheduled']).lte('published_at', nowIso());
    if (f.types?.length) q = q.in('type', f.types);
    if (f.topics?.length) q = q.overlaps('topics', f.topics);
    if (f.regions?.length) q = q.overlaps('regions', f.regions);
    if (f.programme) q = q.eq('programme', f.programme);
    if (f.featured) q = q.eq('featured', true);
    if (f.year) q = q.gte('published_at', `${f.year}-01-01`).lt('published_at', `${Number(f.year) + 1}-01-01`);
    if (f.q) { const s = f.q.replace(/[%,()]/g, ' '); q = q.or(`title.ilike.%${s}%,summary.ilike.%${s}%`); }
    q = q.order('published_at', { ascending: f.sort === 'old' });
    if (f.limit && !f.expertId) q = q.range(f.offset ?? 0, (f.offset ?? 0) + f.limit - 1);
    const { data, count, error } = await q;
    if (error) throw error;
    let items = flatten(data ?? []);
    if (f.expertId) {
      items = items.filter((a) => a.authors?.some((x) => x.id === f.expertId));
      const total = items.length;
      return { items: f.limit ? items.slice(f.offset ?? 0, (f.offset ?? 0) + f.limit) : items, total };
    }
    return { items, total: count ?? items.length };
  });

export const getArticle = (slug: string) =>
  safe<Article | null>(null, async () => {
    const { data } = await supabasePublic().from('articles').select(ART_SELECT).eq('slug', slug)
      .in('status', ['published', 'scheduled']).lte('published_at', nowIso()).maybeSingle();
    return data ? flatten([data])[0] : null;
  });

export const getFeatured = async () => {
  const f = await getArticles({ featured: true, limit: 1 });
  if (f.items[0]) return f.items[0];
  return (await getArticles({ limit: 1 })).items[0] ?? null;
};

export const getExperts = (f: { q?: string; region?: string; topic?: string; role?: string; letter?: string } = {}) =>
  safe<Expert[]>([], async () => {
    let q = supabasePublic().from('experts').select('*').eq('published', true);
    if (f.region) q = q.contains('regions', [f.region]);
    if (f.topic) q = q.contains('expertise', [f.topic]);
    if (f.role) q = q.eq('role_group', f.role);
    if (f.q) q = q.ilike('name', `%${f.q.replace(/[%,()]/g, ' ')}%`);
    const { data, error } = await q.order('sort_order').order('name');
    if (error) throw error;
    let rows = (data ?? []) as Expert[];
    const last = (n: string) => n.replace(/^(Dr|Prof)\.?\s+/i, '').split(' ').slice(-1)[0];
    if (f.letter) rows = rows.filter((e) => last(e.name).toUpperCase().startsWith(f.letter!.toUpperCase()));
    return rows;
  });

export const getExpert = (slug: string) =>
  safe<Expert | null>(null, async () => {
    const { data } = await supabasePublic().from('experts').select('*').eq('slug', slug).eq('published', true).maybeSingle();
    return (data as Expert) ?? null;
  });

const EVENT_SELECT = '*, event_speakers(*, expert:experts(slug,name,photo_url))';
const mapEvent = (e: any): EventRow => ({ ...e, speakers: (e.event_speakers ?? []).sort((a: any, b: any) => a.position - b.position) });

const endOfEvent = (e: any) => new Date(e.ends_at ?? e.starts_at).getTime();
const HOUR = 3600e3;

/** Upcoming = not yet over. An event stays "current" until one hour after it ends. Past = everything older, newest first. */
export const getEvents = (upcoming = true) =>
  safe<EventRow[]>([], async () => {
    let q = supabasePublic().from('events').select(EVENT_SELECT).eq('status', 'published');
    const cutoff = new Date(Date.now() - 3 * 24 * HOUR).toISOString();
    q = upcoming ? q.gte('starts_at', cutoff).order('starts_at') : q.order('starts_at', { ascending: false });
    const { data, error } = await q;
    if (error) throw error;
    const live = (e: any) => endOfEvent(e) + HOUR > Date.now();
    return (data ?? []).map(mapEvent).filter((e) => (upcoming ? live(e) : !live(e)));
  });

export const getEvent = (slug: string) =>
  safe<EventRow | null>(null, async () => {
    const { data } = await supabasePublic().from('events').select(EVENT_SELECT).eq('slug', slug).eq('status', 'published').maybeSingle();
    return data ? mapEvent(data) : null;
  });

export const getVideos = (limit = 12, expertId?: string) =>
  safe<VideoRow[]>([], async () => {
    let q = supabasePublic().from('videos').select('*, expert:experts(*)')
      .eq('status', 'published').eq('mux_status', 'ready').lte('published_at', nowIso());
    if (expertId) q = q.eq('expert_id', expertId);
    const { data, error } = await q.order('published_at', { ascending: false }).limit(limit);
    if (error) throw error;
    return (data ?? []) as any;
  });

/** Topics and regions beyond the always-shown core set that are in use, so the public filters can list them. */
export const getExtraTags = (kind: 'articles' | 'experts') =>
  safe<{ topics: string[]; regions: string[] }>({ topics: [], regions: [] }, async () => {
    const sb = supabasePublic();
    const rows: any[] = kind === 'articles'
      ? (await sb.from('articles').select('topics,regions').in('status', ['published', 'scheduled']).lte('published_at', nowIso())).data ?? []
      : (await sb.from('experts').select('expertise,regions').eq('published', true)).data ?? [];
    const uniq = (xs: string[], core: string[]) => [...new Set(xs)].filter((x) => x && !core.includes(x)).sort();
    return {
      topics: uniq(rows.flatMap((r) => (kind === 'articles' ? r.topics : r.expertise) ?? []), CORE_TOPICS),
      regions: uniq(rows.flatMap((r) => r.regions ?? []), CORE_REGIONS),
    };
  });
