'use client'

import { MessagePage } from '@/components/MessagePage'
import { useCopy } from '@/components/LocaleProvider'

export default function NotFoundPage() {
  const c = useCopy()
  return <MessagePage title={c.pageNotFoundTitle} body={c.pageNotFoundBody} />
}
