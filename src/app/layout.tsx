import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from 'sonner';
import { NetworkProvider } from '@/context/network-context';
import { AppShell } from '@/components/layout/app-shell';
import { TooltipProvider } from '@/components/ui/tooltip';
import '@xyflow/react/dist/style.css';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AQUAGRID — Smart Water Distribution Network',
  description:
    'Enterprise smart water distribution monitoring, graph-based disruption simulation, and automated route optimization platform (SDG 6).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full bg-[#F5F7FA] text-[#18283A] antialiased">
        <TooltipProvider delayDuration={220}>
          <NetworkProvider>
            <AppShell>{children}</AppShell>
            <Toaster
              position="bottom-right"
              richColors
              closeButton
              toastOptions={{
                style: {
                  borderRadius: '12px',
                  border: '1px solid #E4EAF0',
                  fontFamily: 'var(--font-inter), sans-serif',
                },
              }}
            />
          </NetworkProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
