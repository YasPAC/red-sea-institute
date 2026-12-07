import Link from 'next/link';
import { fmtDate } from '@/lib/util';

const n = (v: unknown) => Number(v ?? 0);
const dayLabel = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const delta = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);
const fmt = (v: number) => v.toLocaleString('en-GB');

export default async function AdminDashboard({ sb, name, role }: { sb: any; name: string; role: string }) {
  const isAdmin = role === 'admin';
  const canReview = role === 'admin' || role === 'editor';
  const showStats = ['admin', 'editor', 'super_program_admin'].includes(role);
  const canArticles = role !== 'program_admin';
  const canVideos = role !== 'program_admin';
  const seeAllRegs = ['admin', 'super_program_admin'].includes(role);
  const uid = (await sb.auth.getUser()).data.user?.id;
  const count = async (t: string, f?: (q: any) => any) => { let q = sb.from(t).select('*', { count: 'exact', head: true }); if (f) q = f(q); return (await q).count ?? 0; };
  const [pub, drafts, sched, review, experts, events, vids, msgs, subs, { data: st }, { data: ctry }] = await Promise.all([
    count('articles', (q) => q.eq('status', 'published')), count('articles', (q) => q.eq('status', 'draft')), count('articles', (q) => q.eq('status', 'scheduled')),
    count('articles', (q) => q.eq('status', 'in_review')), count('experts'), count('events'), count('videos'),
    count('contact_messages', (q) => q.eq('handled', false)), count('subscribers'),
    sb.rpc('article_stats'), sb.rpc('reads_by_country', { days: 30 }),
  ]);
  const [{ data: act }, { data: wk }, { data: mo }, { data: waiting }, { data: people }, { data: evs }] = await Promise.all([
    sb.rpc('site_activity', { days: 60 }), sb.rpc('period_review', { days: 7 }), sb.rpc('period_review', { days: 30 }),
    sb.from('articles').select('id,title,type,submitted_at,created_by').eq('status', 'in_review').order('submitted_at', { ascending: true }).limit(4),
    sb.from('profiles').select('id,email,full_name'),
    sb.from('events').select('id,title,starts_at,location,format,created_by').eq('status', 'published').gte('starts_at', new Date().toISOString()).order('starts_at').limit(3),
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
  const Tile = ({ v, l, h, c, d }: { v: number; l: string; h?: React.ReactNode; c: string; d?: number | null }) => (
    <div className="cd-tile"><div className="cd-label"><i style={{ background: c }} />{l}</div><div className="cd-num">{fmt(v)}{d != null && <span className={`cd-delta ${d >= 0 ? 'up' : 'down'}`}>{d >= 0 ? '▲' : '▼'} {Math.abs(d)}%</span>}</div>{h && <div className="cd-hint">{h}</div>}</div>);

  const Summary = ({ title, r }: { title: string; r: any }) => (<>
    <div className="cd-weekhead"><h2>{title}</h2></div>
    <div className="cd-tiles">
      <Tile v={n(r?.articles) + n(r?.videos)} l="Outputs" h={<>{fmt(n(r?.articles))} publications<br />{fmt(n(r?.videos))} Take Five videos</>} c="#D45A1F" />
      <Tile v={n(r?.reads)} l="Article Reads" h={`${fmt(n(r?.shares))} shares`} c="#2A7A4B" />
      <Tile v={n(r?.visits)} l="Website Visits" h={r?.tracking_since ? `Counted since ${fmtDate(r.tracking_since)}` : 'Counting starts with the next visit'} c="#0B2D4B" />
      <Tile v={n(r?.subscribers)} l="New Subscribers" h={`${fmt(n(r?.messages))} messages received`} c="#8A6D1D" />
    </div></>);
  return (<div className="cd">
    <div className="cd-hero">
      <div><span className="cd-date">{today}</span><h1>{greet}, {name}</h1></div>
      <div className="cd-actions">
        {canArticles && <Link className="btn orange" href="/admin/articles/new">Write an Article</Link>}
        {canReview && <Link className="btn ghost cd-review-btn" href="/admin/review">Needs Review{review > 0 && <i>{review}</i>}</Link>}
        {canVideos && <Link className="btn ghost" href="/admin/videos/new">Upload a Video</Link>}
        <Link className="btn ghost" href="/admin/events/new">Add an Event</Link>
        <Link className="btn ghost" href="/admin/experts/new">Add an Expert</Link>
      </div>
    </div>


    {((canReview && review > 0) || (isAdmin && msgs > 0)) && (<div className="cd-strip">
      {canReview && review > 0 && (<div className="cd-strip-row">
        <div><Link href="/admin/review" className="cd-strip-main"><b>{review}</b> {review === 1 ? 'article is' : 'articles are'} waiting for your review</Link>
          {(waiting ?? []).slice(0, 3).map((a: any) => (<Link key={a.id} href={`/admin/articles/${a.id}`} className="cd-strip-sub"><b>{a.title || 'Untitled'}</b><span>By {who(a.created_by)}{a.submitted_at ? ` · Submitted ${fmtDate(a.submitted_at)}` : ''}</span></Link>))}</div>
        <Link href="/admin/review" className="btn sm orange">Review</Link></div>)}
      {isAdmin && msgs > 0 && (<div className="cd-strip-row"><Link href="/admin/messages" className="cd-strip-main"><b>{msgs}</b> unhandled {msgs === 1 ? 'message' : 'messages'} from the contact form</Link><Link href="/admin/messages" className="btn sm ghost">Open</Link></div>)}
    </div>)}

    {showStats && (<>
    <Summary title="Last 7 Days" r={wk} />
    <Summary title="Last 30 Days" r={mo} />
    </>)}


    {isAdmin && (<>
    <div className="cd-grid cd-grid1">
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
    </>)}

    <div className="panel">
      <div className="cd-head"><h2>Upcoming Events</h2><Link href="/admin/events">All events →</Link></div>
      {evs?.length ? (<div className="cd-events">{evs.map((e: any) => (<Link key={e.id} href={`/admin/events/${e.id}`} className="cd-event">
        <div className="cd-cal"><b>{new Date(e.starts_at).toLocaleDateString('en-GB', { day: 'numeric' })}</b><span>{new Date(e.starts_at).toLocaleDateString('en-GB', { month: 'short' })}</span></div>
        <div><strong>{e.title}</strong><span>{e.format}{e.location ? ` · ${e.location}` : ''}</span>{(seeAllRegs || (e.created_by && e.created_by === uid)) && <em>{regCount(e.id)} registered</em>}</div></Link>))}</div>)
        : <p className="muted">No upcoming events. <Link href="/admin/events/new">Add one</Link>.</p>}
    </div>
  </div>);
}
