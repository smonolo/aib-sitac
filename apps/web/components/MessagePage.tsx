import Link from 'next/link'
import { PageHeading, PageShell } from '@/components/layout/PageShell'
import { Button, buttonVariants } from '@/components/ui/button'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
  title: string
  body: string
  onRetry?: () => void
}

export function MessagePage({ title, body, onRetry }: Props) {
  const c = t()
  return (
    <PageShell>
      <div role="alert">
        <PageHeading title={title} lead={body} />
      </div>
      <div className="mt-8 flex flex-col gap-2 sm:flex-row">
        {onRetry ? (
          <Button className="sm:px-6" onClick={onRetry}>
            {c.retry}
          </Button>
        ) : null}
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: onRetry ? 'secondary' : 'default' }),
            'sm:px-6'
          )}
        >
          {c.unlockBackHome}
        </Link>
      </div>
    </PageShell>
  )
}
