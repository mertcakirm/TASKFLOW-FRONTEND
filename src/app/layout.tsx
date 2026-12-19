import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import './globals.css';

const font = Plus_Jakarta_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-app' });

export const metadata: Metadata = { title: 'TaskFlow', robots: { index: false } };

// İlk boyamadan önce çalışır: koyu temada beyaz parlama olmaz. Mantık lib/store.ts ve lib/i18n.ts ile aynıdır
const applyPreferences = `try{var d=document.documentElement,t=localStorage.getItem('taskflow-theme'),l=localStorage.getItem('taskflow-lang');
if(t==='light'||t==='dark')d.dataset.theme=t;d.lang=l==='tr'||l==='en'?l:navigator.language.startsWith('tr')?'tr':'en'}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" className={font.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: applyPreferences }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
