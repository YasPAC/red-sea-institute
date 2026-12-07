import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getMe, STATUS_LABEL } from '@/lib/roles';
import { fmtDate } from '@/lib/util';

export const metadata = { title: 'Articles' };
export default async function Articles({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const sp = await searchParams;
  const { sb, isEditor, user, can } = await getMe();
  if (!can.articles) redirect('/admin');
  const { data } = await sb.from('articles').select('id,title,type,status,published_at,featured,slug,created_by,submitted_at,review_note').order('created_at', { ascending: false });
  const { data: st } = await sb.rpc(isEditor ? 'article_stats' : 'my_article_stats');
  const stats = new Map<string, any>((st ?? []).map((x: any) => [x.article_id, x]));
  const { data: people } = await sb.from('profiles').select('id,email,full_name');
  const who = (id: string | null) => { const p = people?.find((x) => x.id === id); return p ? p.full_name || p.email : ''; };
  const review = (data ?? []).filter((a) => a.status === 'in_review');
  const [{ data: docs }, { data: mem }] = await Promise.all([
    sb.from('documents').select('id,title,owner_id,updated_at,article_id,from_article_id').order('updated_at', { ascending: false }),
    sb.from('document_members').select('document_id,user_id').eq('user_id', user.id),
  ]);
  const memIds = new Set((mem ?? []).map((m: any) => m.document_id));
  const myDocs = (docs ?? []).filter((d: any) => !d.article_id && (d.owner_id === user.id || memIds.has(d.id)));
  const docFor = (aid: string) => (docs ?? []).find((d: any) => d.from_article_id === aid)?.id as string | undefined;
  const isMine = (a: any) => a.created_by === user.id && ['draft', 'changes_requested'].includes(a.status);
  const myDrafts = (data ?? []).filter(isMine);
  const rest = (data ?? []).filter((a) => !isMine(a));
  const Pill = ({ s }: { s: string }) => <span className={`pill ${s}`}>{STATUS_LABEL[s] ?? s}</span>;
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}><h1>{isEditor ? 'Articles' : 'My Articles'}</h1><div style={{ display: 'flex', gap: 10 }}><Link className="btn" href="/admin/articles/new">New Article</Link></div></div>
      {sp.saved && <div className="note ok">{sp.saved}</div>}
      {(myDrafts.length > 0 || myDocs.length > 0) && (
        <div className="panel" style={{ borderTopColor: '#D45A1F' }}>
          <h2>My Drafts</h2>
          <p className="muted" style={{ margin: '0 0 12px', fontSize: 14 }}>Articles you have started and Word Documents you created or are co-writing.</p>
          <table className="tbl"><tbody>
            {myDrafts.map((a) => (<tr key={a.id}>
              <td><Link href={`/admin/articles/${a.id}`} style={{ fontWeight: 600 }}>{a.title || 'Untitled'}</Link><div className="muted" style={{ fontSize: 13 }}>Article · {a.type}</div></td>
              <td><Pill s={a.status} /></td>
              <td><div className="row-actions"><Link className="btn sm" href={a.status === 'changes_requested' && docFor(a.id) ? `/admin/documents/${docFor(a.id)}` : `/admin/articles/${a.id}`}>{a.status === 'changes_requested' && docFor(a.id) ? 'Open Word Document' : 'Continue'}</Link></div></td></tr>))}
            {myDocs.map((d: any) => (<tr key={d.id}>
              <td><Link href={`/admin/documents/${d.id}`} style={{ fontWeight: 600 }}>{d.title}</Link><div className="muted" style={{ fontSize: 13 }}>Word Document · {d.owner_id === user.id ? 'Created by you' : `Co-writing with ${who(d.owner_id) || 'a colleague'}`} · Edited {fmtDate(d.updated_at)}</div></td>
              <td><span className="pill">Word Document</span></td>
              <td><div className="row-actions"><Link className="btn sm" href={`/admin/documents/${d.id}`}>Open</Link></div></td></tr>))}
          </tbody></table>
        </div>)}
      {isEditor && review.length > 0 && (
        <div className="panel" style={{ borderTopColor: '#2F6F8F' }}>
          <h2>Waiting for Your Approval ({review.length})</h2>
          <table className="tbl"><tbody>
            {review.map((a) => (<tr key={a.id}>
              <td><Link href={`/admin/articles/${a.id}`} style={{ fontWeight: 600 }}>{a.title}</Link><div className="muted" style={{ fontSize: 13 }}>By {who(a.created_by) || 'Unknown'}{a.submitted_at ? ` · Submitted ${fmtDate(a.submitted_at)}` : ''}</div></td>
              <td><div className="row-actions"><Link className="btn sm" href={`/admin/articles/${a.id}`}>Review</Link></div></td></tr>))}
          </tbody></table>
        </div>)}
      <table className="tbl"><thead><tr><th>Title</th><th>Type</th><th>Status</th><><th>Published On</th><th>Reads</th><th>Shares</th></><th /></tr></thead><tbody>
        {rest.map((a) => (<tr key={a.id}>
          <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Link href={a.status === 'published' ? `/admin/articles/${a.id}/insights` : `/admin/articles/${a.id}`} style={{ fontWeight: 600 }}>{a.title}</Link>{a.featured && <span className="pill" style={{ flex: 'none', whiteSpace: 'nowrap' }}>Featured</span>}</div>
            {isEditor && a.created_by && <div className="muted" style={{ fontSize: 13 }}>{who(a.created_by)}</div>}</td>
          <td style={{ textTransform: 'uppercase', letterSpacing: '.06em', fontSize: 13, fontWeight: 600 }}>{a.type}</td><td><Pill s={a.status} /></td>
          <><td>{fmtDate(a.published_at)}</td><td>{Number(stats.get(a.id)?.views ?? 0)}</td><td>{Number(stats.get(a.id)?.shares ?? 0)}</td></>
          <td><div className="row-actions">
            {a.status === 'published' && <Link className="btn ghost sm" href={`/admin/articles/${a.id}/insights`}>Insights</Link>}
            <Link className="btn ghost sm" href={`/admin/articles/${a.id}`}>{isEditor || ['draft', 'changes_requested'].includes(a.status) ? 'Edit' : 'View'}</Link>
            {a.status === 'published' && <a className="btn ghost sm" href={`/publications/${a.slug}`} target="_blank">View ↗</a>}</div></td></tr>))}
        {!rest.length && <tr><td colSpan={8} className="muted">{isEditor ? 'No articles yet.' : 'You have no articles yet. Press New Article to start one.'}</td></tr>}
      </tbody></table>
    </>
  );
}
