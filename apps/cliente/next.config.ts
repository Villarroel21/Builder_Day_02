import type { NextConfig } from 'next'
import { loadEnvConfig } from '@next/env'
import path from 'node:path'

// Monorepositorio: las variables locales viven en la raíz (.env.local, excluido de Git).
const raiz = path.resolve(process.cwd(), '../..')
loadEnvConfig(raiz, process.env.NODE_ENV !== 'production')

const config: NextConfig = {
  transpilePackages: ['@fiado/ui', '@fiado/supabase', '@fiado/types', '@fiado/utils'],
  turbopack: { root: raiz },
  outputFileTracingRoot: raiz,
  poweredByHeader: false,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }]
  },
}

export default config
