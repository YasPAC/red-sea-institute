'use client';
import { NoDoubleBlank } from '@/lib/noBlank';
import { applyBlock } from '@/lib/editorActions';
import SelectionMenu from './SelectionMenu';
import { GrammarCheck, type GramPick } from '@/lib/grammar/extension';
import { GrammarMenu, GrammarToggle } from './GrammarMenu';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import * as Y from 'yjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';
import { SupabaseProvider, unb64, type CollabStatus } from '@/lib/collab/provider';

export type CollabConfig = { articleId: string; state: string; user: { name: string; color: string } };

function B({ on, run, children, label }: { on?: boolean; run: () => void; children: React.ReactNode; label: string }) {
  // mousedown is cancelled so pressing a button never takes the highlight out of the text
  return <button type="button" className={on ? 'on' : ''} onMouseDown={(e) => e.preventDefault()} onClick={run} title={label} aria-label={label}>{children}</button>;
}

export default function RichEditor({ name, initial = '', readOnly = false, collab }: { name: string; initial?: string; readOnly?: boolean; collab?: CollabConfig }) {
  const [html, setHtml] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<CollabStatus>('connecting');
  const [peers, setPeers] = useState<string[]>([]);
  const file = useRef<HTMLInputElement>(null);

  // live co-editing: one shared document per article
  const shared = useMemo(() => {
    if (!collab || readOnly) return null;
    const doc = new Y.Doc();
    Y.applyUpdate(doc, unb64(collab.state));
    const provider = new SupabaseProvider(doc, collab.articleId);
    provider.awareness.setLocalStateField('user', collab.user);
    return { doc, provider };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!shared) return;
    const { provider } = shared;
    provider.onStatus = setStatus;
    const upd = () => setPeers([...new Set([...provider.awareness.getStates().entries()].filter(([id]) => id !== provider.doc.clientID).map(([, st]: any) => st.user?.name).filter(Boolean))] as string[]);
    provider.awareness.on('change', upd);
    provider.connect();
    const leave = () => { provider.destroy(); };
    window.addEventListener('beforeunload', leave);
    return () => { window.removeEventListener('beforeunload', leave); provider.awareness.off('change', upd); provider.destroy(); };
  }, [shared]);

  const [pick, setPick] = useState<GramPick | null>(null);
  const editor = useEditor({
    extensions: shared
      ? [StarterKit.configure({ history: false, heading: { levels: [2, 3] } }), Link.configure({ openOnClick: false }), Image,
         Collaboration.configure({ document: shared.doc }), CollaborationCursor.configure({ provider: shared.provider, user: collab!.user }), GrammarCheck.configure({ onPick: setPick }), NoDoubleBlank]
      : [StarterKit.configure({ heading: { levels: [2, 3] } }), Link.configure({ openOnClick: false }), Image, GrammarCheck.configure({ onPick: setPick }), NoDoubleBlank],
    ...(shared ? {} : { content: initial }),
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: { attributes: { class: 'tiptap' } },
    onCreate: ({ editor }) => setHtml(editor.getHTML()),
    onUpdate: ({ editor }) => setHtml(editor.getHTML()),
  });
  if (!editor) return <div className="tiptap" />;

  const link = () => {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link address (leave empty to remove)', prev ?? 'https://');
    if (url === null) return;
    if (url === '') editor.chain().focus().unsetLink().run();
    else editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const upload = async (f: File) => {
    setBusy(true);
    const sb = supabaseBrowser();
    const path = `articles/${Date.now()}-${f.name.replace(/[^a-z0-9.]+/gi, '-')}`;
    const { error } = await sb.storage.from('media').upload(path, f, { cacheControl: '31536000' });
    setBusy(false);
    if (error) return alert('Upload failed: ' + error.message);
    const { data } = sb.storage.from('media').getPublicUrl(path);
    editor.chain().focus().setImage({ src: data.publicUrl, alt: f.name }).run();
  };

  return (
    <div>
      {shared && (
        <div className="collab-bar">
          <span className={`dot ${status}`} />
          <b>{status === 'live' ? 'Live' : status === 'connecting' ? 'Connecting…' : 'Offline, changes are kept and will sync'}</b>
          <span>{peers.length ? `${peers.join(', ')} ${peers.length === 1 ? 'is' : 'are'} editing with you` : 'Only you are editing right now'}</span>
        </div>
      )}
      {!readOnly && <div className="toolbar" role="toolbar" aria-label="Formatting">
        <B label="Paragraph: normal text" on={editor.isActive('paragraph')} run={() => applyBlock(editor, 'p')}>Paragraph</B>
        <B label="Heading: highlight words, then press this to turn them into a section title" on={editor.isActive('heading', { level: 2 })} run={() => applyBlock(editor, 2)}>Heading</B>
        <B label="Bold" on={editor.isActive('bold')} run={() => editor.chain().focus().toggleBold().run()}><b>B</b></B>
        <B label="Italic" on={editor.isActive('italic')} run={() => editor.chain().focus().toggleItalic().run()}><i>I</i></B>
        <B label="Link" on={editor.isActive('link')} run={link}>Link</B>
        <B label="Bullet list" on={editor.isActive('bulletList')} run={() => editor.chain().focus().toggleBulletList().run()}>• List</B>
        <B label="Numbered list" on={editor.isActive('orderedList')} run={() => editor.chain().focus().toggleOrderedList().run()}>1. List</B>
        <B label="Quote" on={editor.isActive('blockquote')} run={() => editor.chain().focus().toggleBlockquote().run()}>“ Quote</B>
        <B label="Insert Image" run={() => file.current?.click()}>{busy ? 'Uploading…' : 'Image'}</B>
        <B label="Undo" run={() => editor.chain().focus().undo().run()}>↶</B>
        <B label="Redo" run={() => editor.chain().focus().redo().run()}>↷</B>
        <GrammarToggle editor={editor} />
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
      </div>}
      <EditorContent editor={editor} />
      {!readOnly && <SelectionMenu editor={editor} onLink={link} />}
      <GrammarMenu editor={editor} pick={pick} onClose={() => setPick(null)} />
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
