import { LoginPage } from '@/components/account/LoginPage'
import { safeNextPath } from '@/lib/next-path'

type Props = { searchParams: Promise<{ next?: string | string[] }> }

export default async function Page({ searchParams }: Props) {
  const { next } = await searchParams
  return <LoginPage nextPath={safeNextPath(next)} />
}
