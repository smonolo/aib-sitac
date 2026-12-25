'use client'

import { AppIcon } from '@/components/icons/app-icon'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { t } from '@/lib/i18n'
import { MARKETING_URLS } from '@/lib/marketing'

type Props = {
  open: boolean
  onClose: () => void
}

function openMarketing(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function AboutDialog({ open, onClose }: Props) {
  const c = t()

  return (
    <AppDialog
      open={open}
      title={c.aboutTitle}
      closeLabel={c.aboutClose}
      onClose={onClose}
    >
      <p className="text-[13px] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {c.unofficial}
      </p>
      <p className="text-[13px] leading-snug font-semibold text-aib-fg dark:text-aib-fg-inverse">
        {c.testNotice}
      </p>

      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="secondary"
          className="w-full gap-2.5"
          onClick={() => openMarketing(MARKETING_URLS.brand)}
        >
          <AppIcon name="link" size={18} />
          {c.brandSite}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full gap-2.5"
          onClick={() => openMarketing(MARKETING_URLS.guide)}
        >
          <AppIcon name="book" size={18} />
          {c.guide}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full gap-2.5"
          onClick={() => openMarketing(MARKETING_URLS.privacy)}
        >
          <AppIcon name="document" size={18} />
          {c.privacy}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full gap-2.5"
          onClick={() => openMarketing(MARKETING_URLS.terms)}
        >
          <AppIcon name="notes" size={18} />
          {c.terms}
        </Button>
      </div>
    </AppDialog>
  )
}
