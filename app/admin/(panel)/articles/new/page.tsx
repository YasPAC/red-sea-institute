import ArticleForm from '@/components/admin/ArticleForm';
import { getMe } from '@/lib/roles';

export const metadata = { title: 'New Article' };
export default async function NewArticle({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const { sb, isEditor } = await getMe();
  const { data: experts } = await sb.from('experts').select('id,name').order('name');
  return (<><h1>New Article</h1>{sp.error && <div className="note err">{sp.error}</div>}
    <p className="muted" style={{ marginBottom: 14 }}>Save once to create the article. After that you can add contributors and edit together live.</p>
    <ArticleForm experts={experts ?? []} isEditor={isEditor} /></>);
}
