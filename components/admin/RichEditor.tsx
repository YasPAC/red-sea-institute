'use client';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';

export default function RichEditor({ name, initial = '' }: { name: string; initial?: string }) {
  const [html, setHtml] = useState(initial);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] } }), Link.configure({ openOnClick: false }), Image],
    content: initial,
    immediatelyRender: false,
    editorProps: { attributes: { class: 'tiptap' } },
    onUpdate: ({ editor }) => setHtml(editor.getHTML()),
  });
  if (!editor) return <div className="tiptap" />;

  const B = ({ on, run, children, label }: { on?: boolean; run: () => void; children: React.ReactNode; label: string }) => (
    <button type="button" className={on ? 'on' : ''} onClick={run} title={label} aria-label={label}>{children}</button>);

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
      <div className="toolbar" role="toolbar" aria-label="Formatting">
        <B label="Heading" on={editor.isActive('heading', { level: 2 })} run={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>Heading</B>
        <B label="Subheading" on={editor.isActive('heading', { level: 3 })} run={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>Subheading</B>
        <B label="Bold" on={editor.isActive('bold')} run={() => editor.chain().focus().toggleBold().run()}><b>B</b></B>
        <B label="Italic" on={editor.isActive('italic')} run={() => editor.chain().focus().toggleItalic().run()}><i>I</i></B>
        <B label="Link" on={editor.isActive('link')} run={link}>Link</B>
        <B label="Bullet list" on={editor.isActive('bulletList')} run={() => editor.chain().focus().toggleBulletList().run()}>• List</B>
        <B label="Numbered list" on={editor.isActive('orderedList')} run={() => editor.chain().focus().toggleOrderedList().run()}>1. List</B>
        <B label="Quote" on={editor.isActive('blockquote')} run={() => editor.chain().focus().toggleBlockquote().run()}>“ Quote</B>
        <B label="Insert Image" run={() => file.current?.click()}>{busy ? 'Uploading…' : 'Image'}</B>
        <B label="Undo" run={() => editor.chain().focus().undo().run()}>↶</B>
        <B label="Redo" run={() => editor.chain().focus().redo().run()}>↷</B>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
      </div>
      <EditorContent editor={editor} />
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
