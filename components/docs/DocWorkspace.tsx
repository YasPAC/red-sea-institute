'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import { generateHTML, generateJSON } from '@tiptap/html';
import { TextSelection } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import type { Node as PMNode } from '@tiptap/pm/model';
import * as Y from 'yjs';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { SupabaseProvider, b64, unb64, type CollabStatus } from '@/lib/collab/provider';
import { docExtensions } from '@/lib/docs/extensions';
import { shareDocument, unshareDocument, documentToArticle } from '@/app/admin/doc-actions';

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
type Mode = 'edit' | 'suggest' | 'view';
type Group = { sid: string; author: string; authorId: string; adds: { from: number; to: number }[]; dels: { from: number; to: number }[]; addText: string; delText: string };

const ago = (d: string) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
const clip = (t: string, n = 90) => (t.length > n ? t.slice(0, n) + '…' : t);

function collectGroups(doc: PMNode): Group[] {
  const map = new Map<string, Group>();
  doc.descendants((node, pos) => {
    if (!node.isText) return;
    for (const m of node.marks) {
      if (m.type.name !== 'suggestAdd' && m.type.name !== 'suggestDel') continue;
      const sid = String(m.attrs.sid);
      const g = map.get(sid) ?? { sid, author: String(m.attrs.author ?? 'Someone'), authorId: String(m.attrs.authorId ?? ''), adds: [], dels: [], addText: '', delText: '' };
      const r = { from: pos, to: pos + node.nodeSize };
      if (m.type.name === 'suggestAdd') { g.adds.push(r); g.addText += node.text; } else { g.dels.push(r); g.delText += node.text; }
      map.set(sid, g);
    }
  });
  return [...map.values()];
}

