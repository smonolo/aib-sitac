import type { Locale } from './locale'

const BRAND_URL = 'https://aib.smnl.dev'

export function marketingUrls(locale: Locale) {
  const brand = locale === 'en' ? `${BRAND_URL}/en` : BRAND_URL
  return {
    brand,
    guide: `${brand}/sitac/guide`,
    privacy: `${brand}/sitac/privacy`,
    terms: `${brand}/sitac/terms`,
  }
}

export const SUPPORT_EMAIL = 'stefano@smnl.dev'
