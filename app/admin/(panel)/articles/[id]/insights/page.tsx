import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMe } from '@/lib/roles';
import { fmtDate } from '@/lib/util';

export const metadata = { title: 'Article Insights' };
const CH: Record<string, string> = { linkedin: 'LinkedIn', x: 'X', facebook: 'Facebook', whatsapp: 'WhatsApp', email: 'Email', copy: 'Copy Link', native: 'Phone Share Sheet' };

export default async function Insights({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { sb, isEditor } = await getMe();
  const { data: a } = await sb.from('articles').select('id,title,slug,status,published_at,type').eq('id', id).maybeSingle();
  if (!a) notFound();
  const [{ data: st }, { data: bd }] = await Promise.all([sb.rpc(isEditor ? 'article_stats' : 'my_article_stats'), sb.rpc('article_breakdown', { aid: id })]);
  const me: any = (st ?? []).find((x: any) => x.article_id === id) ?? {};
  const nm = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
  const country = (c: string) => (c === 'Unknown' ? 'Unknown' : nm?.of(c) ?? c);
  const Tile = ({ n, l }: { n: number; l: string }) => (<div className="panel" style={{ margin: 0 }}><div style={{ fontSize: 34, fontWeight: 500 }}>{n}</div><div className="muted">{l}</div></div>);
  return (
    <>
      <p style={{ marginBottom: 8 }}><Link href="/admin/articles">← {isEditor ? 'All Articles' : 'My Articles'}</Link></p>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <h1 style={{ flex: 1, minWidth: 260 }}>{a.title}</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link className="btn" href={`/admin/articles/${a.id}`}>{isEditor || ['draft', 'changes_requested'].includes(a.status) ? 'Edit' : 'View'}</Link>
          {a.status === 'published' && <a className="btn ghost" href={`/publications/${a.slug}`} target="_blank">View ↗</a>}
        </div>
      </div>
      <p className="muted" style={{ marginBottom: 20 }}>{a.type} · {a.status}{a.published_at ? ` · ${fmtDate(a.published_at)}` : ''}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 16 }}>
        <Tile n={Number(me.views ?? 0)} l="Reads, All Time" /><Tile n={Number(me.views_30d ?? 0)} l="Reads, Last 30 Days" />
        <Tile n={Number(me.views_7d ?? 0)} l="Reads, Last 7 Days" /><Tile n={Number(me.shares ?? 0)} l="Shares, All Time" />
      </div>
      <div className="stats-grid" style={{ padding: 0, marginTop: 24 }}>
        <div><h2 style={{ fontSize: 20, marginBottom: 12 }}>Where Readers Are</h2>
          {bd?.countries?.length ? (<table className="tbl"><thead><tr><th>Country</th><th>Reads</th><th>Shares</th></tr></thead><tbody>
            {bd.countries.map((c: any) => (<tr key={c.country}><td>{country(c.country)}</td><td>{Number(c.reads)}</td><td>{Number(c.shares)}</td></tr>))}</tbody></table>) : <p className="muted">No reads yet.</p>}</div>
        <div><h2 style={{ fontSize: 20, marginBottom: 12 }}>How It Was Shared</h2>
          {bd?.channels?.length ? (<table className="tbl"><thead><tr><th>Channel</th><th>Shares</th></tr></thead><tbody>
            {bd.channels.map((c: any) => (<tr key={c.channel ?? 'other'}><td>{CH[c.channel] ?? 'Other'}</td><td>{Number(c.n)}</td></tr>))}</tbody></table>) : <p className="muted">No shares yet.</p>}</div>
      </div>
      <p className="hint" style={{ marginTop: 14 }}>Countries and channels cover the last 90 days. Totals include all time.</p>
    </>
  );
}
