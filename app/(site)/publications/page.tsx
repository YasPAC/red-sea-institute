import Html from '@/components/Html';
import { publications } from '@/lib/design/pages/publications';
import { getArticles, getExtraTags } from '@/lib/data';

export const metadata = { title: 'Publications' };
const PER = 6;
const TYPE_OK = ['Policy brief', 'Report', 'Working paper', 'Commentary', 'Explainer', 'Data', 'Podcast', 'Analysis'];
type SP = Record<string, string | string[] | undefined>;
const arr = (v: SP[string]) => (v == null ? [] : Array.isArray(v) ? v : [v]).filter(Boolean) as string[];

export default async function Publications({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = { q: String(arr(sp.q)[0] ?? ''), type: arr(sp.type).filter((t) => TYPE_OK.includes(t)), topic: arr(sp.topic), region: arr(sp.region), year: String(arr(sp.year)[0] ?? ''), sort: sp.sort === 'old' ? 'old' : 'new' };
  const page = Math.max(1, Number(arr(sp.page)[0]) || 1);
  const { items, total } = await getArticles({ q: f.q, types: f.type, topics: f.topic, regions: f.region, year: f.year || undefined, sort: f.sort as 'new' | 'old', limit: PER, offset: (page - 1) * PER });
  const extra = await getExtraTags('articles');
  const pages = Math.max(1, Math.ceil(total / PER));
  const now = new Date().getFullYear();
  const years = Array.from({ length: now - 2023 }, (_, i) => String(now - i));
  const filtered = !!(f.q || f.type.length || f.topic.length || f.region.length || f.year);
  const href = (n: number) => {
    const u = new URLSearchParams();
    if (f.q) u.set('q', f.q);
    f.type.forEach((v) => u.append('type', v)); f.topic.forEach((v) => u.append('topic', v)); f.region.forEach((v) => u.append('region', v));
    if (f.year) u.set('year', f.year);
    if (f.sort === 'old') u.set('sort', 'old');
    u.set('page', String(n));
    return `/publications?${u}`;
  };
  return <Html html={publications({ f, extraTopics: extra.topics, extraRegions: extra.regions, items, total: filtered || items.length ? total : 6, page, pages, years, filtered, href })} />;
}
