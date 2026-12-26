import { LanguageSelect } from '@/components/LanguageSelect'
import { useCopy, useLocale } from '@/components/LocaleProvider'
import { ThemeSelect } from '@/components/ThemeSelect'
import { marketingUrls } from '@/lib/marketing'

export function SiteLinks() {
  const c = useCopy()
  const urls = marketingUrls(useLocale().locale)
  const links = [
    { href: urls.guide, label: c.guide },
    { href: urls.privacy, label: c.privacy },
    { href: urls.terms, label: c.terms },
  ]

  return (
    <nav
      aria-label={c.aboutTitle}
      className="-mx-2.5 flex flex-wrap items-center"
    >
      {links.map(link => (
        <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${link.label} (${c.opensInNewTab})`}
          className="aib-quiet-btn"
        >
          {link.label}
        </a>
      ))}
    </nav>
  )
}

export function SitePreferences() {
  const c = useCopy()
  return (
    <div
      role="group"
      aria-label={c.preferences}
      className="-mx-1.5 flex shrink-0 items-center sm:-mx-2.5"
    >
      <LanguageSelect />
      <ThemeSelect />
    </div>
  )
}
