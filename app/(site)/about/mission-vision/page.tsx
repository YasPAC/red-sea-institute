import Html from '@/components/Html';
import { mission_vision_ } from '@/lib/design/pages/static';

export const metadata = { title: 'Mission and Vision' };
export default function Page() {
  return <Html html={mission_vision_()} />;
}
