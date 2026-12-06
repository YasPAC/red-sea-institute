import Link from 'next/link';
import { getMe } from '@/lib/roles';

export const metadata = { title: 'Dashboard' };

export default async function Dashboard() {
  const { sb, isEditor, name } = await getMe();
  if (!isEditor) {
    const { data: mine } = await sb.from('articles').select('id,title,status,review_note').order('updated_at', { ascending: false });
    const back = (mine ?? []).filter((a) => a.status === 'changes_requested');
    return (<><h1>Welcome, {name}</h1>
      <p className="muted" style={{ margin: '6px 0 22px' }}>Write your article, edit it together with others, and submit it when it is ready. Your editor approves it before it goes live.</p>
      <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}><Link className="btn" href="/admin/articles/new">Write an Article</Link><Link className="btn ghost" href="/admin/articles">My Articles</Link></div>
      {back.length > 0 && <div className="panel"><h2>Changes Requested</h2>{back.map((a) => <p key={a.id} style={{ margin: '8px 0' }}><Link href={`/admin/articles/${a.id}`} style={{ fontWeight: 600 }}>{a.title}</Link><br /><span className="muted">{a.review_note}</span></p>)}</div>}
      <div className="panel"><h2>Your Articles</h2><p className="muted">{(mine ?? []).filter((a) => a.status === 'draft').length} drafts · {(mine ?? []).filter((a) => a.status === 'in_review').length} submitted · {(mine ?? []).filter((a) => a.status === 'published').length} published</p></div></>);
  }
  const count = async (t: string, f?: (q: any) => any) => { let q = sb.from(t).select('*', { count: 'exact', head: true }); if (f) q = f(q); return (await q).count ?? 0; };
  const [pub, drafts, sched, experts, events, vids, msgs, subs] = await Promise.all([
    count('articles', (q) => q.eq('status', 'published')), count('articles', (q) => q.eq('status', 'draft')), count('articles', (q) => q.eq('status', 'scheduled')),
    count('experts'), count('events'), count('videos'), count('contact_messages', (q) => q.eq('handled', false)), count('subscribers'),
  ]);
  const { data: st } = await sb.rpc('article_stats');
  const rows: any[] = st ?? [];
  const ids = rows.filter((r) => Number(r.views_30d) > 0).sort((a, b) => Number(b.views_30d) - Number(a.views_30d)).slice(0, 5).map((r) => r.article_id);
  const { data: top } = ids.length ? await sb.from('articles').select('id,title').in('id', ids) : { data: [] as any[] };
  const topRows = ids.map((id) => ({ id, title: top?.find((t: any) => t.id === id)?.title ?? '', ...rows.find((r) => r.article_id === id) }));
  const sum = (k: string) => rows.reduce((n, r) => n + Number(r[k] ?? 0), 0);
  const review = await count('articles', (q) => q.eq('status', 'in_review'));
  const Tile = ({ n, l, h }: { n: number; l: string; h: string }) => (<Link href={h} className="panel" style={{ margin: 0, display: 'block' }}><div style={{ fontSize: 34, fontWeight: 500 }}>{n}</div><div className="muted">{l}</div></Link>);
  return (
    <>
      <h1>Welcome</h1>
      <p className="muted">Everything you publish here appears on the website automatically.</p>
      <div style={{ display: 'flex', gap: 12, margin: '22px 0', flexWrap: 'wrap' }}>
        <Link className="btn" href="/admin/articles/new">Write an Article</Link>
        <Link className="btn ghost" href="/admin/videos/new">Upload a Take Five Video</Link>
        <Link className="btn ghost" href="/admin/events/new">Add an Event</Link>
        <Link className="btn ghost" href="/admin/experts/new">Add an Expert</Link>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 16 }}>
        <Tile n={pub} l="Published Articles" h="/admin/articles" />{review > 0 && <Tile n={review} l="Waiting for Approval" h="/admin/articles" />}<Tile n={drafts} l="Drafts" h="/admin/articles" /><Tile n={sched} l="Scheduled" h="/admin/articles" />
        <Tile n={experts} l="Experts and Staff" h="/admin/experts" /><Tile n={events} l="Events" h="/admin/events" /><Tile n={vids} l="Videos" h="/admin/videos" />
        <Tile n={msgs} l="Unhandled Messages" h="/admin/messages" /><Tile n={subs} l="Subscribers" h="/admin/subscribers" />
      </div>
      <div className="panel" style={{ marginTop: 24 }}>
        <h2>Most Read in the Last 30 Days</h2>
        <p className="muted" style={{ marginBottom: 12 }}>{sum('views')} reads and {sum('shares')} shares in total. Click an article to see countries and share channels.</p>
        {topRows.length ? (<table className="tbl"><thead><tr><th>Article</th><th>Last 7 Days</th><th>Last 30 Days</th><th>All Time</th><th>Shares</th></tr></thead><tbody>
          {topRows.map((r: any) => (<tr key={r.id}><td><Link href={`/admin/articles/${r.id}/insights`}>{r.title}</Link></td><td>{Number(r.views_7d)}</td><td>{Number(r.views_30d)}</td><td>{Number(r.views)}</td><td>{Number(r.shares)}</td></tr>))}</tbody></table>)
          : <p className="muted">No reads yet. They appear here once visitors open your articles.</p>}
      </div>
    </>
  );
}
