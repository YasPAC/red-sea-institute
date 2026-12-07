import Link from 'next/link';
import * as Y from 'yjs';
import { yXmlFragmentToProsemirrorJSON } from 'y-prosemirror';
import TitleInput from '@/components/docs/TitleInput';
import { getMe } from '@/lib/roles';
import { createDocument, deleteDocument } from '../../doc-actions';
import ConfirmButton from '@/components/admin/Confirm';
import { fmtDate } from '@/lib/util';

export const metadata = { title: 'Word Document' };
const COLORS = ['#D45A1F', '#2F6F8F', '#6B4E9B', '#2A7A4B', '#B03A5B', '#8A6D1D'];
const colorFor = (id: string) => COLORS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

/** The opening lines of a shared document, read from its saved state. */
function excerpt(state: string | null | undefined): { kind: string; text: string }[] {
  if (!state) return [];
  try {
    const y = new Y.Doc();
    Y.applyUpdate(y, new Uint8Array(Buffer.from(state, 'base64')));
    const json: any = yXmlFragmentToProsemirrorJSON(y.getXmlFragment('default'));
    const text = (n: any): string => (n.text ?? '') + (n.content ?? []).map(text).join('');
    const out: { kind: string; text: string }[] = [];
    for (const n of json.content ?? []) { const t = text(n).trim(); if (t) out.push({ kind: n.type === 'heading' ? 'h' : n.type === 'bulletList' || n.type === 'orderedList' ? 'li' : 'p', text: t }); if (out.length >= 9) break; }
    return out;
  } catch { return []; }
}

export default async function Documents({ searchParams }: { searchParams: Promise<{ error?: string; open?: string }> }) {
  const sp = await searchParams;
  const { sb, user } = await getMe();
  const [{ data: docs }, { data: people }, { data: members }] = await Promise.all([
    sb.from('documents').select('id,title,owner_id,updated_at,article_id,from_article_id').order('updated_at', { ascending: false }),
    sb.from('profiles').select('id,email,full_name'),
    sb.from('document_members').select('document_id,user_id,access'),
  ]);
  const who = (id: string) => { const p = people?.find((x) => x.id === id); return id === user.id ? 'You' : p?.full_name || p?.email || 'Someone'; };
  const list = docs ?? [];
  const cur = list.find((d) => d.id === sp.open) ?? list[0];
  const curMembers = cur ? (members ?? []).filter((x) => x.document_id === cur.id) : [];
  const [{ data: st }, { data: comments }] = cur ? await Promise.all([
    sb.from('document_states').select('state').eq('document_id', cur.id).maybeSingle(),
    sb.from('document_comments').select('id,author_id,body,created_at,resolved,parent_id').eq('document_id', cur.id).is('parent_id', null).order('created_at', { ascending: false }).limit(3),
  ]) : [{ data: null }, { data: [] as any[] }];
  const lines = excerpt(st?.state);
  const Av = ({ id, size = 28 }: { id: string; size?: number }) => (<b className="dl-av" title={who(id)} style={{ background: colorFor(id), width: size, height: size, fontSize: Math.round(size * .4) }}>{initials(who(id) === 'You' ? 'You' : who(id))}</b>);

  return (<div className="dl">
    <div className="dl-left">
      <h1>Word Documents</h1>
      <form action={createDocument} className="dl-new"><TitleInput /><button className="btn orange">+ New Word Document</button></form>
      {sp.error && <div className="note err">{sp.error}</div>}
      <div className="dl-list">
        {list.map((d) => (<Link key={d.id} href={`/admin/documents?open=${d.id}`} className={`dl-item${cur?.id === d.id ? ' on' : ''}`}>
          <span className="dl-ico" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2F6F8F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></svg></span>
          <span><strong>{d.title}</strong><em>{who(d.owner_id)} · {fmtDate(d.updated_at)}{d.from_article_id ? ' · From an article' : ''}{d.article_id ? ' · Article created' : ''}</em></span></Link>))}
        {!list.length && <p className="muted" style={{ padding: 12 }}>No Word Documents yet. Name one above to start, or ask someone to share theirs with you.</p>}
      </div>
    </div>

    {cur && (<div className="dl-right">
      <div className="dl-top">
        <div><h2>{cur.title}</h2>
          <div className="dl-who"><span className="dl-avs"><Av id={cur.owner_id} size={30} />{curMembers.map((m) => <Av key={m.user_id} id={m.user_id} size={30} />)}</span>
            <span>{curMembers.length ? `${who(cur.owner_id)} and ${curMembers.map((m) => who(m.user_id)).join(', ')}` : 'Only you'} · edited {fmtDate(cur.updated_at)}</span></div>
          {cur.from_article_id && <span className="dl-tag">Made from an article for revision</span>}
          {cur.article_id && <span className="dl-tag ok">Article created</span>}</div>
        <div className="dl-acts">
          {cur.owner_id === user.id && <form action={deleteDocument}><input type="hidden" name="id" value={cur.id} /><ConfirmButton message="Delete this Word Document and its history permanently?">Delete</ConfirmButton></form>}
          <Link className="btn ghost" href={`/admin/documents/${cur.id}`}>Share</Link>
          <Link className="btn" href={`/admin/documents/${cur.id}`}>Open</Link></div>
      </div>
      <div className="dl-body">
        <div className="dl-page-wrap"><div className="dl-page">
          {lines.length ? lines.map((l, i) => l.kind === 'h' ? <h3 key={i}>{l.text}</h3> : <p key={i} className={l.kind === 'li' ? 'li' : ''}>{l.text}</p>) : <p className="muted">This document is empty. Open it to start writing.</p>}
        </div></div>
        <div className="dl-comments"><h3>Recent comments</h3>
          {comments?.length ? comments.map((c: any) => (<div key={c.id} className="dl-comment"><Av id={c.author_id} /><div><b>{who(c.author_id)} <span>· {fmtDate(c.created_at)}</span></b><p>{c.body}</p></div></div>)) : <p className="muted">No comments yet.</p>}
        </div>
      </div>
    </div>)}
  </div>);
}
