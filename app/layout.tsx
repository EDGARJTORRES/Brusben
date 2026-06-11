import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { ClientProvider } from '@/components/client-provider'

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: 'Brusben - Aula Virtual',
  description: 'Plataforma de capacitación profesional Brusben',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/images/icono.jpg',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/images/icono.jpg',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/images/icono.jpg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/images/icono.jpg',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`} suppressHydrationWarning>
        <ClientProvider>
          {children}
        </ClientProvider>
      </body>
    </html>
  )
}
