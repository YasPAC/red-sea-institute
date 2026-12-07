import { requireAccess } from '@/lib/roles';
import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { fmtDate } from '@/lib/util';

export const metadata = { title: 'Take Five Videos' };
export default async function Videos() {
  await requireAccess('videos');
  const { data } = await (await supabaseServer()).from('videos').select('*, expert:experts(name)').order('created_at', { ascending: false });
  return (<>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}><h1>Take Five Videos</h1><Link className="btn" href="/admin/videos/new">Upload a Video</Link></div>
    <table className="tbl"><thead><tr><th>Title</th><th>Expert</th><th>Video</th><th>Website</th><th>Date</th></tr></thead><tbody>
      {data?.map((v: any) => (<tr key={v.id}><td><Link href={`/admin/videos/${v.id}`} style={{ fontWeight: 600 }}>{v.title}</Link></td><td>{v.expert?.name}</td>
        <td><span className={`pill ${v.mux_status}`}>{v.mux_status}</span></td><td><span className={`pill ${v.status}`}>{v.status}</span></td><td>{fmtDate(v.published_at)}</td></tr>))}
      {!data?.length && <tr><td colSpan={5} className="muted">No videos yet.</td></tr>}
    </tbody></table></>);
}
