import Html from '@/components/Html';
import { research_ } from '@/lib/design/pages/static';

export const metadata = { title: 'Research' };
export default function Page() {
  return <Html html={research_()} />;
}
