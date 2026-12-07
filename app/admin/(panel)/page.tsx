import { getMe } from '@/lib/roles';
import YearReview from '@/components/admin/YearReview';
import AdminDashboard from '@/components/admin/AdminDashboard';
import ContributorDashboard from '@/components/admin/ContributorDashboard';

export const metadata = { title: 'Dashboard' };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const sp = await searchParams;
  const { sb, name, role } = await getMe();
  if (role === 'contributor') return <ContributorDashboard sb={sb} name={name} />;
  const year = Math.min(Math.max(Number(sp.year) || new Date().getFullYear(), 2000), new Date().getFullYear());
  return (<><AdminDashboard sb={sb} name={name} role={role} />{role === 'admin' && <YearReview sb={sb} year={year} />}</>);
}
