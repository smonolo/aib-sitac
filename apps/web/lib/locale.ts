export const LOCALES = ['it', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const LOCALE_LABELS: Record<Locale, string> = {
  it: 'Italiano',
  en: 'English',
}

export const LOCALE_COOKIE = 'aib-sitac-lang'
const LOCALE_COOKIE_SECONDS = 365 * 24 * 60 * 60

export function parseLocale(value: string | null | undefined): Locale | null {
  return LOCALES.find(locale => locale === value) ?? null
}

export function preferredLocale(acceptLanguage: string | null): Locale {
  for (const entry of (acceptLanguage ?? '').split(',')) {
    const locale = parseLocale(entry.trim().slice(0, 2).toLowerCase())
    if (locale) return locale
  }
  return 'it'
}

export function saveLocale(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_SECONDS}; SameSite=Lax`
  document.documentElement.lang = locale
}
