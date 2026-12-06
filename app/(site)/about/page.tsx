import Html from '@/components/Html';
import { about_ } from '@/lib/design/pages/static';

export const metadata = { title: 'Who We Are' };
export default function Page() {
  return <Html html={about_()} />;
}
