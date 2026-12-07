import { requireAccess } from '@/lib/roles';
import { markSeen } from '@/lib/adminSeen';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Registrations' };
export default async function Regs() {
  const { role } = await requireAccess('registrations');
  await markSeen('registrations');
  const { data } = await (await supabaseServer()).from('registrations').select('*, event:events(title)').order('created_at', { ascending: false }).limit(500);
  return (<><h1 style={{ marginBottom: 20 }}>Event Registrations</h1>
    {!['admin', 'super_program_admin'].includes(role) && <p className="muted" style={{ marginBottom: 16 }}>You see the registrations for the events you created.</p>}
    <table className="tbl"><thead><tr><th>Event</th><th>Name</th><th>Email</th><th>Organisation</th><th>Attending</th><th>Questions</th></tr></thead><tbody>
      {data?.map((r: any) => (<tr key={r.id}><td>{r.event?.title}</td><td>{r.first_name} {r.last_name}</td><td>{r.email}</td><td>{r.organisation}</td><td>{r.attendance}</td><td>{r.questions}</td></tr>))}
      {!data?.length && <tr><td colSpan={6} className="muted">No registrations yet.</td></tr>}</tbody></table></>);
}
