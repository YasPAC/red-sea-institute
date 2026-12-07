import Link from 'next/link';
import { requireAccess } from '@/lib/roles';
import { markSeen } from '@/lib/adminSeen';

export const metadata = { title: 'Registrations' };
const dayOf = (iso: string, tz: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString('en-GB', { timeZone: tz || 'UTC', ...o });

export default async function Regs({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const sp = await searchParams;
  const { sb, user, role } = await requireAccess('registrations');
  await markSeen('registrations');
  const all = ['admin', 'super_program_admin'].includes(role);
  let eq = sb.from('events').select('id,title,starts_at,timezone,location,format,status,created_by').order('starts_at', { ascending: false });
  if (!all) eq = eq.eq('created_by', user.id);
  const [{ data: events }, { data: regs }] = await Promise.all([eq, sb.from('registrations').select('*').order('created_at', { ascending: false }).limit(5000)]);
  const list = events ?? [];
  const byEvent = (id: string) => (regs ?? []).filter((r: any) => r.event_id === id);
  const cur = sp.event ? list.find((e) => e.id === sp.event) : null;

  if (cur) {
    const rows = byEvent(cur.id);
    const inPerson = rows.filter((r: any) => r.attendance === 'In person').length;
    const online = rows.filter((r: any) => r.attendance === 'Online').length;
    return (<>
      <Link href="/admin/registrations" className="rg-back">← All events</Link>
      <div className="rg-head">
        <div><h1 style={{ margin: 0 }}>{cur.title}</h1>
          <p className="muted" style={{ margin: '6px 0 0' }}>{dayOf(cur.starts_at, cur.timezone, { day: 'numeric', month: 'long', year: 'numeric' })}{cur.location ? ` · ${cur.location}` : ''} · {rows.length} registered{rows.length ? ` (${inPerson} in person, ${online} online)` : ''}</p></div>
        <div className="rg-acts">
          {rows.length > 0 && <a className="btn ghost" href={`/admin/registrations/export?event=${cur.id}`}>Download List</a>}
          <Link className="btn ghost" href={`/admin/events/${cur.id}`}>View Event</Link></div>
      </div>
      <table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Organisation</th><th>Attending</th><th>Questions</th></tr></thead><tbody>
        {rows.map((r: any) => (<tr key={r.id}><td>{r.first_name} {r.last_name}</td><td>{r.email}</td><td>{r.organisation}</td><td>{r.attendance}</td><td>{r.questions}</td></tr>))}
        {!rows.length && <tr><td colSpan={5} className="muted">No one has registered for this event yet.</td></tr>}</tbody></table>
    </>);
  }

  const now = Date.now();
  return (<>
    <h1 style={{ marginBottom: 20 }}>Event Registrations</h1>
    {list.length ? (<div className="rg-grid">{list.map((e) => { const n = byEvent(e.id).length; const past = new Date(e.starts_at).getTime() < now;
      return (<Link key={e.id} href={`/admin/registrations?event=${e.id}`} className="rg-card">
        <div className="cd-cal"><b>{dayOf(e.starts_at, e.timezone, { day: '2-digit' })}</b><span>{dayOf(e.starts_at, e.timezone, { month: 'short' })}</span></div>
        <div><strong>{e.title}</strong><em className={n ? 'ok' : ''}>{n} registered{past ? ' · Held' : ''}{e.status === 'draft' ? ' · Draft' : ''}</em></div></Link>); })}</div>)
      : <p className="muted">{all ? 'No events yet.' : 'You have not created any events yet. Registrations for your events appear here.'}</p>}
  </>);
}
