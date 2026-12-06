import { notFound } from 'next/navigation';
import Html from '@/components/Html';
import { expert } from '@/lib/design/pages/expert';
import { getArticles, getExpert, getExperts, getVideos } from '@/lib/data';
import { cleanHtml } from '@/lib/util';

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { const e = await getExpert((await params).slug); return { title: e?.name ?? 'Expert', description: e?.title ?? undefined }; }

export default async function ExpertPage({ params }: P) {
  const x = await getExpert((await params).slug);
  if (!x) notFound();
  const [pubs, videos, others] = await Promise.all([getArticles({ expertId: x.id, limit: 8 }), getVideos(3, x.id), getExperts()]);
  const mine = new Set(x.expertise);
  const related = others.filter((o) => o.id !== x.id).sort((a, b) => b.expertise.filter((t) => mine.has(t)).length - a.expertise.filter((t) => mine.has(t)).length).slice(0, 4);
  return <Html html={expert({ expert: { ...x, bio_html: cleanHtml(x.bio_html ?? '') }, pubs: pubs.items, pubTotal: pubs.total, videos, related })} />;
}
