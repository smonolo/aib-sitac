import Link from 'next/link'
import { BrandTitle } from '@/components/BrandTitle'
import { CardPage } from '@/components/CardPage'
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
    <CardPage>
      <div className="flex flex-col items-center gap-6 text-center">
        <BrandTitle size="sidebar" />
        <div className="flex flex-col gap-2" role="alert">
          <h1 className="text-[28px] leading-tight font-bold tracking-[-0.4px]">
            {title}
          </h1>
          <p className="text-[15px] leading-normal text-aib-muted dark:text-aib-muted-dark">
            {body}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {onRetry ? <Button onClick={onRetry}>{c.retry}</Button> : null}
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: onRetry ? 'secondary' : 'default' })
          )}
        >
          {c.unlockBackHome}
        </Link>
      </div>
    </CardPage>
  )
}
