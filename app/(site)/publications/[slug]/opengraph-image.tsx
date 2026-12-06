import { ImageResponse } from 'next/og';
import { getArticle } from '@/lib/data';

export const alt = 'Red Sea Institute';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

/** Share card for articles without a main image: navy, orange accent, the title and the authors. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const a = await getArticle((await params).slug);
  const title = a?.title ?? 'Red Sea Institute';
  const by = (a?.authors ?? []).map((x: any) => x.name).join(', ');
  const type = (a?.type ?? '').toUpperCase();
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0B2D4B', color: '#fff', padding: 72, borderLeft: '16px solid #D45A1F' }}>
        <div style={{ display: 'flex', fontSize: 30, letterSpacing: 6, fontWeight: 700 }}>RED SEA INSTITUTE</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {type && <div style={{ display: 'flex', fontSize: 26, color: '#F0A67F', letterSpacing: 4, marginBottom: 22 }}>{type}</div>}
          <div style={{ display: 'flex', fontSize: title.length > 90 ? 52 : 64, lineHeight: 1.12, fontWeight: 600 }}>{title.length > 140 ? title.slice(0, 137) + '…' : title}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 30, color: '#C9D3DC' }}>{by ? `By ${by}` : 'theredseainstitute.org'}</div>
      </div>
    ),
    size,
  );
}
