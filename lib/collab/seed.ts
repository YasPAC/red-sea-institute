import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { generateJSON } from '@tiptap/html';
import { getSchema } from '@tiptap/core';
import { prosemirrorJSONToYDoc } from 'y-prosemirror';
import * as Y from 'yjs';

/** The extensions that define what an article can contain. The editor in the browser must use the same list. */
export const articleExtensions = () => [StarterKit.configure({ history: false, heading: { levels: [2, 3] } }), Link.configure({ openOnClick: false }), Image];

/** Turns an article's saved HTML into the starting state of the shared document (base64). Server only. */
export function htmlToDocState(html: string, ext: ReturnType<typeof articleExtensions> = articleExtensions()): string {
  const json = generateJSON(html && html.trim() ? html : '<p></p>', ext);
  const doc = prosemirrorJSONToYDoc(getSchema(ext), json, 'default');
  return Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64');
}
