import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { LocaleProvider } from '@/components/LocaleProvider'
import { SessionProvider } from '@/components/SessionProvider'
import { cn } from '@/lib/utils'
import { requestLocale } from '@/lib/request-locale'
import { themeBootScript } from '@/lib/theme'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' })
const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
})

export const metadata: Metadata = {
  description:
    'Mappa di situazione tattica per incendi boschivi. Strumento indipendente e non ufficiale — non affiliato a istituzioni pubbliche.',
  robots: { index: false, follow: false },
  icons: {
    icon: { url: '/aib-assets/favicon.svg', type: 'image/svg+xml' },
    apple: '/aib-assets/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'AIB SITAC',
    statusBarStyle: 'black-translucent',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F5F5' },
    { media: '(prefers-color-scheme: dark)', color: '#111111' },
  ],
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await requestLocale()
  return (
    <html
      lang={locale}
      className={cn('font-sans', geist.variable, geistMono.variable)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-aib-canvas text-aib-fg antialiased dark:bg-aib-canvas-inverse dark:text-aib-fg-inverse">
        <LocaleProvider initialLocale={locale}>
          <SessionProvider>{children}</SessionProvider>
        </LocaleProvider>
      </body>
    </html>
  )
}
