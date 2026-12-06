import { ImageResponse } from 'next/og';

export const alt = 'Red Sea Institute';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Default share card for every page that has no image of its own. */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: '#0B2D4B', color: '#fff', padding: 80, borderLeft: '16px solid #D45A1F' }}>
        <div style={{ display: 'flex', fontSize: 84, fontWeight: 700, letterSpacing: 8 }}>RED SEA INSTITUTE</div>
        <div style={{ display: 'flex', fontSize: 34, color: '#C9D3DC', marginTop: 28, maxWidth: 900, lineHeight: 1.3 }}>An independent think tank on the geopolitical, strategic, security and economic dynamics of the Red Sea.</div>
      </div>
    ),
    size,
  );
}
