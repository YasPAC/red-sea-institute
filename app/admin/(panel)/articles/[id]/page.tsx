import { notFound } from 'next/navigation';
import ArticleForm from '@/components/admin/ArticleForm';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Edit Article' };
export default async function EditArticle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { id } = await params; const sp = await searchParams;
  const sb = await supabaseServer();
  const { data: a } = await sb.from('articles').select('*, article_authors(expert_id, position)').eq('id', id).maybeSingle();
  if (!a) notFound();
  const { data: experts } = await sb.from('experts').select('id,name').order('name');
  const authorIds = [...(a.article_authors ?? [])].sort((x: any, y: any) => x.position - y.position).map((x: any) => x.expert_id);
  return (<><h1>Edit Article</h1>{sp.error && <div className="note err">{sp.error}</div>}{sp.saved && <div className="note ok">{sp.saved}</div>}
    <ArticleForm a={a} experts={experts ?? []} authorIds={authorIds} /></>);
}
