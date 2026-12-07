import { requireAccess } from '@/lib/roles';
import { supabaseServer } from '@/lib/supabase/server';
import EventForm from '@/components/admin/EventForm';
export const metadata = { title: 'Add an Event' };
export default async function New({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAccess('events');
  const sp = await searchParams;
  const { data: people } = await (await supabaseServer()).from('experts').select('id,name,title,photo_url').order('name');
  return (<><h1>Add an Event</h1>{sp.error && <div className="note err">{sp.error}</div>}<EventForm people={people ?? []} /></>);
}
