import { useCopy } from '@/components/LocaleProvider'

export const MAIN_ID = 'contenuto-principale'

export function SkipLink() {
  const c = useCopy()
  return (
    <a
      href={`#${MAIN_ID}`}
      className="sr-only z-50 rounded-aib-sm bg-aib-fg px-3 py-3 text-[0.875rem] font-semibold text-aib-fg-inverse focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-3 focus:py-3"
    >
      {c.skipToContent}
    </a>
  )
}
