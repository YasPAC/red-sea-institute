import Html from '@/components/Html';
import { contact_ } from '@/lib/design/pages/static';

export const metadata = { title: 'Contact' };
export default function Page() {
  return <Html html={contact_()} />;
}
