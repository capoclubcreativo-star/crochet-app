import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '🧶 Crochet Pattern Editor',
  description: 'Convertí tus patrones de crochet dibujados a mano en diagramas editables',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <meta name="theme-color" content="#fdfaf4" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body>{children}</body>
    </html>
  )
}
