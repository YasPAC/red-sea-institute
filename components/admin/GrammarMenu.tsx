'use client';
import { useEffect } from 'react';
import type { Editor } from '@tiptap/core';
import { ignoreText, toggleGrammar, type GramPick } from '@/lib/grammar/extension';

/** The small box that opens when a word with a wavy underline is clicked. */
export function GrammarMenu({ editor, pick, onClose }: { editor: Editor; pick: GramPick | null; onClose: () => void }) {
  useEffect(() => {
    if (!pick) return;
    const close = () => onClose();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('scroll', close, true); window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('keydown', esc); };
  }, [pick, onClose]);
  if (!pick) return null;
  const { from, to, info } = pick;
  const apply = (kind: number, replace: string) => {
    const tr = editor.state.tr;
    if (kind === 1) tr.delete(from, to); else if (kind === 2) tr.insertText(replace, to); else tr.insertText(replace, from, to);
    editor.view.dispatch(tr); editor.view.focus(); onClose();
  };
  const label = info.kind === 'Spelling' || info.kind === 'Typo' ? 'Spelling' : 'Grammar';
  return (
    <div className="gram-menu" style={{ left: Math.min(pick.x, window.innerWidth - 300), top: Math.min(pick.y + 6, window.innerHeight - 220) }} role="dialog" aria-label="Writing suggestion"
      onMouseDown={(e) => e.stopPropagation()}>
      <div className={`gram-kind ${label === 'Spelling' ? 'sp' : ''}`}>{label}</div>
      <p>{info.message}</p>
      {editor.isEditable && info.fixes.length > 0 && (
        <div className="gram-fixes">{info.fixes.map((f, i) => (
          <button key={i} type="button" onClick={() => apply(f.kind, f.replace)}>{f.kind === 1 ? 'Remove it' : f.kind === 2 ? `Add “${f.replace}”` : f.replace || 'Remove it'}</button>))}</div>)}
      <div className="gram-foot"><button type="button" onClick={() => { ignoreText(editor, info.text); onClose(); }}>Ignore “{info.text.length > 24 ? info.text.slice(0, 24) + '…' : info.text}”</button></div>
    </div>);
}

/** Toolbar switch for the checker, with the number of things it found. */
export function GrammarToggle({ editor, className }: { editor: Editor; className?: string }) {
  const g = editor.storage.grammar;
  const status = g.status === 'loading' ? 'Loading…' : g.status === 'error' ? 'Unavailable' : g.enabled ? (g.count ? `${g.count}` : '✓') : 'Off';
  return (
    <button type="button" className={`${className ?? ''} ${g.enabled ? 'on' : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={() => toggleGrammar(editor)}
      title="Underlines spelling and grammar mistakes while you write. Click an underlined word to fix it. Nothing leaves your computer.">
      Grammar <span className="gram-count">{status}</span></button>);
}
