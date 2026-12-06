import { Mark, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';

const attr = (name: string, data: string) => ({
  default: null as string | null,
  parseHTML: (el: HTMLElement) => el.getAttribute(data),
  renderHTML: (a: Record<string, any>) => (a[name] ? { [data]: a[name] } : {}),
});

/** A highlighted passage with a comment attached. The comment itself lives in the database. */
export const CommentMark = Mark.create({
  name: 'comment',
  inclusive: false,
  addAttributes() { return { commentId: attr('commentId', 'data-comment-id') }; },
  parseHTML() { return [{ tag: 'span[data-comment-id]' }]; },
  renderHTML({ HTMLAttributes }) { return ['span', mergeAttributes({ class: 'doc-comment' }, HTMLAttributes), 0]; },
});

/** Text that someone suggested adding. */
export const SuggestAdd = Mark.create({
  name: 'suggestAdd',
  inclusive: true,
  addAttributes() { return { sid: attr('sid', 'data-sadd'), author: attr('author', 'data-author'), authorId: attr('authorId', 'data-author-id') }; },
  parseHTML() { return [{ tag: 'span[data-sadd]' }]; },
  renderHTML({ HTMLAttributes }) { return ['span', mergeAttributes({ class: 'sug-add' }, HTMLAttributes), 0]; },
});

/** Text that someone suggested removing. */
export const SuggestDel = Mark.create({
  name: 'suggestDel',
  inclusive: false,
  addAttributes() { return { sid: attr('sid', 'data-sdel'), author: attr('author', 'data-author'), authorId: attr('authorId', 'data-author-id') }; },
  parseHTML() { return [{ tag: 'span[data-sdel]' }]; },
  renderHTML({ HTMLAttributes }) { return ['span', mergeAttributes({ class: 'sug-del' }, HTMLAttributes), 0]; },
});

export const docExtensions = () => [
  StarterKit.configure({ history: false, heading: { levels: [1, 2, 3] } }),
  Link.configure({ openOnClick: false }), Image, CommentMark, SuggestAdd, SuggestDel,
];
