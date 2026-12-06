import Html from '@/components/Html';
import { core_values_ } from '@/lib/design/pages/static';

export const metadata = { title: 'Core Values' };
export default function Page() {
  return <Html html={core_values_()} />;
}
