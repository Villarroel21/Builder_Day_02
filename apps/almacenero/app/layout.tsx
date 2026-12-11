import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google'
import { RegistrarSW } from '@fiado/ui'
import '@fiado/ui/styles.css'

const sans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap', weight: ['700', '800'] })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_ALMACENERO_URL || 'http://localhost:3001'),
  title: 'Fiado Digital · Almacenero',
  description: 'Panel del almacenero: clientes, fiados, abonos y logros en tiempo real.',
  applicationName: 'Fiado Digital',
  appleWebApp: { capable: true, title: 'Fiado Digital', statusBarStyle: 'default' },
  openGraph: { title: 'Fiado Digital · Almacenero', description: 'Panel del almacenero: clientes, fiados, abonos y logros en tiempo real.', type: 'website', locale: 'es_CL', siteName: 'Fiado Digital' },
  twitter: { card: 'summary_large_image', title: 'Fiado Digital · Almacenero', description: 'Panel del almacenero: clientes, fiados, abonos y logros en tiempo real.' },
}

export const viewport: Viewport = { themeColor: '#176B49', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL" className={`${sans.variable} ${display.variable}`}>
      <body>
        {children}
        <RegistrarSW />
      </body>
    </html>
  )
}
