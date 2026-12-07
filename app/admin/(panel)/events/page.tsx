import { requireAccess } from '@/lib/roles';
import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Events' };
export default async function Events() {
  await requireAccess('events');
  const { data } = await (await supabaseServer()).from('events').select('id,title,starts_at,status,location').order('starts_at', { ascending: false });
  return (<>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}><h1>Events</h1><Link className="btn" href="/admin/events/new">Add an Event</Link></div>
    <table className="tbl"><thead><tr><th>Event</th><th>Date</th><th>Location</th><th>Status</th></tr></thead><tbody>
      {data?.map((e) => (<tr key={e.id}><td><Link href={`/admin/events/${e.id}`} style={{ fontWeight: 600 }}>{e.title}</Link></td>
        <td>{new Date(e.starts_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>{e.location}</td><td><span className={`pill ${e.status}`}>{e.status}</span></td></tr>))}
      {!data?.length && <tr><td colSpan={4} className="muted">No events yet.</td></tr>}
    </tbody></table></>);
}
