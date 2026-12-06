import Link from 'next/link';
import { getMe } from '@/lib/roles';
import { createDocument, deleteDocument } from '../../doc-actions';
import ConfirmButton from '@/components/admin/Confirm';
import { fmtDate } from '@/lib/util';

export const metadata = { title: 'Word Documents' };
export default async function Documents({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const { sb, user } = await getMe();
  const [{ data: docs }, { data: people }, { data: members }] = await Promise.all([
    sb.from('documents').select('id,title,owner_id,updated_at,article_id').order('updated_at', { ascending: false }),
    sb.from('profiles').select('id,email,full_name'),
    sb.from('document_members').select('document_id,user_id,access'),
  ]);
  const who = (id: string) => { const p = people?.find((x) => x.id === id); return id === user.id ? 'You' : p?.full_name || p?.email || 'Someone'; };
  return (<>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
      <h1>Word Documents</h1>
      <form action={createDocument} className="inline-form"><input name="title" className="field" placeholder="Name of the Word Document" required minLength={2} maxLength={120} style={{ width: 300 }} /><button className="btn">New Word Document</button></form>
    </div>
    {sp.error && <div className="note err">{sp.error}</div>}
    <p className="muted" style={{ maxWidth: 720, marginBottom: 18 }}>Shared working Word Documents. Write together live, leave comments, suggest edits and keep every version. Turn a finished document into an article when it is ready.</p>
    <table className="tbl"><thead><tr><th>Title</th><th>Owner</th><th>Shared With</th><th>Updated</th><th /></tr></thead><tbody>
      {docs?.map((d) => { const m = (members ?? []).filter((x) => x.document_id === d.id);
        return (<tr key={d.id}>
          <td><Link href={`/admin/documents/${d.id}`} style={{ fontWeight: 600 }}>{d.title}</Link>{d.article_id && <span className="pill published" style={{ marginLeft: 10 }}>Article Created</span>}</td>
          <td>{who(d.owner_id)}</td><td className="muted">{m.length ? m.map((x) => who(x.user_id)).join(', ') : 'Only the owner'}</td><td>{fmtDate(d.updated_at)}</td>
          <td><div className="row-actions"><Link className="btn ghost sm" href={`/admin/documents/${d.id}`}>Open</Link>
            {d.owner_id === user.id && <form action={deleteDocument}><input type="hidden" name="id" value={d.id} /><ConfirmButton message="Delete this Word Document and its history permanently?">Delete</ConfirmButton></form>}</div></td></tr>); })}
      {!docs?.length && <tr><td colSpan={5} className="muted">No Word Documents yet. Create one above, or ask someone to share theirs with you.</td></tr>}
    </tbody></table></>);
}
