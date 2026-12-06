import { notFound } from 'next/navigation';
import ArticleForm from '@/components/admin/ArticleForm';
import { addCollaborator, removeCollaborator } from '../../../actions';
import { getMe } from '@/lib/roles';
import { htmlToDocState } from '@/lib/collab/seed';

export const metadata = { title: 'Edit Article' };
const COLORS = ['#D45A1F', '#2F6F8F', '#6B4E9B', '#2A7A4B', '#B03A5B', '#8A6D1D'];
const colorFor = (id: string) => COLORS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];

export default async function EditArticle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { id } = await params; const sp = await searchParams;
  const { sb, user, name, isEditor } = await getMe();
  const { data: a } = await sb.from('articles').select('*, article_authors(expert_id, position)').eq('id', id).maybeSingle();
  if (!a) notFound();
  const { data: experts } = await sb.from('experts').select('id,name').order('name');
  const authorIds = [...(a.article_authors ?? [])].sort((x: any, y: any) => x.position - y.position).map((x: any) => x.expert_id);

  // contributors can only change their article while it is a draft or has been sent back
  const readOnly = !isEditor && !['draft', 'changes_requested'].includes(a.status);

  // shared document for live co-editing: created from the saved text the first time anyone opens the article
  let state: string | null = null;
  if (!readOnly) {
    let { data: doc } = await sb.from('article_docs').select('state').eq('article_id', id).maybeSingle();
    if (!doc) {
      await sb.from('article_docs').upsert({ article_id: id, state: htmlToDocState(a.body_html ?? '') }, { onConflict: 'article_id', ignoreDuplicates: true });
      ({ data: doc } = await sb.from('article_docs').select('state').eq('article_id', id).maybeSingle());
    }
    state = doc?.state ?? null;
  }

  const [{ data: collabs }, { data: people }] = await Promise.all([
    sb.from('article_collaborators').select('user_id').eq('article_id', id),
    sb.from('profiles').select('id,email,full_name,role').order('email'),
  ]);
  const nameOf = (uid: string) => { const p = people?.find((x) => x.id === uid); return p?.full_name || p?.email || 'Someone'; };
  const owner = a.created_by as string | null;
  const canAdd = isEditor || owner === user.id;
  const taken = new Set([...(collabs ?? []).map((c) => c.user_id), user.id, owner ?? '']);
  const addable = (people ?? []).filter((p) => !taken.has(p.id));

  return (<><h1>Edit Article</h1>{sp.error && <div className="note err">{sp.error}</div>}{sp.saved && <div className="note ok">{sp.saved}</div>}
    <div className="panel">
      <h2>People Working on This Article</h2>
      <div className="collab-list">
        {owner && <span className="collab-chip">{nameOf(owner)} <em className="muted" style={{ fontStyle: 'normal' }}>(author)</em></span>}
        {(collabs ?? []).map((c) => (
          <span key={c.user_id} className="collab-chip">{nameOf(c.user_id)}
            {canAdd && <form action={removeCollaborator}><input type="hidden" name="article_id" value={id} /><input type="hidden" name="user_id" value={c.user_id} /><button aria-label="Remove">Remove</button></form>}
          </span>))}
      </div>
      {canAdd && addable.length > 0 && (
        <form action={addCollaborator} className="inline-form">
          <input type="hidden" name="article_id" value={id} />
          <div style={{ minWidth: 260 }}><label htmlFor="user_id" style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600 }}>Add a Contributor</label>
            <select id="user_id" name="user_id" className="field">{addable.map((p) => <option key={p.id} value={p.id}>{p.full_name ? `${p.full_name} (${p.email})` : p.email}</option>)}</select></div>
          <button className="btn ghost sm">Add</button>
        </form>)}
      <p className="hint">People added here can open this article and edit it together with you, live. Need someone new? An editor can create their account under Team.</p>
    </div>
    <ArticleForm a={a} experts={experts ?? []} authorIds={authorIds} isEditor={isEditor} readOnly={readOnly}
      collab={state ? { articleId: id, state, user: { name, color: colorFor(user.id) } } : undefined} /></>);
}
