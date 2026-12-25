'use client'

import { MessagePage } from '@/components/MessagePage'
import { useCopy } from '@/components/LocaleProvider'

export default function ErrorPage({ retry }: { retry: () => void }) {
  const c = useCopy()
  return <MessagePage title={c.crashTitle} body={c.crashBody} onRetry={retry} />
}
