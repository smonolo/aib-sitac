import { cookies, headers } from 'next/headers'
import {
  LOCALE_COOKIE,
  parseLocale,
  preferredLocale,
  type Locale,
} from './locale'

export async function requestLocale(): Promise<Locale> {
  const saved = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value)
  return saved ?? preferredLocale((await headers()).get('accept-language'))
}
