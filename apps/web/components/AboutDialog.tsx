'use client'

import { AppIcon, type AppIconName } from '@/components/icons/app-icon'
import { useCopy, useLocale } from '@/components/LocaleProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { buttonVariants } from '@/components/ui/button'
import { marketingUrls } from '@/lib/marketing'

type Props = {
  open: boolean
  onClose: () => void
}

export function AboutDialog({ open, onClose }: Props) {
  const c = useCopy()
  const urls = marketingUrls(useLocale().locale)
  const links: { href: string; label: string; icon: AppIconName }[] = [
    { href: urls.guide, label: c.guide, icon: 'book' },
    { href: urls.privacy, label: c.privacy, icon: 'document' },
    { href: urls.terms, label: c.terms, icon: 'notes' },
    { href: urls.brand, label: c.brandSite, icon: 'link' },
  ]

  return (
    <AppDialog
      open={open}
      title={c.aboutTitle}
      closeLabel={c.aboutClose}
      onClose={onClose}
    >
      <p className="text-[0.875rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {c.unofficial}
      </p>
      <p className="text-[0.875rem] leading-snug font-semibold text-aib-fg dark:text-aib-fg-inverse">
        {c.testNotice}
      </p>

      <ul className="grid gap-2 min-[360px]:grid-cols-2">
        {links.map(link => (
          <li key={link.href} className="flex">
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${link.label} (${c.opensInNewTab})`}
              className={buttonVariants({
                variant: 'secondary',
                className: 'flex-1',
              })}
            >
              <AppIcon name={link.icon} size={18} />
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </AppDialog>
  )
}
