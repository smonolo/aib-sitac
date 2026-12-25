import { resolve } from 'node:path'
import { config as loadEnv } from 'dotenv'
import { ROME_TZ } from '@aib-sitac/core'
import { STORAGE_LIMIT_BYTES, measureStorage } from './common/capacity'
import { uuidParamSchema } from './common/validation'
import { getPool } from './db/index'

loadEnv({ path: resolve(__dirname, '../../../.env') })

const USAGE = 'Usage: rooms list | rooms delete <id> [<id> ...]'

type RoomSummary = {
  id: string
  title: string
  created_by: string | null
  created_at: Date
  protected: boolean
  events: string
  bytes: string
}

function printable(text: string): string {
  return text.replace(/\p{C}/gu, '').slice(0, 60)
}

async function listRooms(): Promise<void> {
  const { rows } = await getPool().query<RoomSummary>(
    `SELECT i.id, i.title, i.created_by, i.created_at,
            i.passphrase_hash IS NOT NULL AS protected,
            count(e.id)::text AS events,
            coalesce(sum(pg_column_size(e.payload)), 0)::text AS bytes
     FROM aib_sitac.incidents i
     LEFT JOIN aib_sitac.events e ON e.incident_id = i.id
     GROUP BY i.id
     ORDER BY i.created_at DESC`
  )
  console.table(
    rows.map(row => ({
      id: row.id,
      title: printable(row.title),
      creator: printable(row.created_by ?? ''),
      created: row.created_at.toLocaleString('it-IT', { timeZone: ROME_TZ }),
      protected: row.protected,
      changes: Number(row.events),
      kB: Math.round(Number(row.bytes) / 1024),
    }))
  )
  const used = (await measureStorage()) / 1024 / 1024
  const limit = STORAGE_LIMIT_BYTES / 1024 / 1024
  console.log(`${rows.length} rooms, ${used.toFixed(1)} of ${limit} MB used`)
}

async function deleteRooms(ids: string[]): Promise<void> {
  const { rows } = await getPool().query<{ id: string; title: string }>(
    `DELETE FROM aib_sitac.incidents WHERE id = ANY($1::uuid[])
     RETURNING id, title`,
    [ids]
  )
  for (const row of rows) {
    console.log(`Deleted ${row.id} ${printable(row.title)}`)
  }
  console.log(`${rows.length} of ${ids.length} rooms deleted`)
}

async function run([command, ...ids]: string[]): Promise<void> {
  if (command === 'list' && ids.length === 0) return listRooms()
  if (
    command === 'delete' &&
    ids.length > 0 &&
    ids.every(id => uuidParamSchema.safeParse(id).success)
  ) {
    return deleteRooms(ids)
  }
  throw new Error(USAGE)
}

run(process.argv.slice(2))
  .catch(error => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => {
    if (process.env.DATABASE_URL) void getPool().end()
  })
