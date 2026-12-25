import { resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { z } from 'zod'
import { AccountsService } from './accounts/accounts.service'
import { CORS_ORIGINS } from './common/origins'
import { getPool } from './db/index'

loadEnv({ path: resolve(__dirname, '../../../.env') })

const USAGE = 'Usage: users link <email>'

async function run([command, email, ...extra]: string[]): Promise<void> {
  const parsed = z.email().safeParse(email)
  if (command !== 'link' || !parsed.success || extra.length > 0) {
    throw new Error(USAGE)
  }
  const { token, expiresAt } = await new AccountsService().createAccountLink(
    parsed.data
  )
  console.log(`Set the password for ${parsed.data} before ${expiresAt}:`)
  for (const origin of CORS_ORIGINS) {
    console.log(`${origin}/password#${token}`)
  }
}

run(process.argv.slice(2))
  .catch(error => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => {
    if (process.env.DATABASE_URL) void getPool().end()
  })
