'use client'

import { MessagePage } from '@/components/MessagePage'
import { t } from '@/lib/i18n'

export default function ErrorPage({ retry }: { retry: () => void }) {
  const c = t()
  return <MessagePage title={c.crashTitle} body={c.crashBody} onRetry={retry} />
}
