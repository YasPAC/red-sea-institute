import { notFound } from 'next/navigation';
import Html from '@/components/Html';
import { article } from '@/lib/design/pages/article';
import { getArticle, getArticles } from '@/lib/data';
import { cleanHtml } from '@/lib/util';

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const a = await getArticle((await params).slug);
  if (!a) return { title: 'Not found' };
  return { title: a.title, description: a.summary ?? undefined, openGraph: { title: a.title, description: a.summary ?? undefined, images: a.hero_image_url ? [a.hero_image_url] : undefined, type: 'article' as const } };
}

export default async function ArticlePage({ params }: P) {
  const a = await getArticle((await params).slug);
  if (!a) notFound();
  const rel = await getArticles({ limit: 6, topics: a.topics.length ? a.topics : undefined });
  let related = rel.items.filter((x) => x.id !== a.id);
  if (related.length < 3) related = [...related, ...(await getArticles({ limit: 6 })).items.filter((x) => x.id !== a.id && !related.some((r) => r.id === x.id))];
  return <Html html={article({ article: a, bodyHtml: cleanHtml(a.body_html), related: related.slice(0, 3) })} />;
}
