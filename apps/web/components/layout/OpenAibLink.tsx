import { OpenAibLogo } from '@/components/layout/OpenAibLogo'
import { useCopy, useLocale } from '@/components/LocaleProvider'
import { marketingUrls } from '@/lib/marketing'
import { cn } from '@/lib/utils'

export function OpenAibLink({ className }: { className?: string }) {
  const c = useCopy()
  const { locale } = useLocale()
  return (
    <a
      href={marketingUrls(locale).brand}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`OpenAIB (${c.opensInNewTab})`}
      className={cn(
        'flex min-h-11 items-center self-start rounded-aib-sm',
        className
      )}
    >
      <OpenAibLogo />
    </a>
  )
}
