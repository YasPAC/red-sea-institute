'use client';
import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/core';
import { applyBlock } from '@/lib/editorActions';

type Extra = { label: string; run: () => void };

/** Right-click on highlighted text to format it. */
export default function SelectionMenu({ editor, extra = [], onLink }: { editor: Editor; extra?: Extra[]; onLink: () => void }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const dom = editor.view.dom as HTMLElement;
    const open = (e: MouseEvent) => {
      if (!editor.isEditable || editor.state.selection.empty) return;
      e.preventDefault();
      setPos({ x: Math.min(e.clientX, window.innerWidth - 220), y: Math.min(e.clientY, window.innerHeight - 300) });
    };
    const close = () => setPos(null);
    dom.addEventListener('contextmenu', open);
    window.addEventListener('mousedown', close); window.addEventListener('scroll', close, true);
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', esc);
    return () => { dom.removeEventListener('contextmenu', open); window.removeEventListener('mousedown', close); window.removeEventListener('scroll', close, true); window.removeEventListener('keydown', esc); };
  }, [editor]);
  if (!pos) return null;
  const item = (label: string, run: () => void, on?: boolean) => (
    <button key={label} type="button" className={on ? 'on' : ''} onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={() => { run(); setPos(null); }}>{label}</button>);
  return (
    <div className="ctx-menu" style={{ left: pos.x, top: pos.y }} role="menu" onMouseDown={(e) => e.stopPropagation()}>
      {item('Heading', () => applyBlock(editor, 2), editor.isActive('heading', { level: 2 }))}
      {item('Paragraph Text', () => applyBlock(editor, 'p'), editor.isActive('paragraph'))}
      <hr />
      {item('Bold', () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'))}
      {item('Italic', () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'))}
      <hr />
      {item('Link…', onLink, editor.isActive('link'))}
      {item('Quote', () => editor.chain().focus().toggleBlockquote().run(), editor.isActive('blockquote'))}
      {item('Bulleted List', () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList'))}
      {extra.length > 0 && <hr />}
      {extra.map((x) => item(x.label, x.run))}
    </div>);
}
