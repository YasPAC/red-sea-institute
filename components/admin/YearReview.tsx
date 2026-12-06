import Link from 'next/link';
import { fmtDate } from '@/lib/util';

const n = (v: unknown) => Number(v ?? 0);
const fmt = (v: number) => v.toLocaleString('en-GB');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default async function YearReview({ sb, year }: { sb: any; year: number }) {
  const { data: r } = await sb.rpc('year_review', { y: year });
  if (!r) return null;
  const now = new Date().getFullYear();
  const first = Math.min(n(r.first_year) || now, now);
  const years = Array.from({ length: now - first + 1 }, (_, i) => now - i);
  const outputs: { type: string; n: number }[] = r.outputs ?? [];
  const articles = outputs.reduce((t, o) => t + n(o.n), 0);
  const total = articles + n(r.videos);
  const maxType = Math.max(1, ...outputs.map((o) => n(o.n)), n(r.videos));
  const monthly: { m: number; reads: number; visits: number }[] = r.monthly ?? [];
  const mmax = Math.max(1, ...monthly.map((x) => Math.max(n(x.reads), n(x.visits))));
  const countries: { country: string; reads: number }[] = r.countries ?? [];
  const cmax = Math.max(1, ...countries.map((c) => n(c.reads)));
  const nm = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
  const country = (c: string) => (c === 'Unknown' ? 'Unknown' : nm?.of(c) ?? c);
  const W = 760, H = 170, bw = W / 12;
  const Tile = ({ v, l, h, c }: { v: number; l: string; h?: React.ReactNode; c: string }) => (
    <div className="cd-tile" style={{ borderTopColor: c }}><div className="cd-num">{fmt(v)}</div><div className="cd-label">{l}</div>{h && <div className="cd-hint">{h}</div>}</div>);

  return (<section className="yr">
    <div className="yr-head">
      <div><h2>Yearly Review {year}</h2><p className="muted">Everything the Institute produced and reached in {year}.</p></div>
      <div className="yr-years">{years.map((y) => <Link key={y} href={`/admin?year=${y}`} className={y === year ? 'on' : ''}>{y}</Link>)}</div>
    </div>

    <div className="cd-tiles">
      <Tile v={total} l="Outputs" h={<>{fmt(articles)} publications<br />{fmt(n(r.videos))} Take Five videos</>} c="#D45A1F" />
      <Tile v={n(r.events_held)} l="Events Held" h={n(r.events_upcoming) ? `${fmt(n(r.events_upcoming))} more coming up` : undefined} c="#2F6F8F" />
      <Tile v={n(r.registrations)} l="Event Registrations" c="#6B4E9B" />
      <Tile v={n(r.reads)} l="Article Reads" h={`${fmt(n(r.shares))} shares`} c="#2A7A4B" />
      <Tile v={n(r.visits)} l="Website Visits" h={r.tracking_since ? `Counted since ${fmtDate(r.tracking_since)}` : 'Counting starts with the next visit'} c="#0B2D4B" />
      <Tile v={n(r.subscribers)} l="New Subscribers" h={`${fmt(n(r.messages))} messages received`} c="#8A6D1D" />
    </div>

    <div className="cd-grid">
      <div className="panel">
        <div className="cd-head"><h2>Reads and Visits by Month</h2>
          <span className="muted"><i className="yr-key" style={{ background: '#2F6F8F' }} /> Reads <i className="yr-key" style={{ background: '#D45A1F' }} /> Visits</span></div>
        <svg viewBox={`0 0 ${W} ${H + 24}`} className="cd-svg" role="img" aria-label="Reads and visits by month">
          {[0.5, 1].map((f) => <line key={f} x1={0} x2={W} y1={H - (H - 14) * f} y2={H - (H - 14) * f} stroke="#e4e2dc" />)}
          {monthly.map((x, i) => { const hr = (n(x.reads) / mmax) * (H - 14), hv = (n(x.visits) / mmax) * (H - 14); return (<g key={x.m}>
            <rect x={i * bw + 8} y={H - hr} width={bw / 2 - 9} height={hr} fill="#2F6F8F"><title>{MONTHS[i]}: {n(x.reads)} reads</title></rect>
            <rect x={i * bw + bw / 2 + 1} y={H - hv} width={bw / 2 - 9} height={hv} fill="#D45A1F"><title>{MONTHS[i]}: {n(x.visits)} visits</title></rect>
            <text x={i * bw + bw / 2} y={H + 18} fontSize="12" fill="#5b6770" textAnchor="middle">{MONTHS[i]}</text></g>); })}
          <line x1={0} x2={W} y1={H} y2={H} stroke="#0B2D4B" strokeWidth="1.5" />
        </svg>
      </div>
      <div className="panel cd-side">
        <h2>Outputs by Type</h2>
        {total ? [...outputs, ...(n(r.videos) ? [{ type: 'Take Five video', n: n(r.videos) }] : [])].map((o) => (
          <div key={o.type} className="cd-bar"><div className="cd-bar-top"><span>{o.type}</span><b>{fmt(n(o.n))}</b></div><div className="cd-track"><div style={{ width: `${(n(o.n) / maxType) * 100}%`, background: '#D45A1F' }} /></div></div>))
          : <p className="muted">Nothing published in {year} yet.</p>}
      </div>
    </div>

    <div className="cd-grid">
      <div className="panel">
        <h2>Most Read in {year}</h2>
        {r.top?.length ? (<table className="tbl"><thead><tr><th>Article</th><th>Reads</th></tr></thead><tbody>
          {r.top.map((t: any) => <tr key={t.id}><td><Link href={`/admin/articles/${t.id}/insights`}>{t.title}</Link></td><td>{fmt(n(t.reads))}</td></tr>)}</tbody></table>)
          : <p className="muted">No reads recorded in {year}.</p>}
      </div>
      <div className="panel cd-side">
        <h2>Where Readers Are</h2>
        {countries.length ? countries.map((c) => (<div key={c.country} className="cd-bar"><div className="cd-bar-top"><span>{country(c.country)}</span><b>{fmt(n(c.reads))}</b></div><div className="cd-track"><div style={{ width: `${(n(c.reads) / cmax) * 100}%` }} /></div></div>)) : <p className="muted">No readers recorded in {year}.</p>}
      </div>
    </div>
  </section>);
}
