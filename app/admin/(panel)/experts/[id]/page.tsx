import { requireAccess } from '@/lib/roles';
import { notFound } from 'next/navigation';
import ExpertForm from '@/components/admin/ExpertForm';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Edit Person' };
export default async function Edit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAccess('experts');
  const { id } = await params; const sp = await searchParams;
  const { data: e } = await (await supabaseServer()).from('experts').select('*').eq('id', id).maybeSingle();
  if (!e) notFound();
  return (<><h1>{e.name}</h1>{sp.error && <div className="note err">{sp.error}</div>}{sp.saved && <div className="note ok">{sp.saved}</div>}<ExpertForm e={e} /></>);
}
