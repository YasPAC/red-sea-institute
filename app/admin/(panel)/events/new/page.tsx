import EventForm from '@/components/admin/EventForm';
export const metadata = { title: 'Add an Event' };
export default async function New({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (<><h1>Add an Event</h1>{sp.error && <div className="note err">{sp.error}</div>}<EventForm /></>);
}
