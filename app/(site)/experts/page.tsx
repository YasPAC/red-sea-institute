import Html from '@/components/Html';
import { experts } from '@/lib/design/pages/experts';
import { getExperts, getExtraTags } from '@/lib/data';

export const metadata = { title: 'Experts' };
const PER = 12;
type SP = Record<string, string | string[] | undefined>;
const one = (v: SP[string]) => String((Array.isArray(v) ? v[0] : v) ?? '');

export default async function Experts({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = { q: one(sp.q), region: one(sp.region), topic: one(sp.topic), role: one(sp.role), letter: one(sp.letter).slice(0, 1).toUpperCase() };
  const all = await getExperts(f);
  const extra = await getExtraTags('experts');
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const pages = Math.max(1, Math.ceil(all.length / PER));
  const filtered = !!(f.q || f.region || f.topic || f.role || f.letter);
  const href = (n: number) => { const u = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]); u.set('page', String(n)); return `/experts?${u}`; };
  return <Html html={experts({ f, extraTopics: extra.topics, extraRegions: extra.regions, items: all.slice((page - 1) * PER, page * PER), total: filtered || all.length ? all.length : 12, page, pages, filtered, href })} />;
}
