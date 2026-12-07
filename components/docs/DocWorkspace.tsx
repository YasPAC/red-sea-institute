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
import { GrammarCheck, type GramPick } from '@/lib/grammar/extension';
import { GrammarMenu, GrammarToggle } from '@/components/admin/GrammarMenu';
import { NoDoubleBlank } from '@/lib/noBlank';
import { applyBlock } from '@/lib/editorActions';
import SelectionMenu from '@/components/admin/SelectionMenu';
import { documentToArticle } from '@/app/admin/doc-actions';

type Person = { id: string; name: string; email: string };
type Member = { user_id: string; access: string };
type Comment = { id: string; parent_id: string | null; author_id: string; body: string; quote: string | null; resolved: boolean; created_at: string };
type Version = { id: string; label: string | null; created_by: string | null; created_at: string };
type Props = {
  doc: { id: string; title: string; ownerId: string; articleId: string | null; fromArticleId?: string | null };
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
  const [mode, setMode] = useState<Mode>(readOnly ? 'view' : 'suggest');
  const [tab, setTab] = useState<'comments' | 'suggestions' | 'history'>('comments');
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
  const [groups, setGroups] = useState<Group[]>([]);
  const [composer, setComposer] = useState<{ from: number; to: number; quote: string } | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ id: string; html: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [bubble, setBubble] = useState<{ top: number; left: number } | null>(null);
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

  const [gpick, setGpick] = useState<GramPick | null>(null);
  const editor = useEditor({
    extensions: [...docExtensions(), Collaboration.configure({ document: shared.ydoc }), CollaborationCursor.configure({ provider: shared.provider, user: { name: me.name, color: me.color } }), GrammarCheck.configure({ onPick: setGpick }), NoDoubleBlank],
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
        if (n?.marks.some((x) => x.type.name === 'suggestAdd' || x.type.name === 'suggestDel')) setTab('suggestions');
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
        <a className="dw-back" href="/admin/documents" aria-label="Back to Word Document">← Word Document</a>
        <input className="dw-title" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} readOnly={readOnly} aria-label="Word Document title" />
        <div className="dw-right">
          <GrammarToggle editor={editor} className="dw-btn dw-gram" />
          <span className={`dw-status ${status}`}><i />{status === 'live' ? 'Live' : status === 'connecting' ? 'Connecting' : 'Offline'}</span>
          {peers.length > 0 && <span className="dw-peers" title={peers.join(', ')}>{peers.slice(0, 4).map((n) => <b key={n}>{initials(n)}</b>)}</span>}
          {!readOnly && (
            <button type="button" className={`dw-switch${mode === 'suggest' ? ' on' : ''}`} role="switch" aria-checked={mode === 'suggest'} onClick={() => setMode(mode === 'suggest' ? 'edit' : 'suggest')}
              title="When on, anything you edit or delete is marked (the original crossed out, the new text in green) until someone accepts or rejects it.">
              <span className="knob" /><span>Track Changes</span>
            </button>)}
          {me.canMakeArticle && !readOnly && (
            <form action={documentToArticle} onSubmit={(e) => { (e.currentTarget.elements.namedItem('html') as HTMLInputElement).value = editor.getHTML(); }}>
              <input type="hidden" name="id" value={doc.id} /><input type="hidden" name="html" defaultValue="" />
              <button className="dw-btn" disabled={groups.length > 0} title={groups.length ? 'Accept or reject the tracked changes first' : doc.fromArticleId ? 'Put these changes back into the article' : 'Turn this Word Document into a draft article'}>{doc.fromArticleId ? 'Update Article' : 'Make Article'}</button>
            </form>)}
          <button type="button" className="dw-share" onClick={() => { setShareOpen(true); setShareMsg(''); }}>Share</button>
        </div>
      </header>

      {bubble && !composer && (
        <button type="button" className="dw-bubble" style={{ top: bubble.top, left: bubble.left }}
          onMouseDown={(e) => e.preventDefault()} onClick={() => { startComment(); setBubble(null); }}>＋ Comment</button>)}
      <div className="dw-body">
        <div className="dw-canvas">
        <div className="dw-toolbar" role="toolbar" aria-label="Formatting">
          <TB off={readOnly} label="Undo" run={() => editor.chain().focus().undo().run()}>↶</TB>
          <TB off={readOnly} label="Redo" run={() => editor.chain().focus().redo().run()}>↷</TB>
          <span className="sep" />
          <select className="dw-style" aria-label="Text style" disabled={readOnly}
            value={editor.isActive('heading', { level: 1 }) ? '1' : editor.isActive('heading', { level: 2 }) ? '2' : 'p'}
            onChange={(e) => { const v = e.target.value; applyBlock(editor, v === 'p' ? 'p' : (Number(v) as 1 | 2)); }}>
            <option value="p">Paragraph</option><option value="1">Title</option><option value="2">Heading</option>
          </select>
          <span className="sep" />
          <TB off={readOnly} label="Bold" on={editor.isActive('bold')} run={() => editor.chain().focus().toggleBold().run()}><b>B</b></TB>
          <TB off={readOnly} label="Italic" on={editor.isActive('italic')} run={() => editor.chain().focus().toggleItalic().run()}><i style={{ fontFamily: 'Georgia,serif' }}>I</i></TB>
          <TB off={readOnly} label="Link" on={editor.isActive('link')} run={link}><u>Link</u></TB>
          <span className="sep" />
          <TB off={readOnly} label="Bulleted list" on={editor.isActive('bulletList')} run={() => editor.chain().focus().toggleBulletList().run()}>• List</TB>
          <TB off={readOnly} label="Numbered list" on={editor.isActive('orderedList')} run={() => editor.chain().focus().toggleOrderedList().run()}>1. List</TB>
          <TB off={readOnly} label="Quote" on={editor.isActive('blockquote')} run={() => editor.chain().focus().toggleBlockquote().run()}>“ ”</TB>
          <TB off={readOnly} label="Insert image" run={() => fileRef.current?.click()}>{busy ? '…' : 'Image'}</TB>
          <span className="sep" />
          <button type="button" className="dw-comment" onClick={startComment} disabled={readOnly} title="Select some text first, then press this">＋ Comment</button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
        </div>
        {msg && <div className="dw-hint err">{msg}</div>}
        <div className="dw-page"><EditorContent editor={editor} /></div>
        <GrammarMenu editor={editor} pick={gpick} onClose={() => setGpick(null)} />
        {!readOnly && <SelectionMenu editor={editor} onLink={link} extra={[{ label: 'Comment', run: startComment }]} />}</div>

        <div className="dw-sidecol"><div className="dw-side">
          <div className="dw-tabs" role="tablist">
            {([['comments', 'Comments', open_.length], ['suggestions', 'Changes', groups.length], ['history', 'History', 0]] as const).map(([k, l, c]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{c > 0 && <em>{c}</em>}</button>))}
          </div>

          {tab === 'comments' && (<div className="dw-panel">
            {composer && (<CommentBox quote={composer.quote} onCancel={() => setComposer(null)} onSubmit={(b) => addComment(b)} label="Comment" />)}
            {!composer && !roots.length && <div className="dw-empty"><b>No comments yet</b><span>Select some text, then press Add Comment.</span></div>}
            {open_.map((c) => (<Thread key={c.id} c={c} replies={comments.filter((r) => r.parent_id === c.id)} active={active === c.id} nameOf={nameOf} me={me} onJump={() => jump(c.id)} onReply={(b) => addComment(b, c.id)} onResolve={() => resolve(c)} onDelete={removeComment} canWrite={!readOnly} />))}
            {done.length > 0 && <details className="dw-done"><summary>Resolved ({done.length})</summary>
              {done.map((c) => (<Thread key={c.id} c={c} replies={comments.filter((r) => r.parent_id === c.id)} active={false} nameOf={nameOf} me={me} onJump={() => {}} onReply={() => {}} onResolve={() => {}} onDelete={removeComment} canWrite={false} />))}</details>}
          </div>)}

          {tab === 'suggestions' && (<div className="dw-panel">
            {!groups.length && <div className="dw-empty"><b>No changes to review</b><span>When someone edits or deletes text, the original shows crossed out with the new text beside it, and you accept or reject it here.</span></div>}
            {groups.length > 1 && !readOnly && <div className="dw-row"><button className="dw-btn solid" onClick={() => resolveAll(true)}>Accept All</button><button className="dw-btn" onClick={() => resolveAll(false)}>Reject All</button></div>}
            {groups.map((g) => (<div key={g.sid} className="dw-card">
              <div className="dw-meta"><b>{g.authorId === me.id ? 'You' : g.author}</b></div>
              {g.delText && <p><span className="sug-del">{clip(g.delText)}</span></p>}
              {g.addText && <p><span className="sug-add">{clip(g.addText)}</span></p>}
              {!readOnly && <div className="dw-row"><button className="dw-btn solid" onClick={() => resolveGroup(g, true)}>Accept</button><button className="dw-btn" onClick={() => resolveGroup(g, false)}>Reject</button></div>}
            </div>))}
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
        </div></div>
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

function TB({ on, run, children, label, off }: { on?: boolean; run: () => void; children: React.ReactNode; label: string; off?: boolean }) {
  return <button type="button" className={on ? 'on' : ''} onMouseDown={(e) => e.preventDefault()} onClick={run} title={label} aria-label={label} disabled={off}>{children}</button>;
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
