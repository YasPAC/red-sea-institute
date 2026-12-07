import { requireAccess } from '@/lib/roles';
import { markSeen } from '@/lib/adminSeen';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Subscribers' };
export default async function Subs() {
  await requireAccess('subscribers');
  await markSeen('subscribers');
  const { data, count } = await (await supabaseServer()).from('subscribers').select('*', { count: 'exact' }).order('created_at', { ascending: false }).limit(500);
  return (<><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}><h1>Subscribers ({count ?? 0})</h1><a className="btn ghost" href="/admin/subscribers/export">Download CSV</a></div>
    <table className="tbl"><thead><tr><th>Email</th><th>Subscribed</th></tr></thead><tbody>
      {data?.map((s) => (<tr key={s.id}><td>{s.email}</td><td>{new Date(s.created_at).toLocaleDateString('en-GB')}</td></tr>))}
      {!data?.length && <tr><td colSpan={2} className="muted">No subscribers yet.</td></tr>}</tbody></table></>);
}
