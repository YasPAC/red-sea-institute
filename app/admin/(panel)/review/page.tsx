import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getMe } from '@/lib/roles';
import { fmtDate } from '@/lib/util';

export const metadata = { title: 'Needs Review' };
const plain = (h: string | null) => (h ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export default async function Review() {
  const { sb, isEditor } = await getMe();
  if (!isEditor) redirect('/admin');
  const [{ data: waiting }, { data: back }, { data: people }] = await Promise.all([
    sb.from('articles').select('id,title,type,submitted_at,created_by,body_html,summary').eq('status', 'in_review').order('submitted_at', { ascending: true }),
    sb.from('articles').select('id,title,created_by,review_note,updated_at').eq('status', 'changes_requested').order('updated_at', { ascending: false }),
    sb.from('profiles').select('id,email,full_name'),
  ]);
  const who = (id: string | null) => { const p = people?.find((x) => x.id === id); return p ? p.full_name || p.email : 'Unknown'; };
  return (<>
    <h1>Needs Review</h1>
    <p className="muted" style={{ margin: '6px 0 22px', maxWidth: 720 }}>Articles that writers have submitted. Open one to read it, then approve it to publish or send it back with a note. The oldest submission is first.</p>
    {waiting?.length ? waiting.map((a: any) => {
      const text = plain(a.summary) || plain(a.body_html);
      return (<div key={a.id} className="panel" style={{ borderTopColor: '#2F6F8F' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <h2 style={{ marginBottom: 6 }}><Link href={`/admin/articles/${a.id}`}>{a.title || 'Untitled'}</Link></h2>
            <p className="muted" style={{ fontSize: 14, marginBottom: 10 }}>By <b style={{ color: 'var(--navy)' }}>{who(a.created_by)}</b> · <span style={{ textTransform: 'uppercase', letterSpacing: '.06em', fontSize: 12, fontWeight: 600 }}>{a.type}</span>{a.submitted_at ? ` · submitted ${fmtDate(a.submitted_at)}` : ''}</p>
            {text && <p style={{ lineHeight: 1.6, color: '#333' }}>{text.length > 280 ? text.slice(0, 280) + '…' : text}</p>}
          </div>
          <Link className="btn" href={`/admin/articles/${a.id}`}>Review Article</Link>
        </div></div>);
    }) : <div className="panel"><p className="muted">Nothing is waiting for you. New submissions appear here, and in the menu with a number.</p></div>}
    {(back?.length ?? 0) > 0 && (<div className="panel">
      <h2>Sent Back to the Writer</h2>
      <table className="tbl"><tbody>{back!.map((a: any) => (<tr key={a.id}>
        <td><Link href={`/admin/articles/${a.id}`} style={{ fontWeight: 600 }}>{a.title}</Link><div className="muted" style={{ fontSize: 13 }}>{who(a.created_by)} · {a.review_note}</div></td>
        <td className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{fmtDate(a.updated_at)}</td></tr>))}</tbody></table>
    </div>)}
  </>);
}
