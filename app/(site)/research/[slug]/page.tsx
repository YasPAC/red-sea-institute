import { notFound } from 'next/navigation';
import Html from '@/components/Html';
import { geopolitical_competition_, maritime_security_, geoeconomics_, climate_resilience_ } from '@/lib/design/pages/static';
import { PROGRAMMES } from '@/lib/programmes';

const PAGES: Record<string, () => string> = {
  'geopolitical-competition': geopolitical_competition_, 'maritime-security': maritime_security_,
  geoeconomics: geoeconomics_, 'climate-resilience': climate_resilience_,
};
export const generateStaticParams = () => PROGRAMMES.map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = (await params).slug; return { title: PROGRAMMES.find((p) => p.slug === s)?.title ?? 'Research' };
}
export default async function Programme({ params }: { params: Promise<{ slug: string }> }) {
  const fn = PAGES[(await params).slug];
  if (!fn) notFound();
  return <Html html={fn()} />;
}
