'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import { generateHTML, generateJSON } from '@tiptap/html';
import * as Y from 'yjs';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { SupabaseProvider, b64, unb64, type CollabStatus } from '@/lib/collab/provider';
import { docExtensions } from '@/lib/docs/extensions';
import { documentToArticle } from '@/app/admin/doc-actions';

type Person = { id: string; name: string; email: string };
type Member = { user_id: string; access: string };
type Comment = { id: string; parent_id: string | null; author_id: string; body: string; quote: string | null; resolved: boolean; created_at: string };
type Version = { id: string; label: string | null; created_by: string | null; created_at: string };
type Props = {
  doc: { id: string; title: string; ownerId: string; articleId: string | null };
  state: string;
  me: { id: string; name: string; color: string; access: 'edit' | 'view'; isOwner: boolean; canMakeArticle: boolean; isEditor: boolean };
  members: Member[]; people: Person[];
};

const ago = (d: string) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
const clip = (t: string, n = 90) => (t.length > n ? t.slice(0, n) + '…' : t);

export default function DocWorkspace({ doc, state, me, members, people }: Props) {
  const readOnly = me.access === 'view';
  const [title, setTitle] = useState(doc.title);
  const [tab, setTab] = useState<'comments' | 'history'>('comments');
  const [mem, setMem] = useState<Member[]>(members);
  const [shareOpen, setShareOpen] = useState(false);
  const [pick, setPick] = useState('');
  const [pickAccess, setPickAccess] = useState('edit');
  const [shareMsg, setShareMsg] = useState('');
  const [shareBusy, setShareBusy] = useState(false);
  const [status, setStatus] = useState<CollabStatus>('connecting');
  const [peers, setPeers] = useState<string[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [versions, setVersions] = useState<Version[]>([]);
    const [composer, setComposer] = useState<{ from: number; to: number; quote: string } | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ id: string; html: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [bubble, setBubble] = useState<{ top: number; left: number } | null>(null);
  const [msg, setMsg] = useState('');
  const changed = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const nameOf = (id: string | null) => (id === me.id ? 'You' : people.find((p) => p.id === id)?.name ?? 'Someone');

  const shared = useMemo(() => {
    const ydoc = new Y.Doc();
    Y.applyUpdate(ydoc, unb64(state));
    const provider = new SupabaseProvider(ydoc, doc.id, { topic: `doc:${doc.id}`, table: 'document_states', column: 'document_id', readOnly });
    provider.awareness.setLocalStateField('user', { name: me.name, color: me.color });
    return { ydoc, provider };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const editor = useEditor({
    extensions: [...docExtensions(), Collaboration.configure({ document: shared.ydoc }), CollaborationCursor.configure({ provider: shared.provider, user: { name: me.name, color: me.color } })],
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: 'tiptap doc-body' },
      handleClick(view, pos) {
        const n = view.state.doc.nodeAt(pos);
        const m = n?.marks.find((x) => x.type.name === 'comment');
        if (m) { setActive(String(m.attrs.commentId)); setTab('comments'); }
        return false;
      },
    },
    onUpdate: () => { changed.current = true; },
  });

  useEffect(() => { editor?.setEditable(!readOnly); }, [editor, readOnly]);

  // a small Comment button follows the highlighted text
  useEffect(() => {
    if (!editor || readOnly) return;
    const upd = () => {
      const { from, to, empty } = editor.state.selection;
      if (empty || !editor.isFocused) { setBubble(null); return; }
      try {
        const c = editor.view.coordsAtPos(to);
        const left = Math.min(Math.max(c.left - 40, 12), window.innerWidth - 150);
        setBubble({ top: Math.max(c.top - 46, 8), left });
      } catch { setBubble(null); }
    };
    editor.on('selectionUpdate', upd); editor.on('blur', () => setTimeout(() => { if (!editor.isFocused) setBubble(null); }, 150)); editor.on('focus', upd);
    window.addEventListener('scroll', upd, true); window.addEventListener('resize', upd);
    return () => { editor.off('selectionUpdate', upd); editor.off('focus', upd); window.removeEventListener('scroll', upd, true); window.removeEventListener('resize', upd); };
  }, [editor, readOnly]);

  // connection, presence and pings
  const loadComments = async () => {
    const { data } = await supabaseBrowser().from('document_comments').select('id,parent_id,author_id,body,quote,resolved,created_at').eq('document_id', doc.id).order('created_at');
    setComments((data ?? []) as Comment[]);
  };
  const loadVersions = async () => {
    const { data } = await supabaseBrowser().from('document_versions').select('id,label,created_by,created_at').eq('document_id', doc.id).order('created_at', { ascending: false }).limit(60);
    setVersions((data ?? []) as Version[]);
  };
  useEffect(() => {
    const { provider } = shared;
    provider.onStatus = setStatus; provider.onPing = () => { loadComments(); };
    const upd = () => setPeers([...new Set([...provider.awareness.getStates().entries()].filter(([id]) => id !== provider.doc.clientID).map(([, st]: any) => st.user?.name).filter(Boolean))] as string[]);
    provider.awareness.on('change', upd);
    provider.connect(); loadComments(); loadVersions();
    const leave = () => { provider.destroy(); };
    window.addEventListener('beforeunload', leave);
    return () => { window.removeEventListener('beforeunload', leave); provider.awareness.off('change', upd); provider.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shared]);

  // title, "last changed" and automatic versions
  const saveTitle = async () => { if (!readOnly && title.trim() && title !== doc.title) await supabaseBrowser().from('documents').update({ title: title.trim(), updated_at: new Date().toISOString() }).eq('id', doc.id); };
  const snapshot = async (label: string | null) => {
    if (!editor || readOnly) return;
    const sb = supabaseBrowser();
    await sb.from('document_versions').insert({ document_id: doc.id, label, html: editor.getHTML(), state: b64(Y.encodeStateAsUpdate(shared.ydoc)), created_by: me.id });
    loadVersions();
  };
  useEffect(() => {
    if (readOnly) return;
    const t = setInterval(async () => {
      if (!changed.current) return;
      changed.current = false;
      const sb = supabaseBrowser();
      await sb.from('documents').update({ updated_at: new Date().toISOString() }).eq('id', doc.id);
      const { data } = await sb.from('document_versions').select('created_at').eq('document_id', doc.id).order('created_at', { ascending: false }).limit(1);
      if (!data?.[0] || Date.now() - new Date(data[0].created_at).getTime() > 10 * 60 * 1000) snapshot(null);
    }, 60000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  if (!editor) return <div className="doc-loading">Loading the Word Document…</div>;

  // ───────── comments ─────────
  const ping = () => shared.provider.send('c', { t: String(Date.now()) });
  const markRanges = (id: string) => {
    const out: { from: number; to: number }[] = [];
    editor.state.doc.descendants((node, pos) => { if (node.isText && node.marks.some((m) => m.type.name === 'comment' && m.attrs.commentId === id)) out.push({ from: pos, to: pos + node.nodeSize }); });
    return out;
  };
  const stripMark = (id: string) => {
    let tr = editor.state.tr; const t = editor.schema.marks.comment;
    for (const r of markRanges(id)) tr = tr.removeMark(r.from, r.to, t);
    editor.view.dispatch(tr);
  };
  const startComment = () => {
    const { from, to, empty } = editor.state.selection;
    if (empty) { setMsg('Select some text first, then press Comment.'); setTimeout(() => setMsg(''), 3000); return; }
    setComposer({ from, to, quote: editor.state.doc.textBetween(from, to, ' ') }); setTab('comments');
  };
  const addComment = async (body: string, parent?: string) => {
    if (!body.trim()) return;
    const sb = supabaseBrowser();
    const { data, error } = await sb.from('document_comments').insert({ document_id: doc.id, author_id: me.id, body: body.trim(), parent_id: parent ?? null, quote: parent ? null : composer?.quote ?? null }).select('id').single();
    if (error || !data) { setMsg(error?.message ?? 'Could not save the comment.'); return; }
    if (!parent && composer) {
      editor.chain().focus().setTextSelection({ from: composer.from, to: composer.to }).setMark('comment', { commentId: data.id }).run();
      setComposer(null); setActive(data.id);
    }
    await loadComments(); ping();
  };
  const resolve = async (c: Comment) => { stripMark(c.id); await supabaseBrowser().from('document_comments').update({ resolved: true }).eq('id', c.id); await loadComments(); ping(); };
  const removeComment = async (c: Comment) => { if (!c.parent_id) stripMark(c.id); await supabaseBrowser().from('document_comments').delete().eq('id', c.id); await loadComments(); ping(); };
  const jump = (id: string) => { setActive(id); const r = markRanges(id)[0]; if (r) { editor.chain().focus().setTextSelection(r.from).scrollIntoView().run(); } };

  // ───────── versions ─────────
  const open = async (v: Version) => {
    const { data } = await supabaseBrowser().from('document_versions').select('html').eq('document_id', doc.id).eq('id', v.id).single();
    if (!data) return;
    const ext = docExtensions();
    setPreview({ id: v.id, html: generateHTML(generateJSON(data.html, ext), ext) });
  };
  const restore = async () => {
    if (!preview || !confirm('Replace the current document with this version? The current text is saved as a version first, so nothing is lost.')) return;
    await snapshot('Before restoring an earlier version');
    editor.commands.setContent(preview.html); setPreview(null); setTab('history');
  };

  // ───────── toolbar ─────────
  const B = ({ on, run, children, label }: { on?: boolean; run: () => void; children: React.ReactNode; label: string }) => (
    <button type="button" className={on ? 'on' : ''} onClick={run} title={label} aria-label={label} disabled={readOnly}>{children}</button>);
  const link = () => {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link address (leave empty to remove)', prev ?? 'https://');
    if (url === null) return;
    if (url === '') editor.chain().focus().unsetLink().run(); else editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };
  const upload = async (f: File) => {
    setBusy(true);
    const sb = supabaseBrowser(); const path = `documents/${Date.now()}-${f.name.replace(/[^a-z0-9.]+/gi, '-')}`;
    const { error } = await sb.storage.from('media').upload(path, f, { cacheControl: '31536000' });
    setBusy(false);
    if (error) { alert('Upload failed: ' + error.message); return; }
    editor.chain().focus().setImage({ src: sb.storage.from('media').getPublicUrl(path).data.publicUrl, alt: f.name }).run();
  };
  const roots = comments.filter((c) => !c.parent_id);
  const open_ = roots.filter((c) => !c.resolved); const done = roots.filter((c) => c.resolved);
  const shareable = people.filter((p) => p.id !== doc.ownerId && !mem.some((m) => m.user_id === p.id) && p.id !== me.id);
  const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  const addMember = async () => {
    if (!pick) { setShareMsg('Choose a person first.'); return; }
    setShareBusy(true); setShareMsg('');
    const { error } = await supabaseBrowser().from('document_members').upsert({ document_id: doc.id, user_id: pick, access: pickAccess });
    setShareBusy(false);
    if (error) { setShareMsg('Could not add them: ' + error.message); return; }
    setMem((m) => [...m.filter((x) => x.user_id !== pick), { user_id: pick, access: pickAccess }]); setPick(''); setShareMsg('Added. They will now see this Word Document under Word Documents.');
  };
  const setAccess = async (uid: string, access: string) => {
    const { error } = await supabaseBrowser().from('document_members').update({ access }).eq('document_id', doc.id).eq('user_id', uid);
    if (error) { setShareMsg(error.message); return; }
    setMem((m) => m.map((x) => (x.user_id === uid ? { ...x, access } : x)));
  };
  const removeMember = async (uid: string) => {
    const { error } = await supabaseBrowser().from('document_members').delete().eq('document_id', doc.id).eq('user_id', uid);
    if (error) { setShareMsg(error.message); return; }
    setMem((m) => m.filter((x) => x.user_id !== uid)); setShareMsg('');
  };

  return (
    <div className="dw">
      <header className="dw-top">
        <a className="dw-back" href="/admin/documents" aria-label="Back to Word Documents">← Word Documents</a>
        <input className="dw-title" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} readOnly={readOnly} aria-label="Word Document title" />
        <div className="dw-right">
          <span className={`dw-status ${status}`}><i />{status === 'live' ? 'Live' : status === 'connecting' ? 'Connecting' : 'Offline'}</span>
          {peers.length > 0 && <span className="dw-peers" title={peers.join(', ')}>{peers.slice(0, 4).map((n) => <b key={n}>{initials(n)}</b>)}</span>}
          {me.canMakeArticle && !readOnly && (
            <form action={documentToArticle} onSubmit={(e) => { (e.currentTarget.elements.namedItem('html') as HTMLInputElement).value = editor.getHTML(); }}>
              <input type="hidden" name="id" value={doc.id} /><input type="hidden" name="html" defaultValue="" />
              <button className="dw-btn" title="Turn this Word Document into a draft article">Make Article</button>
            </form>)}
          <button type="button" className="dw-share" onClick={() => { setShareOpen(true); setShareMsg(''); }}>Share</button>
        </div>
      </header>

      <div className="dw-toolbar" role="toolbar" aria-label="Formatting">
        <div className="g">
          <B label="Title: the biggest heading, for the top of the document" on={editor.isActive('heading', { level: 1 })} run={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>Title</B>
          <B label="Heading: a section heading" on={editor.isActive('heading', { level: 2 })} run={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>Heading</B>
          <B label="Subheading: a smaller heading under a section" on={editor.isActive('heading', { level: 3 })} run={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>Subheading</B>
        </div><span className="sep" />
        <div className="g">
          <B label="Bold" on={editor.isActive('bold')} run={() => editor.chain().focus().toggleBold().run()}><b>B</b></B>
          <B label="Italic" on={editor.isActive('italic')} run={() => editor.chain().focus().toggleItalic().run()}><i style={{ fontFamily: 'Georgia,serif' }}>I</i></B>
          <B label="Link" on={editor.isActive('link')} run={link}><u>Link</u></B>
        </div><span className="sep" />
        <div className="g">
          <B label="Bulleted list" on={editor.isActive('bulletList')} run={() => editor.chain().focus().toggleBulletList().run()}>• List</B>
          <B label="Numbered list" on={editor.isActive('orderedList')} run={() => editor.chain().focus().toggleOrderedList().run()}>1. List</B>
          <B label="Quote" on={editor.isActive('blockquote')} run={() => editor.chain().focus().toggleBlockquote().run()}>“ ”</B>
          <B label="Insert image" run={() => fileRef.current?.click()}>{busy ? '…' : 'Image'}</B>
        </div><span className="sep" />
        <div className="g">
          <B label="Undo" run={() => editor.chain().focus().undo().run()}>↶</B>
          <B label="Redo" run={() => editor.chain().focus().redo().run()}>↷</B>
        </div>
        <button type="button" className="dw-comment" onClick={startComment} disabled={readOnly}>＋ Comment</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
      </div>
      {msg && <div className="dw-hint err">{msg}</div>}

      {bubble && !composer && (
        <button type="button" className="dw-bubble" style={{ top: bubble.top, left: bubble.left }}
          onMouseDown={(e) => e.preventDefault()} onClick={() => { startComment(); setBubble(null); }}>＋ Comment</button>)}
      <div className="dw-body">
        <main className="dw-canvas"><div className="dw-page"><EditorContent editor={editor} /></div></main>

        <div className="dw-side">
          <div className="dw-tabs" role="tablist">
            {([['comments', 'Comments', open_.length], ['history', 'History', 0]] as const).map(([k, l, c]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{c > 0 && <em>{c}</em>}</button>))}
          </div>

          {tab === 'comments' && (<div className="dw-panel">
            {composer && (<CommentBox quote={composer.quote} onCancel={() => setComposer(null)} onSubmit={(b) => addComment(b)} label="Comment" />)}
            {!composer && !roots.length && <div className="dw-empty"><b>No comments yet</b><span>Select some text, then press Add Comment.</span></div>}
            {open_.map((c) => (<Thread key={c.id} c={c} replies={comments.filter((r) => r.parent_id === c.id)} active={active === c.id} nameOf={nameOf} me={me} onJump={() => jump(c.id)} onReply={(b) => addComment(b, c.id)} onResolve={() => resolve(c)} onDelete={removeComment} canWrite={!readOnly} />))}
            {done.length > 0 && <details className="dw-done"><summary>Resolved ({done.length})</summary>
              {done.map((c) => (<Thread key={c.id} c={c} replies={comments.filter((r) => r.parent_id === c.id)} active={false} nameOf={nameOf} me={me} onJump={() => {}} onReply={() => {}} onResolve={() => {}} onDelete={removeComment} canWrite={false} />))}</details>}
          </div>)}

          {tab === 'history' && (<div className="dw-panel">
            {!readOnly && <button className="dw-btn solid" onClick={() => { const l = window.prompt('Name this version (optional)', ''); if (l !== null) snapshot(l.trim() || 'Saved version'); }}>Save a Version</button>}
            <p className="dw-hint-s">A version is also saved automatically every few minutes while people are editing.</p>
            {preview && (<div className="dw-card sel">
              <div className="dw-meta"><b>Preview</b></div>
              <div className="doc-preview" dangerouslySetInnerHTML={{ __html: preview.html }} />
              <div className="dw-row">{!readOnly && <button className="dw-btn solid" onClick={restore}>Restore This Version</button>}<button className="dw-btn" onClick={() => setPreview(null)}>Close</button></div>
            </div>)}
            {versions.map((v) => (<button key={v.id} className={`dw-version${preview?.id === v.id ? ' on' : ''}`} onClick={() => open(v)}>
              <b>{v.label ?? 'Auto-saved'}</b><span>{nameOf(v.created_by)} · {ago(v.created_at)}</span></button>))}
            {!versions.length && <div className="dw-empty"><b>No versions yet</b></div>}
          </div>)}
        </div>
      </div>

      {shareOpen && (
        <div className="dw-modal" role="dialog" aria-modal="true" aria-label="Share this Word Document" onClick={(e) => { if (e.target === e.currentTarget) setShareOpen(false); }}>
          <div className="dw-dialog">
            <div className="dw-dhead"><h2>Share “{clip(title, 40)}”</h2><button type="button" onClick={() => setShareOpen(false)} aria-label="Close">✕</button></div>
            {me.isOwner && (<div className="dw-add">
              <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Person">
                <option value="">Choose a person…</option>{shareable.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.email}</option>)}</select>
              <select value={pickAccess} onChange={(e) => setPickAccess(e.target.value)} aria-label="Access"><option value="edit">Can edit</option><option value="view">Can view</option></select>
              <button type="button" className="dw-btn solid" onClick={addMember} disabled={shareBusy}>{shareBusy ? 'Adding…' : 'Add'}</button>
            </div>)}
            {me.isOwner && !shareable.length && <p className="dw-hint-s">Everyone on the team already has access. To add someone new, create their account under Team first.</p>}
            {shareMsg && <p className={`dw-msg${shareMsg.startsWith('Could not') ? ' err' : ''}`}>{shareMsg}</p>}
            <p className="dw-sub">People with access</p>
            <ul className="dw-people">
              <li><b className="av" style={{ background: '#0B2D4B' }}>{initials(nameOf(doc.ownerId))}</b><span>{nameOf(doc.ownerId)}</span><em>Owner</em></li>
              {mem.map((m) => (<li key={m.user_id}><b className="av" style={{ background: '#2F6F8F' }}>{initials(nameOf(m.user_id))}</b><span>{nameOf(m.user_id)}</span>
                {me.isOwner ? (<><select value={m.access} onChange={(e) => setAccess(m.user_id, e.target.value)} aria-label="Access"><option value="edit">Can edit</option><option value="view">Can view</option></select>
                  <button type="button" className="dw-x" onClick={() => removeMember(m.user_id)} aria-label={`Remove ${nameOf(m.user_id)}`}>Remove</button></>) : <em>{m.access === 'edit' ? 'Can edit' : 'Can view'}</em>}</li>))}
            </ul>
            {!me.isOwner && <p className="dw-hint-s">Only the owner can change who has access.</p>}
          </div>
        </div>)}
    </div>
  );
}

function CommentBox({ quote, onSubmit, onCancel, label }: { quote?: string; onSubmit: (b: string) => void; onCancel?: () => void; label: string }) {
  const [v, setV] = useState('');
  return (<div className="dw-card">
    {quote && <blockquote className="dw-quote">{clip(quote, 120)}</blockquote>}
    <textarea className="dw-ta" rows={3} value={v} onChange={(e) => setV(e.target.value)} placeholder="Write a comment…" autoFocus />
    <div className="dw-row">
      <button className="dw-btn solid" onClick={() => { onSubmit(v); setV(''); }} disabled={!v.trim()}>{label}</button>{onCancel && <button className="dw-btn" onClick={onCancel}>Cancel</button>}</div></div>);
}

function Thread({ c, replies, active, nameOf, me, onJump, onReply, onResolve, onDelete, canWrite }: {
  c: Comment; replies: Comment[]; active: boolean; nameOf: (id: string | null) => string; me: Props['me'];
  onJump: () => void; onReply: (b: string) => void; onResolve: () => void; onDelete: (c: Comment) => void; canWrite: boolean;
}) {
  const [reply, setReply] = useState(false);
  const Row = ({ x }: { x: Comment }) => (<div className="doc-comment-row">
    <div className="dw-meta"><b>{nameOf(x.author_id)}</b> · {ago(x.created_at)}{(x.author_id === me.id || me.isOwner) && <button className="dw-x" onClick={() => onDelete(x)}>Delete</button>}</div>
    <p style={{ whiteSpace: 'pre-wrap' }}>{x.body}</p></div>);
  return (<div className={`dw-card${active ? ' sel' : ''}`}>
    {c.quote && <blockquote className="dw-quote" onClick={onJump} style={{ cursor: 'pointer' }}>{clip(c.quote, 120)}</blockquote>}
    <Row x={c} />{replies.map((r) => <Row key={r.id} x={r} />)}
    {canWrite && (<div className="dw-row">
      <button className="dw-btn" onClick={() => setReply(!reply)}>Reply</button><button className="dw-btn" onClick={onResolve}>Resolve</button></div>)}
    {reply && <CommentBox label="Reply" onSubmit={(b) => { onReply(b); setReply(false); }} onCancel={() => setReply(false)} />}
  </div>);
}
