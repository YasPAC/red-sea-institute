'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getMe } from '@/lib/roles';
import { htmlToDocState } from '@/lib/collab/seed';
import { docExtensions } from '@/lib/docs/extensions';
import { cleanHtml, slugify } from '@/lib/util';
import { ensureArticleDocument, htmlToArticle } from '@/lib/docs/fromArticle';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

export async function createDocument(fd: FormData) {
  const { sb, user } = await getMe();
  const title = s(fd, 'title');
  if (!title) redirect('/admin/documents?error=' + encodeURIComponent('Please title your Word Document.'));
  const { data, error } = await sb.from('documents').insert({ title, owner_id: user.id }).select('id').single();
  if (error || !data) redirect('/admin/documents?error=' + encodeURIComponent(error?.message ?? 'Could not create the Word Document.'));
  await sb.from('document_states').insert({ document_id: data.id, state: htmlToDocState('<p></p>', docExtensions()) });
  redirect(`/admin/documents/${data.id}`);
}

export async function deleteDocument(fd: FormData) {
  const { sb } = await getMe();
  await sb.from('documents').delete().eq('id', s(fd, 'id'));
  revalidatePath('/admin/documents');
  redirect('/admin/documents');
}

export async function shareDocument(fd: FormData) {
  const { sb } = await getMe();
  const document_id = s(fd, 'document_id'); const user_id = s(fd, 'user_id');
  const access = s(fd, 'access') === 'view' ? 'view' : 'edit';
  if (user_id) await sb.from('document_members').upsert({ document_id, user_id, access });
  revalidatePath(`/admin/documents/${document_id}`);
}
export async function unshareDocument(fd: FormData) {
  const { sb } = await getMe();
  const document_id = s(fd, 'document_id');
  await sb.from('document_members').delete().eq('document_id', document_id).eq('user_id', s(fd, 'user_id'));
  revalidatePath(`/admin/documents/${document_id}`);
}

/** Editors: open an article as a shared Word Document with the writer. */
export async function articleToDocument(fd: FormData) {
  const { sb, user, isEditor } = await getMe();
  const aid = s(fd, 'id');
  if (!isEditor || !aid) redirect('/admin/articles');
  const docId = await ensureArticleDocument(sb, user.id, aid);
  if (!docId) redirect(`/admin/articles/${aid}?saved=` + encodeURIComponent('Could not open this article as a Word Document.'));
  redirect(`/admin/documents/${docId}`);
}

/** Turns a finished document into a draft article. The document stays as it is. */
export async function documentToArticle(fd: FormData) {
  const { sb, user } = await getMe();
  const id = s(fd, 'id');
  const { data: doc } = await sb.from('documents').select('id,title,from_article_id').eq('id', id).maybeSingle();
  if (!doc) redirect('/admin/documents');
  if (doc.from_article_id) {
    // a Word Document made from an article puts its changes back into that same article
    const parts = htmlToArticle(cleanHtml(s(fd, 'html')));
    const patch: Record<string, unknown> = { body_html: parts.body, title: doc.title };
    if (parts.takeaways) patch.key_takeaways = parts.takeaways;
    const { error } = await sb.from('articles').update(patch).eq('id', doc.from_article_id);
    revalidatePath('/admin/articles');
    if (error) redirect(`/admin/documents/${id}?error=` + encodeURIComponent('Could not update the article. It may already be with the editor.'));
    redirect(`/admin/articles/${doc.from_article_id}?saved=` + encodeURIComponent('Article updated from the Word Document. Check the details and submit when ready.'));
  }
  const body = cleanHtml(s(fd, 'html'));
  const base = slugify(doc.title) || 'article';
  let articleId: string | null = null;
  for (let i = 0; i < 5 && !articleId; i++) {
    const { data, error } = await sb.from('articles').insert({
      title: /^Untitled (Word )?Document$/.test(doc.title) ? 'Untitled Article' : doc.title, slug: i ? `${base}-${Math.random().toString(36).slice(2, 6)}` : base,
      body_html: body, status: 'draft', created_by: user.id, type: 'Commentary',
    }).select('id').single();
    if (data) articleId = data.id; else if (!error?.message.includes('duplicate')) break;
  }
  if (!articleId) redirect(`/admin/documents/${id}?error=` + encodeURIComponent('Could not create the article.'));
  const { data: members } = await sb.from('document_members').select('user_id,access').eq('document_id', id);
  const collabs = (members ?? []).filter((m) => m.access === 'edit' && m.user_id !== user.id).map((m) => ({ article_id: articleId, user_id: m.user_id, added_by: user.id }));
  if (collabs.length) await sb.from('article_collaborators').insert(collabs);
  await sb.from('documents').update({ article_id: articleId }).eq('id', id);
  redirect(`/admin/articles/${articleId}?saved=` + encodeURIComponent('Created from your Word Document. Add the details and submit when ready.'));
}
