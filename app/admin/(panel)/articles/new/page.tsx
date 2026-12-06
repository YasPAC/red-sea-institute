import ArticleForm from '@/components/admin/ArticleForm';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'New article' };
export default async function NewArticle({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const sb = await supabaseServer();
  const { data: experts } = await sb.from('experts').select('id,name').order('name');
  return (<><h1>New article</h1>{sp.error && <div className="note err">{sp.error}</div>}<ArticleForm experts={experts ?? []} /></>);
}
