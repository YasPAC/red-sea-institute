import '../design.css';
import '../header.css';
import Enhance from '@/components/Enhance';
import Track from '@/components/Track';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (<>{children}<Enhance /><Track /></>);
}
