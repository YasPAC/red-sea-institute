import Link from 'next/link';
import { fmtDate } from '@/lib/util';

const n = (v: unknown) => Number(v ?? 0);
const dayLabel = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const delta = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);
const fmt = (v: number) => v.toLocaleString('en-GB');

export default async function AdminDashboard({ sb, name }: { sb: any; name: string }) {
  const count = async (t: string, f?: (q: any) => any) => { let q = sb.from(t).select('*', { count: 'exact', head: true }); if (f) q = f(q); return (await q).count ?? 0; };
  const [pub, drafts, sched, review, experts, events, vids, msgs, subs, { data: st }, { data: ctry }] = await Promise.all([
    count('articles', (q) => q.eq('status', 'published')), count('articles', (q) => q.eq('status', 'draft')), count('articles', (q) => q.eq('status', 'scheduled')),
    count('articles', (q) => q.eq('status', 'in_review')), count('experts'), count('events'), count('videos'),
    count('contact_messages', (q) => q.eq('handled', false)), count('subscribers'),
    sb.rpc('article_stats'), sb.rpc('reads_by_country', { days: 30 }),
  ]);
  const [{ data: act }, { data: waiting }, { data: people }, { data: evs }] = await Promise.all([
    sb.rpc('site_activity', { days: 60 }),
    sb.from('articles').select('id,title,type,submitted_at,created_by').eq('status', 'in_review').order('submitted_at', { ascending: true }).limit(4),
    sb.from('profiles').select('id,email,full_name'),
    sb.from('events').select('id,title,starts_at,location,format').eq('status', 'published').gte('starts_at', new Date().toISOString()).order('starts_at').limit(3),
  ]);
  const evIds = (evs ?? []).map((e: any) => e.id);
  const { data: regs } = evIds.length ? await sb.from('registrations').select('event_id').in('event_id', evIds) : { data: [] as any[] };
  const regCount = (id: string) => (regs ?? []).filter((r: any) => r.event_id === id).length;
  const who = (id: string | null) => { const p = (people ?? []).find((x: any) => x.id === id); return p ? p.full_name || p.email : 'A writer'; };
  const series: any[] = act ?? [];
  const last = series.slice(-30), prev = series.slice(0, Math.max(series.length - 30, 0));
  const tot = (a: any[], k: string) => a.reduce((t, r) => t + n(r[k]), 0);
  const reads30 = tot(last, 'reads'), readsPrev = tot(prev, 'reads'), visits30 = tot(last, 'visits'), visitsPrev = tot(prev, 'visits');
  const hour = Number(new Date().toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Djibouti' }));
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Djibouti' });
  const W = 720, H = 190, pad = 6, bw = (W - pad * 2) / Math.max(last.length, 1);
  const maxR = Math.max(1, ...last.map((r) => n(r.reads))), maxV = Math.max(1, ...last.map((r) => n(r.visits)));
  const line = last.map((r, i) => `${i ? 'L' : 'M'}${(pad + i * bw + bw / 2).toFixed(1)},${(H - (n(r.visits) / maxV) * (H - 14)).toFixed(1)}`).join(' ');
  const rows: any[] = st ?? [];
  const sum = (k: string) => rows.reduce((t, r) => t + n(r[k]), 0);
  const topIds = rows.filter((r) => n(r.views_30d) > 0).sort((a, b) => n(b.views_30d) - n(a.views_30d)).slice(0, 5).map((r) => r.article_id);
  const { data: top } = topIds.length ? await sb.from('articles').select('id,title,published_at').in('id', topIds) : { data: [] as any[] };
  const topRows = topIds.map((id) => ({ ...(top?.find((t: any) => t.id === id) ?? {}), ...rows.find((r) => r.article_id === id) }));
  const countries: any[] = ctry ?? [];
  const cmax = Math.max(1, ...countries.map((c) => n(c.reads)));
  const nm = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
  const country = (c: string) => (c === 'Unknown' ? 'Unknown' : nm?.of(c) ?? c);
  const Tile = ({ v, l, h, c, d }: { v: number; l: string; h?: string; c: string; d?: number | null }) => (
    <div className="cd-tile" style={{ borderTopColor: c }}><div className="cd-num">{fmt(v)}{d != null && <span className={`cd-delta ${d >= 0 ? 'up' : 'down'}`}>{d >= 0 ? '▲' : '▼'} {Math.abs(d)}%</span>}</div><div className="cd-label">{l}</div>{h && <div className="cd-hint">{h}</div>}</div>);
  const Chip = ({ v, l, href, hot }: { v: number; l: string; href: string; hot?: boolean }) => (
    <Link href={href} className={`cd-chip${hot && v > 0 ? ' hot' : ''}`}><b>{fmt(v)}</b><span>{l}</span></Link>);

  return (<div className="cd">
    <div className="cd-hero">
      <div><span className="cd-date">{today}</span><h1>{greet}, {name}</h1><p>Everything you publish here appears on the website automatically.</p></div>
      <div className="cd-actions">
        <Link className="btn orange" href="/admin/articles/new">Write an Article</Link>
        <Link className="btn ghost cd-review-btn" href="/admin/review">Needs Review{review > 0 && <i>{review}</i>}</Link>
        <Link className="btn ghost" href="/admin/videos/new">Upload a Video</Link>
        <Link className="btn ghost" href="/admin/events/new">Add an Event</Link>
        <Link className="btn ghost" href="/admin/experts/new">Add an Expert</Link>
      </div>
    </div>


    <div className="cd-tiles">
      <Tile v={reads30} l="Reads, Last 30 Days" h={`${fmt(sum('views_7d'))} in the last 7 days · vs the 30 days before`} c="#D45A1F" d={delta(reads30, readsPrev)} />
      <Tile v={visits30} l="Website Visits, Last 30 Days" h={`${fmt(sum('views'))} reads in total · vs the 30 days before`} c="#2F6F8F" d={delta(visits30, visitsPrev)} />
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
      <div className="panel cd-chart">
        <div className="cd-head"><h2>Reads and Visits, Last 30 Days</h2><span className="cd-legend"><i style={{ background: '#2F6F8F' }} />Reads<i style={{ background: '#D45A1F' }} />Website visits</span></div>
        <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-label="Daily reads and website visits over the last 30 days" className="cd-svg">
          {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={0} x2={W} y1={H - (H - 14) * f} y2={H - (H - 14) * f} stroke="#eceae4" strokeWidth="1" />)}
          {last.map((r, i) => { const h = Math.max(n(r.reads) ? 3 : 0, (n(r.reads) / maxR) * (H - 14)); return (
            <rect key={r.day} x={pad + i * bw + 3} y={H - h} width={Math.max(bw - 6, 2)} height={h} fill="#2F6F8F" rx="3"><title>{dayLabel(r.day)}: {n(r.reads)} reads, {n(r.visits)} visits, {n(r.shares)} shares</title></rect>); })}
          {visits30 > 0 && <path d={line} fill="none" stroke="#D45A1F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
          {last.length > 0 && [0, Math.floor(last.length / 2), last.length - 1].map((i, k) => <text key={i} x={pad + i * bw + bw / 2} y={H + 18} fontSize="12" fill="#5b6770" textAnchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'}>{dayLabel(last[i].day)}</text>)}
        </svg>
        {!reads30 && !visits30 && <p className="muted" style={{ marginTop: 8 }}>Activity appears here as soon as visitors open the website.</p>}
      </div>
      <div className="panel cd-side cd-attn">
        <div className="cd-head"><h2>Needs Your Attention</h2></div>
        {(waiting ?? []).map((a: any) => (<Link key={a.id} href={`/admin/articles/${a.id}`} className="cd-item"><b>{a.title || 'Untitled'}</b><span>{who(a.created_by)} · {a.type}{a.submitted_at ? ` · ${fmtDate(a.submitted_at)}` : ''}</span></Link>))}
        {review > (waiting?.length ?? 0) && <Link href="/admin/review" className="cd-more">+ {review - (waiting?.length ?? 0)} more waiting →</Link>}
        {msgs > 0 && <Link href="/admin/messages" className="cd-item"><b>{msgs} unhandled {msgs === 1 ? 'message' : 'messages'}</b><span>From the contact form</span></Link>}
        {!review && !msgs && <p className="muted">All clear. Nothing is waiting for you.</p>}
      </div>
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

    <div className="panel">
      <div className="cd-head"><h2>Upcoming Events</h2><Link href="/admin/events">All events →</Link></div>
      {evs?.length ? (<div className="cd-events">{evs.map((e: any) => (<Link key={e.id} href={`/admin/events/${e.id}`} className="cd-event">
        <div className="cd-cal"><b>{new Date(e.starts_at).toLocaleDateString('en-GB', { day: 'numeric' })}</b><span>{new Date(e.starts_at).toLocaleDateString('en-GB', { month: 'short' })}</span></div>
        <div><strong>{e.title}</strong><span>{e.format}{e.location ? ` · ${e.location}` : ''}</span><em>{regCount(e.id)} registered</em></div></Link>))}</div>)
        : <p className="muted">No upcoming events. <Link href="/admin/events/new">Add one</Link>.</p>}
    </div>
  </div>);
}
