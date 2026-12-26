import type { NextConfig } from 'next'
import { loadEnvConfig } from '@next/env'
import { resolve } from 'node:path'
import { marketingUrls } from './lib/marketing'

loadEnvConfig(resolve(__dirname, '../..'))
if (!process.env.PORT && process.env.WEB_PORT) {
  process.env.PORT = process.env.WEB_PORT
}

const API_ORIGIN = new URL(
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'
).origin
const isDevelopment = process.env.NODE_ENV === 'development'

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.openstreetmap.fr",
  `connect-src 'self' ${API_ORIGIN} https://*.openstreetmap.fr${isDevelopment ? ' ws:' : ''}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(self)',
  },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }]
  },
  transpilePackages: ['@aib-sitac/core'],
  async rewrites() {
    return isDevelopment
      ? [{ source: '/api/:path*', destination: `${API_ORIGIN}/api/:path*` }]
      : []
  },
  async redirects() {
    return [
      {
        source: '/privacy',
        destination: marketingUrls('it').privacy,
        permanent: true,
      },
      {
        source: '/terms',
        destination: marketingUrls('it').terms,
        permanent: true,
      },
    ]
  },
}

export default nextConfig
