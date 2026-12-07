import { redirect } from 'next/navigation';
import { getMe, ROLE_LABEL } from '@/lib/roles';
import { setRole, createAccount, deleteAccount } from '../../actions';
import ConfirmButton from '@/components/admin/Confirm';

export const metadata = { title: 'Team' };
export default async function Team({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const sp = await searchParams;
  const { sb, role, user } = await getMe();
  if (role !== 'admin') redirect('/admin');
  const { data } = await sb.from('profiles').select('*').order('created_at');
  return (<><h1>Team</h1>
    {sp.error && <div className="note err">{sp.error}</div>}{sp.saved && <div className="note ok">{sp.saved}</div>}
    <div className="panel form">
      <h2>Add a Person</h2>
      <p className="muted" style={{ maxWidth: 720 }}>Create an account for someone who will write articles. They can start right away: write drafts and submit them to you. They cannot publish anything.</p>
      <form action={createAccount} className="form">
        <div className="two">
          <div><label htmlFor="full_name">Full Name</label><input id="full_name" name="full_name" className="field" required /></div>
          <div><label htmlFor="email">Email</label><input id="email" name="email" type="email" className="field" required /></div>
        </div>
        <div className="two">
          <div><label htmlFor="password">Temporary Password (at least 10 characters)</label><input id="password" name="password" className="field" minLength={10} required autoComplete="off" /></div>
          <div><label htmlFor="role">Role</label>
            <select id="role" name="role" className="field" defaultValue="contributor" disabled={role !== 'admin'}>
              <option value="contributor">Contributor (writes and submits)</option><option value="super_program_admin">Super Program Administrator (programmes, events, videos, people lists; submits articles)</option><option value="program_admin">Program Administrator (events and experts only)</option><option value="editor">Editor (reviews and publishes)</option><option value="admin">Admin (everything, including messages and the team)</option>
            </select></div>
        </div>
        <div><button className="btn">Create Account</button></div>
        <p className="hint">Send them the address of this admin, their email and the temporary password. They can change the password under My Account.</p>
      </form>
    </div>
    <table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th /></tr></thead><tbody>
      {data?.map((p) => (<tr key={p.id}><td>{p.full_name}</td><td>{p.email}</td><td>
        {role === 'admin' ? (
          <form action={setRole} style={{ display: 'flex', gap: 8 }}><input type="hidden" name="id" value={p.id} />
            <select name="role" defaultValue={p.role} className="field" style={{ width: 230, padding: 8 }}><option value="contributor">Contributor</option><option value="program_admin">Program Administrator</option><option value="super_program_admin">Super Program Administrator</option><option value="editor">Editor</option><option value="admin">Admin</option></select>
            <button className="btn ghost sm">Update</button></form>
        ) : ROLE_LABEL[p.role]}</td>
        <td>{role === 'admin' && p.id !== user.id && (
          <form action={deleteAccount}><input type="hidden" name="id" value={p.id} /><ConfirmButton message={`Remove the account for ${p.email}? They will no longer be able to log in.`}>Remove</ConfirmButton></form>)}</td></tr>))}</tbody></table>
    <p className="hint" style={{ marginTop: 14 }}>Contributors write and submit articles. Editors also review and publish them and manage videos, experts and events. A Super Program Administrator manages videos, experts, events, registrations and subscribers, and can submit articles but not publish or edit others. A Program Administrator manages experts and events only. Only the admin sees Messages and manages the team.</p></>);
}
