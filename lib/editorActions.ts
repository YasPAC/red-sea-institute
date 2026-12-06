import type { Editor } from '@tiptap/core';

/**
 * Turns just the highlighted words into a heading (or back into normal text).
 * A heading is a whole line, so the paragraph is split around the highlight first.
 * With nothing highlighted, or when the highlight is the whole line, the line itself changes.
 */
export function applyBlock(editor: Editor, kind: 'p' | 1 | 2 | 3) {
  const level = kind === 'p' ? null : kind;
  const { from, to, empty } = editor.state.selection;
  const $from = editor.state.doc.resolve(from), $to = editor.state.doc.resolve(to);
  const already = level ? editor.isActive('heading', { level }) : false;
  const set = (c: any) => (level && !already ? c.setHeading({ level }) : c.setParagraph());
  const whole = $from.parentOffset === 0 && $to.parentOffset === $from.parent.content.size;
  if (empty || !$from.sameParent($to) || !$from.parent.isTextblock || whole) { set(editor.chain().focus()).run(); return; }
  let f = from, t = to;
  const atEnd = $to.parentOffset === $to.parent.content.size, atStart = $from.parentOffset === 0;
  editor.chain().focus()
    .command(({ tr }) => { if (!atEnd) tr.split(t); if (!atStart) { tr.split(f); f += 2; t += 2; } return true; })
    .command(({ commands }) => commands.setTextSelection({ from: f, to: t }))
    .command(({ commands }) => (level && !already ? commands.setHeading({ level }) : commands.setParagraph()))
    .run();
}
