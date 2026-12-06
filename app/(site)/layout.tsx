import '../design.css';
import '../header.css';
import Enhance from '@/components/Enhance';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (<>{children}<Enhance /></>);
}
