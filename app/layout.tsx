import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { FONTS_URL } from '@/lib/design/fonts';
import { SITE } from '@/lib/util';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Red Sea Institute', template: '%s | Red Sea Institute' },
  description: 'The Red Sea Institute is an independent think tank examining the geopolitical, strategic, security and economic dynamics of the Red Sea.',
  openGraph: { siteName: 'Red Sea Institute', type: 'website' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS_URL} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
