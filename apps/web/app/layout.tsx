import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'NovaAgent',
  description: 'Your onchain assistant, directly inside the browser.',
  openGraph: {
    title: 'NovaAgent',
    description: 'Ask. Review. Act onchain.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NovaAgent',
    description: 'Ask. Review. Act onchain.',
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
