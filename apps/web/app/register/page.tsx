import { RegisterPage } from '@/components/account/RegisterPage'
import { safeNextPath } from '@/lib/next-path'

type Props = { searchParams: Promise<{ next?: string | string[] }> }

export default async function Page({ searchParams }: Props) {
  const { next } = await searchParams
  return <RegisterPage nextPath={safeNextPath(next)} />
}
