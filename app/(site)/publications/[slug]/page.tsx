import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Html from '@/components/Html';
import { article } from '@/lib/design/pages/article';
import { getArticle, getArticles } from '@/lib/data';
import { cleanHtml } from '@/lib/util';

export const revalidate = 60;
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = (await params).slug;
  const a = await getArticle(slug);
  if (!a) return { title: 'Not found' };
  const url = `/publications/${a.slug}`;
  const desc = a.summary ?? undefined;
  const authors = (a.authors ?? []).map((x: any) => x.name);
  return {
    title: a.title, description: desc, alternates: { canonical: url },
    authors: authors.map((name: string) => ({ name })),
    openGraph: {
      type: 'article', url, siteName: 'Red Sea Institute', title: a.title, description: desc, locale: 'en_GB',
      publishedTime: a.published_at ?? undefined, authors, section: a.type, tags: [...(a.topics ?? []), ...(a.regions ?? [])],
      // With a main image we point at it; without one, Next uses the generated branded card (opengraph-image.tsx) for this article.
      ...(a.hero_image_url ? { images: [{ url: a.hero_image_url, alt: a.hero_caption || a.title }] } : {}),
    },
    twitter: { card: 'summary_large_image', title: a.title, description: desc, ...(a.hero_image_url ? { images: [a.hero_image_url] } : {}) },
  };
}

export default async function ArticlePage({ params }: P) {
  const a = await getArticle((await params).slug);
  if (!a) notFound();
  const rel = await getArticles({ limit: 6, topics: a.topics.length ? a.topics : undefined });
  let related = rel.items.filter((x) => x.id !== a.id);
  if (related.length < 3) related = [...related, ...(await getArticles({ limit: 6 })).items.filter((x) => x.id !== a.id && !related.some((r) => r.id === x.id))];
  return <Html html={article({ article: a, bodyHtml: cleanHtml(a.body_html), related: related.slice(0, 3) })} />;
}
