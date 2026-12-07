import Link from 'next/link';
import { STATUS_LABEL } from '@/lib/roles';
import { fmtDate } from '@/lib/util';

const n = (v: unknown) => Number(v ?? 0);
const fmt = (v: number) => v.toLocaleString('en-GB');
const dayLabel = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export default async function ContributorDashboard({ sb, name }: { sb: any; name: string }) {
  const [{ data: mine }, { data: st }, { data: days }, { data: ctry }] = await Promise.all([
    sb.from('articles').select('id,title,type,status,published_at,review_note,updated_at,slug').order('updated_at', { ascending: false }),
    sb.rpc('my_article_stats'), sb.rpc('my_reads_by_day', { days: 30 }), sb.rpc('my_reads_by_country', { days: 30 }),
  ]);
  const arts: any[] = mine ?? [];
  const stats = new Map<string, any>((st ?? []).map((x: any) => [x.article_id, x]));
  const rows: any[] = days ?? [];
  const countries: any[] = ctry ?? [];
  const sum = (k: string) => (st ?? []).reduce((t: number, r: any) => t + n(r[k]), 0);
  const reads = sum('views'), shares = sum('shares'), r30 = sum('views_30d'), r7 = sum('views_7d');
  const count = (s: string) => arts.filter((a) => a.status === s).length;
  const back = arts.filter((a) => a.status === 'changes_requested');
  const { data: revDocs } = back.length ? await sb.from('documents').select('id,from_article_id').in('from_article_id', back.map((a) => a.id)) : { data: [] as any[] };
  const docOf = (aid: string) => (revDocs ?? []).find((d: any) => d.from_article_id === aid)?.id as string | undefined;
  const ranked = arts.filter((a) => a.status === 'published').map((a) => ({ ...a, ...(stats.get(a.id) ?? {}) })).sort((x, y) => n(y.views) - n(x.views));
  const best = ranked[0];
  const max = Math.max(1, ...rows.map((r) => n(r.reads)));
  const cmax = Math.max(1, ...countries.map((c) => n(c.reads)));
  const nm = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
  const country = (c: string) => (c === 'Unknown' ? 'Unknown' : nm?.of(c) ?? c);
  const W = 720, H = 190, pad = 6, bw = (W - pad * 2) / Math.max(rows.length, 1);
  const Tile = ({ v, l, h, accent }: { v: number | string; l: string; h?: string; accent?: string }) => (
    <div className="cd-tile"><div className="cd-label"><i style={{ background: accent ?? '#0B2D4B' }} />{l}</div><div className="cd-num">{typeof v === 'number' ? fmt(v) : v}</div>{h && <div className="cd-hint">{h}</div>}</div>);

  return (<div className="cd">
    <div className="cd-hero">
      <div><h1>Welcome, {name}</h1>
        <p>Write your article and press Submit when it is ready. Your editor takes it from there.</p></div>
      <div className="cd-actions"><Link className="btn orange" href="/admin/articles/new">Write an Article</Link><Link className="btn ghost" href="/admin/documents">Word Documents</Link></div>
    </div>

    {back.length > 0 && (<div className="cd-back"><h2>Changes Requested</h2>
      {back.map((a) => (<div key={a.id} className="cd-back-row"><div><Link href={docOf(a.id) ? `/admin/documents/${docOf(a.id)}` : `/admin/articles/${a.id}`}>{a.title}</Link><p>{a.review_note || 'Your editor asked for changes.'}</p></div><Link className="btn sm" href={docOf(a.id) ? `/admin/documents/${docOf(a.id)}` : `/admin/articles/${a.id}`}>{docOf(a.id) ? 'Open Word Document' : 'Open'}</Link></div>))}</div>)}

    <div className="cd-tiles">
      <Tile v={reads} l="Total Reads" h={`${fmt(r7)} in the last 7 days`} accent="#D45A1F" />
      <Tile v={r30} l="Reads, Last 30 Days" accent="#2F6F8F" />
      <Tile v={shares} l="Total Shares" h={reads ? `${(shares / reads * 100).toFixed(1)}% of readers shared` : undefined} accent="#6B4E9B" />
      <Tile v={count('published')} l="Published" h={reads && count('published') ? `${fmt(Math.round(reads / count('published')))} reads on average` : undefined} accent="#2A7A4B" />
    </div>

    <div className="cd-grid">
      <div className="panel cd-chart">
        <div className="cd-head"><h2>Reads Over the Last 30 Days</h2><span className="muted">{fmt(rows.reduce((t, r) => t + n(r.reads), 0))} reads · {fmt(rows.reduce((t, r) => t + n(r.shares), 0))} shares</span></div>
        <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-label="Daily reads over the last 30 days" className="cd-svg">
          {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={0} x2={W} y1={H - (H - 14) * f} y2={H - (H - 14) * f} stroke="#e4e2dc" strokeWidth="1" />)}
          {rows.map((r, i) => { const h = Math.max(n(r.reads) ? 3 : 0, (n(r.reads) / max) * (H - 14)); return (
            <g key={r.day}><rect x={pad + i * bw + 2} y={H - h} width={Math.max(bw - 4, 2)} height={h} fill="#2F6F8F" rx="1"><title>{dayLabel(r.day)}: {n(r.reads)} reads, {n(r.shares)} shares</title></rect></g>); })}
          <line x1={0} x2={W} y1={H} y2={H} stroke="#0B2D4B" strokeWidth="1.5" />
          {rows.length > 0 && [0, Math.floor(rows.length / 2), rows.length - 1].map((i, k) => <text key={i} x={pad + i * bw + bw / 2} y={H + 18} fontSize="12" fill="#5b6770" textAnchor={k === 0 ? 'start' : k === 2 ? 'end' : 'middle'}>{dayLabel(rows[i].day)}</text>)}
          <text x={W} y={10} fontSize="12" fill="#5b6770" textAnchor="end">Peak: {max}</text>
        </svg>
        {!reads && <p className="muted" style={{ marginTop: 8 }}>Reads appear here as soon as readers open your published articles.</p>}
      </div>

      <div className="panel cd-side">
        <h2>Where Readers Are</h2>
        {countries.length ? countries.map((c) => (<div key={c.country} className="cd-bar"><div className="cd-bar-top"><span>{country(c.country)}</span><b>{fmt(n(c.reads))}</b></div><div className="cd-track"><div style={{ width: `${(n(c.reads) / cmax) * 100}%` }} /></div></div>))
          : <p className="muted">No readers in the last 30 days yet.</p>}
      </div>
    </div>

    <div className="cd-grid cd-grid2">
      <div className="panel">
        <div className="cd-head"><h2>How Your Articles Are Doing</h2><Link href="/admin/articles">All articles →</Link></div>
        {ranked.length ? (<table className="tbl"><thead><tr><th>Article</th><th>Status</th><th>Reads</th><th>30 Days</th><th>Shares</th><th /></tr></thead><tbody>
          {ranked.slice(0, 8).map((a) => { const s = stats.get(a.id) ?? {}; return (<tr key={a.id}>
            <td><Link href={`/admin/articles/${a.id}/insights`} style={{ fontWeight: 600 }}>{a.title}</Link><div className="muted" style={{ fontSize: 13 }}>Published {fmtDate(a.published_at)}</div></td>
            <td><span className={`pill ${a.status}`}>{STATUS_LABEL[a.status] ?? a.status}</span></td>
            <td>{fmt(n(s.views))}</td><td>{fmt(n(s.views_30d))}</td><td>{fmt(n(s.shares))}</td>
            <td><div className="row-actions"><Link className="btn ghost sm" href={`/admin/articles/${a.id}/insights`}>Insights</Link></div></td></tr>); })}
        </tbody></table>) : <p className="muted">Insights appear here once an article of yours is published.</p>}
      </div>

      <div className="panel cd-side">
        <h2>Your Pipeline</h2>
        <div className="cd-steps">
          <div><b>{count('draft')}</b><span>Drafts</span></div><div><b>{count('in_review')}</b><span>Submitted</span></div>
          <div><b>{count('changes_requested')}</b><span>Changes Requested</span></div><div><b>{count('published') + count('scheduled')}</b><span>Published or Scheduled</span></div>
        </div>
        {best && n(best.views) > 0 && (<div className="cd-best"><span className="cd-label">Most Read</span><Link href={`/admin/articles/${best.id}/insights`}>{best.title}</Link><span className="muted">{fmt(n(best.views))} reads · {fmt(n(best.shares))} shares</span></div>)}
      </div>
    </div>
  </div>);
}
