import Html from '@/components/Html';
import { register_ } from '@/lib/design/pages/static';
import { getEvent, getEvents } from '@/lib/data';

export const metadata = { title: 'Event registration' };
export default async function Register({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { event } = await searchParams;
  const e = (event && (await getEvent(event))) || (await getEvents(true))[0] || null;
  return <Html html={register_({ event: e && e.registration_open ? e : e })} />;
}
