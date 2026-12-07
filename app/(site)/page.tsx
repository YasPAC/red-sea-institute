import Html from '@/components/Html';
import { home } from '@/lib/design/pages/home';
import { getArticles, getEvents, getFeatured, getVideos } from '@/lib/data';

export const revalidate = 60;

export default async function Home() {
  const [featured, latest, videos, events] = await Promise.all([getFeatured(), getArticles({ limit: 5 }), getVideos(1), getEvents(true)]);
  const lastPast = events.length ? undefined : (await getEvents(false))[0];
  const shown = lastPast ? [lastPast] : events;
  const cards = latest.items.filter((a) => a.id !== featured?.id).slice(0, 4);
  return <Html html={home({ featured, cards, video: videos[0] ?? null, event: events[0] ?? null, events: shown, past: !!lastPast })} />;
}
