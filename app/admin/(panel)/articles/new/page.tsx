import { redirect } from 'next/navigation';
import ArticleForm from '@/components/admin/ArticleForm';
import { getMe } from '@/lib/roles';

export const metadata = { title: 'New Article' };
export default async function NewArticle({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const { sb, isEditor, can } = await getMe();
  if (!can.articles) redirect('/admin');
  const { data: experts } = await sb.from('experts').select('id,name').order('name');
  return (<><h1>New Article</h1>
    <p className="muted" style={{ marginBottom: 14 }}>Save a draft at any time. Everything marked * is needed before it can be submitted or published.</p>
    <ArticleForm experts={experts ?? []} isEditor={isEditor} notice={sp.error ? { kind: 'err', text: sp.error } : undefined} /></>);
}
