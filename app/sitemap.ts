import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/util';
import { getArticles, getExperts } from '@/lib/data';
import { PROGRAMMES } from '@/lib/programmes';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [a, e] = await Promise.all([getArticles({}), getExperts()]);
  const fixed = ['', '/publications', '/experts', '/research', '/about', '/about/mission-vision', '/about/core-values', '/forum', '/contact', '/register', ...PROGRAMMES.map((p) => `/research/${p.slug}`)];
  return [
    ...fixed.map((p) => ({ url: SITE + p })),
    ...a.items.map((x) => ({ url: `${SITE}/publications/${x.slug}`, lastModified: x.published_at ?? undefined })),
    ...e.map((x) => ({ url: `${SITE}/experts/${x.slug}` })),
  ];
}
