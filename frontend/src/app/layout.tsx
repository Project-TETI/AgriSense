import type { Metadata, Viewport } from 'next';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { copy } from '@/lib/copy/id';
import { SIDEBAR_INIT_SCRIPT } from '@/lib/sidebar-state';
import 'leaflet/dist/leaflet.css';
import './globals.css';

export const metadata: Metadata = {
  title: `${copy.app.name} — ${copy.app.tagline}`,
  description: copy.hero.subtitle,
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1E6150',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-sidebar="open">
      <head>
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen overflow-x-hidden">
        <a
          href="#konten-utama"
          className="surface-accent sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-card focus:px-4 focus:py-3 focus:text-sm focus:font-bold"
        >
          {copy.app.skipToContent}
        </a>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
