import { ServiceUnavailableException } from '@nestjs/common'
import { getPool } from '../db/index'

export const STORAGE_LIMIT_BYTES = 500 * 1024 * 1024
export const ROOM_CREATION_LIMIT_BYTES = STORAGE_LIMIT_BYTES * 0.8
export const MAX_ROOMS_PER_DAY = 200
const EVENT_ROW_OVERHEAD_BYTES = 200
const ROOM_ROW_BYTES = 1_000
const MEASURE_INTERVAL_MS = 5 * 60_000

export async function measureStorage(): Promise<number> {
  const { rows } = await getPool().query<{ bytes: string }>(
    `SELECT (
       (SELECT coalesce(sum(pg_column_size(payload)), 0) + count(*) * $1::int
        FROM aib_sitac.events)
       + (SELECT count(*) * $2::int FROM aib_sitac.incidents)
     )::text AS bytes`,
    [EVENT_ROW_OVERHEAD_BYTES, ROOM_ROW_BYTES]
  )
  return Number(rows[0]?.bytes ?? 0)
}

export class StorageGuard {
  private bytes = 0
  private measuredAt: number | null = null
  private measuring: Promise<void> | null = null

  constructor(private readonly measure: () => Promise<number>) {}

  async assertBelow(limitBytes: number): Promise<void> {
    await this.refresh()
    if (this.bytes >= limitBytes) {
      throw new ServiceUnavailableException('Storage limit reached')
    }
  }

  recordEvent(payload: unknown): void {
    this.bytes +=
      Buffer.byteLength(JSON.stringify(payload), 'utf8') +
      EVENT_ROW_OVERHEAD_BYTES
  }

  private async refresh(): Promise<void> {
    if (
      this.measuredAt !== null &&
      Date.now() - this.measuredAt < MEASURE_INTERVAL_MS
    ) {
      return
    }
    this.measuring ??= this.measure()
      .then(bytes => {
        this.bytes = bytes
        this.measuredAt = Date.now()
      })
      .finally(() => {
        this.measuring = null
      })
    await this.measuring
  }
}

export const storageGuard = new StorageGuard(measureStorage)
