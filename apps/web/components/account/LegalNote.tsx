'use client'

import { useCopy, useLocale } from '@/components/LocaleProvider'
import { marketingUrls } from '@/lib/marketing'

export function LegalNote() {
  const c = useCopy()
  const urls = marketingUrls(useLocale().locale)
  return (
    <p>
      {c.registerLegal}{' '}
      <a
        href={urls.terms}
        target="_blank"
        rel="noopener noreferrer"
        className="aib-link"
      >
        {c.terms}
      </a>{' '}
      {c.registerLegalAnd}{' '}
      <a
        href={urls.privacy}
        target="_blank"
        rel="noopener noreferrer"
        className="aib-link"
      >
        {c.privacy}
      </a>
      .
    </p>
  )
}