export default function DocWorkspace({ doc, state, me, members, people }: Props) {
  const readOnly = me.access === 'view';
  const [title, setTitle] = useState(doc.title);
  const [mode, setMode] = useState<Mode>(readOnly ? 'view' : 'edit');
  const [tab, setTab] = useState<'comments' | 'suggestions' | 'history' | 'share'>('comments');
  const [status, setStatus] = useState<CollabStatus>('connecting');
  const [peers, setPeers] = useState<string[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [versions, setVersions] = useState<Version[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [composer, setComposer] = useState<{ from: number; to: number; quote: string } | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ id: string; html: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const modeRef = useRef<Mode>(mode); modeRef.current = mode;
  const sidRef = useRef({ id: '', at: 0 });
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

  // ───────── suggesting mode ─────────
  const attrs = () => {
    const now = Date.now();
    if (!sidRef.current.id || now - sidRef.current.at > 8000) sidRef.current.id = Math.random().toString(36).slice(2, 10);
    sidRef.current.at = now;
    return { sid: sidRef.current.id, author: me.name, authorId: me.id };
  };
  const suggestDelete = (view: EditorView, from: number, to: number) => {
    const { schema } = view.state; const a = attrs(); let tr = view.state.tr;
    const ranges: { from: number; to: number; own: boolean }[] = [];
    view.state.doc.nodesBetween(from, to, (node, pos) => {
      if (!node.isText) return true;
      if (!node.marks.some((m) => m.type === schema.marks.suggestDel))
        ranges.push({ from: Math.max(pos, from), to: Math.min(pos + node.nodeSize, to), own: node.marks.some((m) => m.type === schema.marks.suggestAdd && m.attrs.authorId === me.id) });
      return false;
    });
    for (const r of ranges.reverse()) tr = r.own ? tr.delete(r.from, r.to) : tr.addMark(r.from, r.to, schema.marks.suggestDel.create(a));
    return { tr, ownAll: ranges.length > 0 && ranges.every((r) => r.own) };
  };
  const suggestInsert = (view: EditorView, from: number, to: number, text: string) => {
    const { schema } = view.state;
    let tr = view.state.tr;
    if (to > from) tr = suggestDelete(view, from, to).tr;
    const pos = tr.mapping.map(to);
    tr = tr.insert(pos, schema.text(text, [schema.marks.suggestAdd.create(attrs())]));
    view.dispatch(tr.setSelection(TextSelection.create(tr.doc, pos + text.length)));
  };

  const editor = useEditor({
    extensions: [...docExtensions(), Collaboration.configure({ document: shared.ydoc }), CollaborationCursor.configure({ provider: shared.provider, user: { name: me.name, color: me.color } })],
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: 'tiptap doc-body' },
      handleTextInput(view, from, to, text) {
        if (modeRef.current !== 'suggest') return false;
        suggestInsert(view, from, to, text); return true;
      },
      handlePaste(view, event) {
        if (modeRef.current !== 'suggest') return false;
        const t = event.clipboardData?.getData('text/plain') ?? '';
        if (!t || t.includes('\n')) return false;
        const { from, to } = view.state.selection; suggestInsert(view, from, to, t); return true;
      },
      handleKeyDown(view, ev) {
        if (modeRef.current !== 'suggest' || (ev.key !== 'Backspace' && ev.key !== 'Delete') || ev.metaKey || ev.ctrlKey || ev.altKey) return false;
        const { from, to, empty, $from } = view.state.selection;
        if (!empty) {
          const { tr } = suggestDelete(view, from, to);
          view.dispatch(tr.setSelection(TextSelection.create(tr.doc, Math.min(tr.mapping.map(from), tr.doc.content.size)))); ev.preventDefault(); return true;
        }
        const back = ev.key === 'Backspace';
        if (back ? $from.parentOffset === 0 : $from.parentOffset === $from.parent.content.size) return false;
        const a = back ? from - 1 : from, b = back ? from : from + 1;
        const node = view.state.doc.nodeAt(a);
        if (!node?.isText) return false;
        ev.preventDefault();
        if (node.marks.some((m) => m.type.name === 'suggestDel')) { view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, back ? a : b))); return true; }
        const { tr, ownAll } = suggestDelete(view, a, b);
        view.dispatch(tr.setSelection(TextSelection.create(tr.doc, Math.min(ownAll ? a : back ? a : b, tr.doc.content.size)))); return true;
      },
      handleClick(view, pos) {
        const n = view.state.doc.nodeAt(pos);
        const m = n?.marks.find((x) => x.type.name === 'comment');
        if (m) { setActive(String(m.attrs.commentId)); setTab('comments'); }
        return false;
      },
      handleDOMEvents: {
        cut(view, ev) {
          if (modeRef.current !== 'suggest') return false;
          const { from, to, empty } = view.state.selection; if (empty) return false;
          ev.preventDefault();
          navigator.clipboard?.writeText(view.state.doc.textBetween(from, to, '\n')).catch(() => {});
          const { tr } = suggestDelete(view, from, to); view.dispatch(tr); return true;
        },
      },
    },
    onUpdate: () => { changed.current = true; },
  });

  useEffect(() => { editor?.setEditable(!readOnly && mode !== 'view'); }, [editor, mode, readOnly]);

  // suggestions list follows the document
  useEffect(() => {
    if (!editor) return;
    const upd = () => setGroups(collectGroups(editor.state.doc));
    upd(); editor.on('transaction', upd);
    return () => { editor.off('transaction', upd); };
  }, [editor]);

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

  if (!editor) return <div className="doc-loading">Loading the document…</div>;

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

  // ───────── suggestions ─────────
  const resolveGroup = (g: Group, accept: boolean) => {
    const { schema } = editor.state; let tr = editor.state.tr;
    const ops = [
      ...g.adds.map((r) => ({ ...r, del: !accept, type: 'add' as const })), ...g.dels.map((r) => ({ ...r, del: accept, type: 'del' as const })),
    ].sort((a, b) => b.from - a.from);
    for (const o of ops) tr = o.del ? tr.delete(o.from, o.to) : tr.removeMark(o.from, o.to, o.type === 'add' ? schema.marks.suggestAdd : schema.marks.suggestDel);
    editor.view.dispatch(tr);
  };
  const resolveAll = (accept: boolean) => {
    const { schema } = editor.state; let tr = editor.state.tr;
    const ops: { from: number; to: number; del: boolean; type: 'add' | 'del' }[] = [];
    for (const g of collectGroups(editor.state.doc)) { g.adds.forEach((r) => ops.push({ ...r, del: !accept, type: 'add' })); g.dels.forEach((r) => ops.push({ ...r, del: accept, type: 'del' })); }
    ops.sort((a, b) => b.from - a.from);
    for (const o of ops) tr = o.del ? tr.delete(o.from, o.to) : tr.removeMark(o.from, o.to, o.type === 'add' ? schema.marks.suggestAdd : schema.marks.suggestDel);
    editor.view.dispatch(tr);
  };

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
    <button type="button" className={on ? 'on' : ''} onClick={run} title={label} aria-label={label} disabled={readOnly || mode === 'view'}>{children}</button>);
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
  const shareable = people.filter((p) => p.id !== doc.ownerId && !members.some((m) => m.user_id === p.id) && p.id !== me.id);

  return (
    <div className="doc-ws">
      <div className="doc-top">
        <input className="doc-title" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} readOnly={readOnly} aria-label="Document title" />
        <div className="doc-status"><span className={`dot ${status}`} />{status === 'live' ? 'Live' : status === 'connecting' ? 'Connecting…' : 'Offline'}{peers.length > 0 && <span className="muted"> · {peers.join(', ')}</span>}</div>
        {!readOnly && (
          <select className="field doc-mode" value={mode} onChange={(e) => setMode(e.target.value as Mode)} aria-label="Mode">
            <option value="edit">Editing</option><option value="suggest">Suggesting</option><option value="view">Viewing</option>
          </select>)}
        <button type="button" className="btn ghost sm" onClick={() => setTab('share')}>Share</button>
      </div>

      <div className="doc-cols">
        <div className="doc-center">
          <div className="toolbar doc-toolbar" role="toolbar" aria-label="Formatting">
            <B label="Title" on={editor.isActive('heading', { level: 1 })} run={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>Title</B>
            <B label="Heading" on={editor.isActive('heading', { level: 2 })} run={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>Heading</B>
            <B label="Subheading" on={editor.isActive('heading', { level: 3 })} run={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>Subheading</B>
            <B label="Bold" on={editor.isActive('bold')} run={() => editor.chain().focus().toggleBold().run()}><b>B</b></B>
            <B label="Italic" on={editor.isActive('italic')} run={() => editor.chain().focus().toggleItalic().run()}><i>I</i></B>
            <B label="Link" on={editor.isActive('link')} run={link}>Link</B>
            <B label="Bullet list" on={editor.isActive('bulletList')} run={() => editor.chain().focus().toggleBulletList().run()}>• List</B>
            <B label="Numbered list" on={editor.isActive('orderedList')} run={() => editor.chain().focus().toggleOrderedList().run()}>1. List</B>
            <B label="Quote" on={editor.isActive('blockquote')} run={() => editor.chain().focus().toggleBlockquote().run()}>“ Quote</B>
            <B label="Insert Image" run={() => fileRef.current?.click()}>{busy ? 'Uploading…' : 'Image'}</B>
            <B label="Undo" run={() => editor.chain().focus().undo().run()}>↶</B>
            <B label="Redo" run={() => editor.chain().focus().redo().run()}>↷</B>
            <button type="button" className="comment-btn" onClick={startComment} disabled={readOnly}>＋ Comment</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
          </div>
          {mode === 'suggest' && <div className="doc-hint">Suggesting: what you type is added as a suggestion, and what you delete is crossed out. The author accepts or rejects it in the Suggestions tab. Pressing Enter and changing the formatting are not tracked.</div>}
          {msg && <div className="note err" style={{ margin: '8px 0' }}>{msg}</div>}
          <div className="doc-sheet"><EditorContent editor={editor} /></div>
        </div>

        <aside className="doc-side">
          <div className="doc-tabs" role="tablist">
            {([['comments', `Comments${open_.length ? ` (${open_.length})` : ''}`], ['suggestions', `Suggestions${groups.length ? ` (${groups.length})` : ''}`], ['history', 'History'], ['share', 'Share']] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>))}
          </div>

          {tab === 'comments' && (<div className="doc-panel">
            {composer && (<CommentBox quote={composer.quote} onCancel={() => setComposer(null)} onSubmit={(b) => addComment(b)} label="Comment" />)}
            {!composer && !roots.length && <p className="muted">No comments yet. Select some text in the document and press <b>＋ Comment</b>.</p>}
            {open_.map((c) => (<Thread key={c.id} c={c} replies={comments.filter((r) => r.parent_id === c.id)} active={active === c.id} nameOf={nameOf} me={me} onJump={() => jump(c.id)} onReply={(b) => addComment(b, c.id)} onResolve={() => resolve(c)} onDelete={removeComment} canWrite={!readOnly} />))}
            {done.length > 0 && <details style={{ marginTop: 14 }}><summary className="muted" style={{ cursor: 'pointer' }}>Resolved ({done.length})</summary>
              {done.map((c) => (<Thread key={c.id} c={c} replies={comments.filter((r) => r.parent_id === c.id)} active={false} nameOf={nameOf} me={me} onJump={() => {}} onReply={() => {}} onResolve={() => {}} onDelete={removeComment} canWrite={false} />))}</details>}
          </div>)}

          {tab === 'suggestions' && (<div className="doc-panel">
            {!groups.length && <p className="muted">No suggestions. Switch to <b>Suggesting</b> in the menu at the top to propose changes without editing the text directly.</p>}
            {groups.length > 1 && !readOnly && <div className="row-actions" style={{ justifyContent: 'flex-start', marginBottom: 12 }}><button className="btn sm" onClick={() => resolveAll(true)}>Accept All</button><button className="btn ghost sm" onClick={() => resolveAll(false)}>Reject All</button></div>}
            {groups.map((g) => (<div key={g.sid} className="doc-card">
              <div className="doc-meta"><b>{g.authorId === me.id ? 'You' : g.author}</b></div>
              {g.delText && <p><span className="sug-del">{clip(g.delText)}</span></p>}
              {g.addText && <p><span className="sug-add">{clip(g.addText)}</span></p>}
              {!readOnly && <div className="row-actions" style={{ justifyContent: 'flex-start', marginTop: 8 }}><button className="btn sm" onClick={() => resolveGroup(g, true)}>Accept</button><button className="btn ghost sm" onClick={() => resolveGroup(g, false)}>Reject</button></div>}
            </div>))}
          </div>)}

          {tab === 'history' && (<div className="doc-panel">
            {!readOnly && <button className="btn sm" onClick={() => { const l = window.prompt('Name this version (optional)', ''); if (l !== null) snapshot(l.trim() || 'Saved version'); }}>Save a Version</button>}
            <p className="hint">A version is also saved automatically every few minutes while people are editing.</p>
            {preview && (<div className="doc-card" style={{ borderColor: '#2F6F8F' }}>
              <div className="doc-meta"><b>Preview</b></div>
              <div className="doc-preview" dangerouslySetInnerHTML={{ __html: preview.html }} />
              <div className="row-actions" style={{ justifyContent: 'flex-start', marginTop: 8 }}>{!readOnly && <button className="btn sm" onClick={restore}>Restore This Version</button>}<button className="btn ghost sm" onClick={() => setPreview(null)}>Close</button></div>
            </div>)}
            {versions.map((v) => (<button key={v.id} className={`doc-version${preview?.id === v.id ? ' on' : ''}`} onClick={() => open(v)}>
              <b>{v.label ?? 'Auto-saved'}</b><span className="muted">{nameOf(v.created_by)} · {ago(v.created_at)}</span></button>))}
            {!versions.length && <p className="muted">No versions yet.</p>}
          </div>)}

          {tab === 'share' && (<div className="doc-panel">
            <p><b>{nameOf(doc.ownerId)}</b> <span className="muted">(owner)</span></p>
            {members.map((m) => (<div key={m.user_id} className="doc-member"><span>{nameOf(m.user_id)} <em className="muted">· {m.access === 'edit' ? 'Can edit' : 'Can view'}</em></span>
              {me.isOwner && <form action={unshareDocument}><input type="hidden" name="document_id" value={doc.id} /><input type="hidden" name="user_id" value={m.user_id} /><button className="link-btn">Remove</button></form>}</div>))}
            {me.isOwner ? (<form action={shareDocument} className="form" style={{ marginTop: 14 }}>
              <input type="hidden" name="document_id" value={doc.id} />
              <div><label htmlFor="share-user">Add a Person</label>
                <select id="share-user" name="user_id" className="field" required defaultValue="">
                  <option value="" disabled>Choose someone…</option>{shareable.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.email})</option>)}</select></div>
              <div><label htmlFor="share-access">They Can</label><select id="share-access" name="access" className="field"><option value="edit">Edit</option><option value="view">View only</option></select></div>
              <div><button className="btn sm">Share</button></div>
              {!shareable.length && <p className="hint">Everyone with an account already has access. New people can be added under Team.</p>}
            </form>) : <p className="hint">Only the owner can change who has access.</p>}

            {me.canMakeArticle && !readOnly && (<form action={documentToArticle} className="doc-article" onSubmit={(e) => { const f = e.currentTarget; (f.elements.namedItem('html') as HTMLInputElement).value = editor.getHTML(); }}>
              <input type="hidden" name="id" value={doc.id} /><input type="hidden" name="html" defaultValue="" />
              <h4>Ready to Publish?</h4>
              <p className="hint">Creates a draft article from this document. The document stays here. {doc.articleId ? 'An article was already created from it once.' : ''}</p>
              <button className="btn orange sm" disabled={groups.length > 0}>Create an Article from This</button>
              {groups.length > 0 && <p className="hint">Accept or reject the suggestions first.</p>}
            </form>)}
          </div>)}
        </aside>
      </div>
    </div>
  );
}

