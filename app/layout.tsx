// /app/layout.tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Link from 'next/link';
import Image from 'next/image';
import Script from 'next/script';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Bagsboard | BAGS Fee Tracker',
  description: 'Track creator fees and claim status for Bags.fm tokens on Solana',
  icons: {
    icon: '/favicon.ico',
  },
};

// X (Twitter) Icon
function XIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        {/* Google Analytics */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-LMJ3EQEVZV"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-LMJ3EQEVZV');
          `}
        </Script>
      </head>
      <body className={`${inter.className} bg-bags-dark text-white min-h-screen`}>
        {/* Header */}
        <header className="sticky top-0 z-50 bg-bags-dark/95 backdrop-blur border-b border-bags-border">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-3">
                <Image 
                  src="/logo.png" 
                  alt="Bagsboard" 
                  width={44}
                  height={44}
                  className="rounded-lg"
                />
                <span className="text-2xl font-bold">
                  <span style={{ color: '#32CD32' }}>Bags</span>
                  <span className="text-white">board</span>
                </span>
              </Link>
              
              {/* By Mr.Holder + X Icon */}
              <a
                href="https://x.com/thelastholdr"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-bags-card hover:bg-bags-border transition-colors"
                title="Follow @thelastholdr on X"
              >
                <span className="text-gray-500 text-sm">By</span>
                <Image
                  src="https://pbs.twimg.com/profile_images/2006101593070899200/AqID8ZqK_400x400.jpg"
                  alt="Mr.Holder"
                  width={24}
                  height={24}
                  className="rounded-full"
                  unoptimized
                />
                <XIcon className="w-4 h-4 text-gray-400" />
              </a>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-6">
          {children}
        </main>

        {/* Coming Soon Section */}
        <section className="border-t border-bags-border bg-bags-card/50">
          <div className="container mx-auto px-4 py-8">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <span>🚀</span> Coming Soon
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-bags-dark/50 rounded-xl p-4 border border-bags-border">
                <div className="text-2xl mb-2">🔔</div>
                <div className="font-medium text-white">Fee Claim Alerts</div>
                <div className="text-xs text-gray-500 mt-1">Get notified when fees are claimed</div>
              </div>
              <div className="bg-bags-dark/50 rounded-xl p-4 border border-bags-border">
                <div className="text-2xl mb-2">💼</div>
                <div className="font-medium text-white">Bagsfolio</div>
                <div className="text-xs text-gray-500 mt-1">Track your BAGS portfolio</div>
              </div>
              <div className="bg-bags-dark/50 rounded-xl p-4 border border-bags-border">
                <div className="text-2xl mb-2">🔄</div>
                <div className="font-medium text-white">Swap</div>
                <div className="text-xs text-gray-500 mt-1">Trade BAGS tokens directly</div>
              </div>
              <div className="bg-bags-dark/50 rounded-xl p-4 border border-bags-border">
                <div className="text-2xl mb-2">📊</div>
                <div className="font-medium text-white">KOL Tracker</div>
                <div className="text-xs text-gray-500 mt-1">Track top creators & more</div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-bags-border bg-bags-dark">
          <div className="container mx-auto px-4 py-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <span>Built with</span>
                <span className="text-red-500">❤️</span>
                <span>by</span>
                <a 
                  href="https://x.com/thelastholdr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-bags-cyan hover:text-white transition-colors font-medium"
                >
                  <Image
                    src="https://pbs.twimg.com/profile_images/2006101593070899200/AqID8ZqK_400x400.jpg"
                    alt="Mr.Holder"
                    width={20}
                    height={20}
                    className="rounded-full"
                    unoptimized
                  />
                  <span>Mr.Holder</span>
                  <XIcon className="w-3.5 h-3.5" />
                </a>
                <span>using Claude on</span>
                <a 
                  href="https://bags.fm"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-bags-green hover:text-white transition-colors font-medium"
                >
                  Bags
                </a>
              </div>
              
              <div className="flex items-center gap-4">
                <a
                  href="https://bags.fm"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-gray-500 hover:text-white transition-colors"
                >
                  Bags.fm ↗
                </a>
                <a
                  href="https://x.com/thelastholdr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-gray-500 hover:text-white transition-colors"
                >
                  Twitter ↗
                </a>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
