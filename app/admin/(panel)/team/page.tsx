import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { setRole } from '../../actions';

export const metadata = { title: 'Team' };
export default async function Team() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from('profiles').select('role').eq('id', user!.id).single();
  if (me?.role !== 'admin') redirect('/admin');
  const { data } = await sb.from('profiles').select('*').order('created_at');
  return (<><h1>Team</h1>
    <p className="muted" style={{ margin: '6px 0 20px', maxWidth: 680 }}>To add a new editor: Supabase dashboard → Authentication → Users → Add user → Invite. They will appear here after they first sign in. Admins can also manage this list.</p>
    <table className="tbl"><thead><tr><th>Email</th><th>Role</th><th /></tr></thead><tbody>
      {data?.map((p) => (<tr key={p.id}><td>{p.email}</td><td>{p.role}</td><td>
        <form action={setRole} style={{ display: 'flex', gap: 8 }}><input type="hidden" name="id" value={p.id} />
          <select name="role" defaultValue={p.role} className="field" style={{ width: 130, padding: 8 }}><option value="editor">editor</option><option value="admin">admin</option></select>
          <button className="btn ghost sm">Update</button></form></td></tr>))}</tbody></table></>);
}
