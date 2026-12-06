import { notFound } from 'next/navigation';
import ArticleForm from '@/components/admin/ArticleForm';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Edit Article' };
export default async function EditArticle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { id } = await params; const sp = await searchParams;
  const sb = await supabaseServer();
  const { data: a } = await sb.from('articles').select('*, article_authors(expert_id, position)').eq('id', id).maybeSingle();
  if (!a) notFound();
  const { data: experts } = await sb.from('experts').select('id,name').order('name');
  const authorIds = [...(a.article_authors ?? [])].sort((x: any, y: any) => x.position - y.position).map((x: any) => x.expert_id);
  const [{ data: st }, { data: bd }] = await Promise.all([sb.rpc('article_stats'), sb.rpc('article_breakdown', { aid: id })]);
  const me: any = (st ?? []).find((x: any) => x.article_id === id) ?? {};
  const nm = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; } })();
  const country = (c: string) => (c === 'Unknown' ? 'Unknown' : nm?.of(c) ?? c);
  const CH: Record<string, string> = { linkedin: 'LinkedIn', x: 'X', facebook: 'Facebook', whatsapp: 'WhatsApp', email: 'Email', copy: 'Copy Link', native: 'Phone Share Sheet' };
  const stats = (
    <details className="panel stats">
      <summary><b>Reads and Shares</b><span>{Number(me.views ?? 0)} reads · {Number(me.shares ?? 0)} shares · {Number(me.views_30d ?? 0)} reads in the last 30 days</span></summary>
      <div className="stats-grid">
        <div><h3>Where Readers Are</h3>{bd?.countries?.length ? (<table className="tbl"><thead><tr><th>Country</th><th>Reads</th><th>Shares</th></tr></thead><tbody>
          {bd.countries.map((c: any) => (<tr key={c.country}><td>{country(c.country)}</td><td>{Number(c.reads)}</td><td>{Number(c.shares)}</td></tr>))}</tbody></table>) : <p className="muted">No reads yet.</p>}</div>
        <div><h3>How It Was Shared</h3>{bd?.channels?.length ? (<table className="tbl"><thead><tr><th>Channel</th><th>Shares</th></tr></thead><tbody>
          {bd.channels.map((c: any) => (<tr key={c.channel ?? 'x'}><td>{CH[c.channel] ?? 'Other'}</td><td>{Number(c.n)}</td></tr>))}</tbody></table>) : <p className="muted">No shares yet.</p>}</div>
      </div>
      <p className="hint">Countries and channels cover the last 90 days.</p>
    </details>
  );
  return (<><h1>Edit Article</h1>{stats}{sp.error && <div className="note err">{sp.error}</div>}{sp.saved && <div className="note ok">{sp.saved}</div>}
    <ArticleForm a={a} experts={experts ?? []} authorIds={authorIds} /></>);
}
