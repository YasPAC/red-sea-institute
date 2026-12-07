import { htmlToDocState } from '@/lib/collab/seed';
import { docExtensions } from '@/lib/docs/extensions';

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The article as Word Document text: the Key Takeaways first, then the body. */
export const articleToHtml = (takeaways: string[], body: string | null) =>
  (takeaways.length ? `<h2>Key Takeaways</h2><ul>${takeaways.map((t) => `<li><p>${esc(t)}</p></li>`).join('')}</ul>` : '') + (body && body.trim() ? body : '<p></p>');

/** Splits Word Document text back into key takeaways and body. */
export function htmlToArticle(html: string): { takeaways: string[] | null; body: string } {
  const m = html.match(/^\s*<h[1-3][^>]*>\s*Key Takeaways\s*<\/h[1-3]>\s*<ul>([\s\S]*?)<\/ul>/i);
  if (!m) return { takeaways: null, body: html };
  const items = [...m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((x) => x[1].replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim()).filter(Boolean);
  return { takeaways: items, body: html.slice(m[0].length) };
}

/**
 * Opens an article as a shared Word Document: title as the name, key takeaways and body as text.
 * The editor owns it; the writer and any co-writers are added with edit access. Reused when it already exists.
 */
export async function ensureArticleDocument(sb: any, userId: string, articleId: string, note?: string): Promise<string | null> {
  const { data: a } = await sb.from('articles').select('id,title,body_html,key_takeaways,created_by').eq('id', articleId).maybeSingle();
  if (!a) return null;
  const { data: collabs } = await sb.from('article_collaborators').select('user_id').eq('article_id', articleId);
  const people = [...new Set([a.created_by, ...(collabs ?? []).map((c: any) => c.user_id)].filter((x: string | null) => x && x !== userId))] as string[];

  let { data: doc } = await sb.from('documents').select('id,owner_id').eq('from_article_id', articleId).eq('owner_id', userId).maybeSingle();
  if (!doc) {
    const ins = await sb.from('documents').insert({ title: a.title || 'Untitled Article', owner_id: userId, from_article_id: articleId }).select('id,owner_id').single();
    if (ins.error || !ins.data) return null;
    doc = ins.data;
    await sb.from('document_states').insert({ document_id: doc.id, state: htmlToDocState(articleToHtml(a.key_takeaways ?? [], a.body_html), docExtensions()) });
  }
  if (people.length) await sb.from('document_members').upsert(people.map((user_id) => ({ document_id: doc.id, user_id, access: 'edit' })));
  if (note) await sb.from('document_comments').insert({ document_id: doc.id, author_id: userId, body: note });
  return doc.id;
}
