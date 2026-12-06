import Html from '@/components/Html';
import { forum_ } from '@/lib/design/pages/forum';

export const metadata = { title: 'Red Sea Forum', description: 'A platform for dialogue and exchange on the future of the Red Sea.' };
export default function Page() {
  return <Html html={forum_()} />;
}
