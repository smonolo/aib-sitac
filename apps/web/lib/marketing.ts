const BRAND_URL = 'https://aib.smnl.dev'
const MARKETING_ORIGIN = `${BRAND_URL}/sitac`

export const MARKETING_URLS = {
  brand: BRAND_URL,
  guide: `${MARKETING_ORIGIN}/guide`,
  privacy: `${MARKETING_ORIGIN}/privacy`,
  terms: `${MARKETING_ORIGIN}/terms`,
} as const

export const SUPPORT_EMAIL = 'stefano@smnl.dev'
