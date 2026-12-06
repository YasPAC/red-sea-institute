import Link from 'next/link';
import { getMe, STATUS_LABEL } from '@/lib/roles';
import { fmtDate } from '@/lib/util';

export const metadata = { title: 'Articles' };
export default async function Articles({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const sp = await searchParams;
  const { sb, isEditor, user } = await getMe();
  const { data } = await sb.from('articles').select('id,title,type,status,published_at,featured,slug,created_by,submitted_at,review_note').order('created_at', { ascending: false });
  const { data: st } = await sb.rpc(isEditor ? 'article_stats' : 'my_article_stats');
  const stats = new Map<string, any>((st ?? []).map((x: any) => [x.article_id, x]));
  const { data: people } = await sb.from('profiles').select('id,email,full_name');
  const who = (id: string | null) => { const p = people?.find((x) => x.id === id); return p ? p.full_name || p.email : ''; };
  const review = (data ?? []).filter((a) => a.status === 'in_review');
  const Pill = ({ s }: { s: string }) => <span className={`pill ${s}`}>{STATUS_LABEL[s] ?? s}</span>;
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}><h1>{isEditor ? 'Articles' : 'My Articles'}</h1><div style={{ display: 'flex', gap: 10 }}>{isEditor && <Link className="btn ghost" href="/admin/review">Needs Review{review.length ? ` (${review.length})` : ''}</Link>}<Link className="btn" href="/admin/articles/new">New Article</Link></div></div>
      {sp.saved && <div className="note ok">{sp.saved}</div>}
      {isEditor && review.length > 0 && (
        <div className="panel" style={{ borderTopColor: '#2F6F8F' }}>
          <h2>Waiting for Your Approval ({review.length})</h2>
          <table className="tbl"><tbody>
            {review.map((a) => (<tr key={a.id}>
              <td><Link href={`/admin/articles/${a.id}`} style={{ fontWeight: 600 }}>{a.title}</Link><div className="muted" style={{ fontSize: 13 }}>By {who(a.created_by) || 'Unknown'}{a.submitted_at ? ` · submitted ${fmtDate(a.submitted_at)}` : ''}</div></td>
              <td><div className="row-actions"><Link className="btn sm" href={`/admin/articles/${a.id}`}>Review</Link></div></td></tr>))}
          </tbody></table>
        </div>)}
      <table className="tbl"><thead><tr><th>Title</th><th>Type</th><th>Status</th><><th>Published On</th><th>Reads</th><th>Shares</th></><th /></tr></thead><tbody>
        {data?.map((a) => (<tr key={a.id}>
          <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Link href={a.status === 'published' ? `/admin/articles/${a.id}/insights` : `/admin/articles/${a.id}`} style={{ fontWeight: 600 }}>{a.title}</Link>{a.featured && <span className="pill" style={{ flex: 'none', whiteSpace: 'nowrap' }}>Featured</span>}</div>
            {isEditor && a.created_by && <div className="muted" style={{ fontSize: 13 }}>{who(a.created_by)}</div>}</td>
          <td style={{ textTransform: 'uppercase', letterSpacing: '.06em', fontSize: 13, fontWeight: 600 }}>{a.type}</td><td><Pill s={a.status} /></td>
          <><td>{fmtDate(a.published_at)}</td><td>{Number(stats.get(a.id)?.views ?? 0)}</td><td>{Number(stats.get(a.id)?.shares ?? 0)}</td></>
          <td><div className="row-actions">
            {a.status === 'published' && <Link className="btn ghost sm" href={`/admin/articles/${a.id}/insights`}>Insights</Link>}
            <Link className="btn ghost sm" href={`/admin/articles/${a.id}`}>{isEditor || ['draft', 'changes_requested'].includes(a.status) ? 'Edit' : 'View'}</Link>
            {a.status === 'published' && <a className="btn ghost sm" href={`/publications/${a.slug}`} target="_blank">View ↗</a>}</div></td></tr>))}
        {!data?.length && <tr><td colSpan={8} className="muted">{isEditor ? 'No articles yet.' : 'You have no articles yet. Press New Article to start one.'}</td></tr>}
      </tbody></table>
    </>
  );
}
