import Link from 'next/link';
import { fmtDate } from '@/lib/util';

const n = (v: unknown) => Number(v ?? 0);
const fmt = (v: number) => v.toLocaleString('en-GB');

export default async function AdminDashboard({ sb, name }: { sb: any; name: string }) {
  const count = async (t: string, f?: (q: any) => any) => { let q = sb.from(t).select('*', { count: 'exact', head: true }); if (f) q = f(q); return (await q).count ?? 0; };
  const [pub, drafts, sched, review, experts, events, vids, msgs, subs, { data: st }, { data: ctry }] = await Promise.all([
    count('articles', (q) => q.eq('status', 'published')), count('articles', (q) => q.eq('status', 'draft')), count('articles', (q) => q.eq('status', 'scheduled')),
    count('articles', (q) => q.eq('status', 'in_review')), count('experts'), count('events'), count('videos'),
    count('contact_messages', (q) => q.eq('handled', false)), count('subscribers'),
    sb.rpc('article_stats'), sb.rpc('reads_by_country', { days: 30 }),
  ]);
  const rows: any[] = st ?? [];
  const sum = (k: string) => rows.reduce((t, r) => t + n(r[k]), 0);
  const topIds = rows.filter((r) => n(r.views_30d) > 0).sort((a, b) => n(b.views_30d) - n(a.views_30d)).slice(0, 5).map((r) => r.article_id);
  const { data: top } = topIds.length ? await sb.from('articles').select('id,title,published_at').in('id', topIds) : { data: [] as any[] };
  const topRows = topIds.map((id) => ({ ...(top?.find((t: any) => t.id === id) ?? {}), ...rows.find((r) => r.article_id === id) }));
  const countries: any[] = ctry ?? [];
  const cmax = Math.max(1, ...countries.map((c) => n(c.reads)));
  const nm = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
  const country = (c: string) => (c === 'Unknown' ? 'Unknown' : nm?.of(c) ?? c);
  const Tile = ({ v, l, h, c }: { v: number; l: string; h?: string; c: string }) => (
    <div className="cd-tile" style={{ borderTopColor: c }}><div className="cd-num">{fmt(v)}</div><div className="cd-label">{l}</div>{h && <div className="cd-hint">{h}</div>}</div>);
  const Chip = ({ v, l, href, hot }: { v: number; l: string; href: string; hot?: boolean }) => (
    <Link href={href} className={`cd-chip${hot && v > 0 ? ' hot' : ''}`}><b>{fmt(v)}</b><span>{l}</span></Link>);

  return (<div className="cd">
    <div className="cd-hero">
      <div><h1>Welcome, {name}</h1><p>Everything you publish here appears on the website automatically.</p></div>
      <div className="cd-actions">
        <Link className="btn orange" href="/admin/articles/new">Write an Article</Link>
        <Link className="btn ghost" href="/admin/videos/new">Upload a Video</Link>
        <Link className="btn ghost" href="/admin/events/new">Add an Event</Link>
        <Link className="btn ghost" href="/admin/experts/new">Add an Expert</Link>
      </div>
    </div>

    {review > 0 && (<Link href="/admin/review" className="review-callout"><b>{review}</b><span>{review === 1 ? 'article is' : 'articles are'} waiting for your review</span><em>Review now →</em></Link>)}

    <div className="cd-tiles">
      <Tile v={sum('views_30d')} l="Reads, Last 30 Days" h={`${fmt(sum('views_7d'))} in the last 7 days`} c="#D45A1F" />
      <Tile v={sum('views')} l="Total Reads" c="#2F6F8F" />
      <Tile v={sum('shares')} l="Total Shares" h={sum('views') ? `${(sum('shares') / sum('views') * 100).toFixed(1)}% of readers shared` : undefined} c="#6B4E9B" />
      <Tile v={pub} l="Published Articles" c="#2A7A4B" />
    </div>

    <div className="cd-chips">
      <Chip v={review} l="Waiting for Approval" href="/admin/review" hot />
      <Chip v={drafts} l="Drafts" href="/admin/articles" />
      <Chip v={sched} l="Scheduled" href="/admin/articles" />
      <Chip v={events} l="Events" href="/admin/events" />
      <Chip v={vids} l="Videos" href="/admin/videos" />
      <Chip v={experts} l="Experts and Staff" href="/admin/experts" />
      <Chip v={subs} l="Subscribers" href="/admin/subscribers" />
      <Chip v={msgs} l="Unhandled Messages" href="/admin/messages" hot />
    </div>

    <div className="cd-grid cd-grid2">
      <div className="panel">
        <div className="cd-head"><h2>Most Read in the Last 30 Days</h2><Link href="/admin/articles">All articles →</Link></div>
        {topRows.length ? (<table className="tbl"><thead><tr><th>Article</th><th>7 Days</th><th>30 Days</th><th>All Time</th><th>Shares</th></tr></thead><tbody>
          {topRows.map((r: any) => (<tr key={r.id}><td><Link href={`/admin/articles/${r.id}/insights`} style={{ fontWeight: 600 }}>{r.title}</Link><div className="muted" style={{ fontSize: 13 }}>Published {fmtDate(r.published_at)}</div></td>
            <td>{fmt(n(r.views_7d))}</td><td>{fmt(n(r.views_30d))}</td><td>{fmt(n(r.views))}</td><td>{fmt(n(r.shares))}</td></tr>))}</tbody></table>)
          : <p className="muted">No reads yet. They appear here once visitors open your articles.</p>}
      </div>
      <div className="panel cd-side">
        <h2>Where Readers Are</h2>
        {countries.length ? countries.slice(0, 8).map((c) => (<div key={c.country} className="cd-bar"><div className="cd-bar-top"><span>{country(c.country)}</span><b>{fmt(n(c.reads))}</b></div><div className="cd-track"><div style={{ width: `${(n(c.reads) / cmax) * 100}%` }} /></div></div>))
          : <p className="muted">No readers in the last 30 days yet.</p>}
      </div>
    </div>
  </div>);
}
