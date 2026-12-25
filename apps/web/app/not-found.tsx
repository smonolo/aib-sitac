import type { Metadata } from 'next'
import { MessagePage } from '@/components/MessagePage'
import { t } from '@/lib/i18n'

export const metadata: Metadata = { title: '404 · AIB SITAC' }

export default function NotFoundPage() {
  const c = t()
  return <MessagePage title={c.pageNotFoundTitle} body={c.pageNotFoundBody} />
}
