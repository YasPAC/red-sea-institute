import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Dashboard' };

export default async function Dashboard() {
  const sb = await supabaseServer();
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
  const { data: geo } = await sb.rpc('reads_by_country', { days: 30 });
  const nm = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
  const country = (c: string) => (c === 'Unknown' ? 'Unknown' : nm?.of(c) ?? c);
  const sum = (k: string) => rows.reduce((n, r) => n + Number(r[k] ?? 0), 0);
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
        <Tile n={pub} l="Published Articles" h="/admin/articles" /><Tile n={drafts} l="Drafts" h="/admin/articles" /><Tile n={sched} l="Scheduled" h="/admin/articles" />
        <Tile n={experts} l="Experts and Staff" h="/admin/experts" /><Tile n={events} l="Events" h="/admin/events" /><Tile n={vids} l="Videos" h="/admin/videos" />
        <Tile n={msgs} l="Unhandled Messages" h="/admin/messages" /><Tile n={subs} l="Subscribers" h="/admin/subscribers" />
      </div>
      <div className="panel" style={{ marginTop: 24 }}>
        <h2>Most Read in the Last 30 Days</h2>
        <p className="muted" style={{ marginBottom: 12 }}>{sum('views')} reads and {sum('shares')} shares in total, all articles.</p>
        {topRows.length ? (<table className="tbl"><thead><tr><th>Article</th><th>Last 7 Days</th><th>Last 30 Days</th><th>All Time</th><th>Shares</th></tr></thead><tbody>
          {topRows.map((r: any) => (<tr key={r.id}><td><Link href={`/admin/articles/${r.id}`}>{r.title}</Link></td><td>{Number(r.views_7d)}</td><td>{Number(r.views_30d)}</td><td>{Number(r.views)}</td><td>{Number(r.shares)}</td></tr>))}</tbody></table>)
          : <p className="muted">No reads yet. They appear here once visitors open your articles.</p>}
      </div>
      <div className="panel">
        <h2>Where Readers Are (Last 30 Days)</h2>
        {geo?.length ? (<table className="tbl"><thead><tr><th>Country</th><th>Reads</th><th>Shares</th></tr></thead><tbody>
          {geo.map((g: any) => (<tr key={g.country}><td>{country(g.country)}</td><td>{Number(g.reads)}</td><td>{Number(g.shares)}</td></tr>))}</tbody></table>)
          : <p className="muted">No data yet.</p>}
      </div>
    </>
  );
}
