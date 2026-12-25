'use client'

import Link from 'next/link'
import { PageHeading, PageShell } from '@/components/layout/PageShell'
import { Button, buttonVariants } from '@/components/ui/button'
import { useCopy } from '@/components/LocaleProvider'
import { cn } from '@/lib/utils'

type Props = {
  title: string
  body: string
  onRetry?: () => void
}

export function MessagePage({ title, body, onRetry }: Props) {
  const c = useCopy()
  return (
    <PageShell>
      <div role="alert">
        <PageHeading title={title} lead={body} />
      </div>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        {onRetry ? (
          <Button className="w-full sm:w-auto" onClick={onRetry}>
            {c.retry}
          </Button>
        ) : null}
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: onRetry ? 'secondary' : 'default' }),
            'w-full sm:w-auto'
          )}
        >
          {c.unlockBackHome}
        </Link>
      </div>
    </PageShell>
  )
}
