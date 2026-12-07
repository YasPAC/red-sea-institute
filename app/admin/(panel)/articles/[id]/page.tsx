import { redirect } from 'next/navigation';
import { notFound } from 'next/navigation';
import ArticleForm from '@/components/admin/ArticleForm';
import { getMe } from '@/lib/roles';

export const metadata = { title: 'Edit Article' };

export default async function EditArticle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { id } = await params; const sp = await searchParams;
  const { sb, isEditor, can } = await getMe();
  if (!can.articles) redirect('/admin');
  const { data: a } = await sb.from('articles').select('*, article_authors(expert_id, position), article_guest_authors(name,title,url,photo_url,position)').eq('id', id).maybeSingle();
  if (!a) notFound();
  const { data: experts } = await sb.from('experts').select('id,name').order('name');
  const authorIds = [...(a.article_authors ?? [])].sort((x: any, y: any) => x.position - y.position).map((x: any) => x.expert_id);
  // contributors can only change their article while it is a draft or has been sent back
  const readOnly = !isEditor && !['draft', 'changes_requested'].includes(a.status);
  return (<><h1>Edit Article</h1>    <ArticleForm a={a} experts={experts ?? []} authorIds={authorIds} guests={[...(a.article_guest_authors ?? [])].sort((x: any, y: any) => x.position - y.position).map((g: any) => ({ name: g.name, title: g.title ?? '', url: g.url ?? '', photo_url: g.photo_url ?? '' }))} isEditor={isEditor} readOnly={readOnly} notice={sp.error ? { kind: 'err', text: sp.error } : sp.saved ? { kind: 'ok', text: sp.saved } : undefined} /></>);
}
