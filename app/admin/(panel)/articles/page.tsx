import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { fmtDate } from '@/lib/util';

export const metadata = { title: 'Articles' };
export default async function Articles() {
  const sb = await supabaseServer();
  const { data } = await sb.from('articles').select('id,title,type,status,published_at,featured,slug').order('created_at', { ascending: false });
  const { data: st } = await sb.rpc('article_stats');
  const stats = new Map<string, any>((st ?? []).map((x: any) => [x.article_id, x]));
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}><h1>Articles</h1><Link className="btn" href="/admin/articles/new">New Article</Link></div>
      <table className="tbl"><thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Published On</th><th>Reads</th><th>Shares</th><th /></tr></thead><tbody>
        {data?.map((a) => (<tr key={a.id}>
          <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Link href={`/admin/articles/${a.id}/insights`} style={{ fontWeight: 600 }}>{a.title}</Link>{a.featured && <span className="pill" style={{ flex: 'none', whiteSpace: 'nowrap' }}>Featured</span>}</div></td>
          <td style={{ textTransform: 'uppercase', letterSpacing: '.06em', fontSize: 13, fontWeight: 600 }}>{a.type}</td><td><span className={`pill ${a.status}`}>{a.status}</span></td><td>{fmtDate(a.published_at)}</td><td>{Number(stats.get(a.id)?.views ?? 0)}</td><td>{Number(stats.get(a.id)?.shares ?? 0)}</td>
          <td><div className="row-actions"><Link className="btn ghost sm" href={`/admin/articles/${a.id}/insights`}>Insights</Link><Link className="btn ghost sm" href={`/admin/articles/${a.id}`}>Edit</Link>{a.status === 'published' && <a className="btn ghost sm" href={`/publications/${a.slug}`} target="_blank">View ↗</a>}</div></td></tr>))}
        {!data?.length && <tr><td colSpan={7} className="muted">No articles yet.</td></tr>}
      </tbody></table>
    </>
  );
}
