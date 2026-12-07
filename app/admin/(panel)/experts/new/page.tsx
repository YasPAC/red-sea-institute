import { requireAccess } from '@/lib/roles';
import ExpertForm from '@/components/admin/ExpertForm';
export const metadata = { title: 'Add a Person' };
export default async function New({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAccess('experts');
  const sp = await searchParams;
  return (<><h1>Add a Person</h1>{sp.error && <div className="note err">{sp.error}</div>}<ExpertForm /></>);
}