function CommentBox({ quote, onSubmit, onCancel, label }: { quote?: string; onSubmit: (b: string) => void; onCancel?: () => void; label: string }) {
  const [v, setV] = useState('');
  return (<div className="doc-card">
    {quote && <blockquote className="doc-quote">{clip(quote, 120)}</blockquote>}
    <textarea className="field" rows={3} value={v} onChange={(e) => setV(e.target.value)} placeholder="Write a comment…" autoFocus />
    <div className="row-actions" style={{ justifyContent: 'flex-start', marginTop: 8 }}>
      <button className="btn sm" onClick={() => { onSubmit(v); setV(''); }} disabled={!v.trim()}>{label}</button>{onCancel && <button className="btn ghost sm" onClick={onCancel}>Cancel</button>}</div></div>);
}

function Thread({ c, replies, active, nameOf, me, onJump, onReply, onResolve, onDelete, canWrite }: {
  c: Comment; replies: Comment[]; active: boolean; nameOf: (id: string | null) => string; me: Props['me'];
  onJump: () => void; onReply: (b: string) => void; onResolve: () => void; onDelete: (c: Comment) => void; canWrite: boolean;
}) {
  const [reply, setReply] = useState(false);
  const Row = ({ x }: { x: Comment }) => (<div className="doc-comment-row">
    <div className="doc-meta"><b>{nameOf(x.author_id)}</b> · {ago(x.created_at)}{(x.author_id === me.id || me.isOwner) && <button className="link-btn" onClick={() => onDelete(x)}>Delete</button>}</div>
    <p style={{ whiteSpace: 'pre-wrap' }}>{x.body}</p></div>);
  return (<div className={`doc-card${active ? ' active' : ''}`}>
    {c.quote && <blockquote className="doc-quote" onClick={onJump} style={{ cursor: 'pointer' }}>{clip(c.quote, 120)}</blockquote>}
    <Row x={c} />{replies.map((r) => <Row key={r.id} x={r} />)}
    {canWrite && (<div className="row-actions" style={{ justifyContent: 'flex-start', marginTop: 8 }}>
      <button className="btn ghost sm" onClick={() => setReply(!reply)}>Reply</button><button className="btn ghost sm" onClick={onResolve}>Resolve</button></div>)}
    {reply && <CommentBox label="Reply" onSubmit={(b) => { onReply(b); setReply(false); }} onCancel={() => setReply(false)} />}
  </div>);
}
