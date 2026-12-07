import { requireAccess } from '@/lib/roles';
import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';


export const metadata = { title: 'Experts and Staff' };
export default async function Experts() {
  await requireAccess('experts');
  const sb = await supabaseServer();
  const { data } = await sb.from('experts').select('*').order('sort_order').order('name');
  return (<>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}><h1>Experts and Staff</h1><Link className="btn" href="/admin/experts/new">Add a Person</Link></div>
    <table className="tbl"><thead><tr><th /><th>Name</th><th>Title</th><th>Group</th><th>Visible</th></tr></thead><tbody>
      {data?.map((e: any) => (<tr key={e.id}><td style={{ width: 60 }}><div style={{ width: 44, height: 44, borderRadius: '50%', background: '#E8E8E3 center/cover', backgroundImage: e.photo_url ? `url(${e.photo_url})` : undefined }} /></td>
        <td><Link href={`/admin/experts/${e.id}`} style={{ fontWeight: 600 }}>{e.name}</Link></td><td>{e.title}</td><td>{e.role_group}</td><td>{e.published ? 'Yes' : 'Hidden'}</td></tr>))}
      {!data?.length && <tr><td colSpan={5} className="muted">No one added yet.</td></tr>}
    </tbody></table></>);
}
