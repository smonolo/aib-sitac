import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { asc, count, eq } from 'drizzle-orm'
import type {
  DeleteFeaturePayload,
  EventOp,
  SitacEvent,
  UpsertFeaturePayload,
} from '@aib-sitac/core'
import { events, getDb, type EventRow } from '../db/index'
import { STORAGE_LIMIT_BYTES, storageGuard } from '../common/capacity'
import { MAX_EVENTS_PER_ROOM, MAX_EVENTS_READ } from '../common/validation'
import { incidentEventBus } from './bus'
import { IncidentsService } from '../incidents/incidents.service'

type AppendPayload = UpsertFeaturePayload | DeleteFeaturePayload

function toEvent(row: EventRow): SitacEvent {
  return {
    id: row.id,
    incidentId: row.incidentId,
    ts: row.ts.toISOString(),
    actorLabel: row.actorLabel,
    op: row.op,
    payload: row.payload,
  } as SitacEvent
}

function isMissingRoomError(err: unknown): boolean {
  const cause = err instanceof Error ? err.cause : undefined
  return (
    typeof cause === 'object' &&
    cause !== null &&
    'code' in cause &&
    cause.code === '23503'
  )
}

@Injectable()
export class EventsService {
  constructor(
    @Inject(IncidentsService) private readonly incidents: IncidentsService
  ) {}

  async list(
    incidentId: string,
    passphrase: string | undefined,
    known: number,
    ip?: string
  ): Promise<SitacEvent[]> {
    await this.incidents.assertAccess(incidentId, passphrase, ip)
    if (known > 0 && (await this.countStored(incidentId)) === known) return []
    const rows = await getDb()
      .select()
      .from(events)
      .where(eq(events.incidentId, incidentId))
      .orderBy(asc(events.ts), asc(events.createdAt))
      .limit(MAX_EVENTS_READ)
    return rows.map(toEvent)
  }

  async append(
    incidentId: string,
    passphrase: string | undefined,
    input: {
      op: Extract<EventOp, 'upsert_feature' | 'delete_feature'>
      payload: AppendPayload
      actorLabel?: string | null
    },
    ip?: string
  ): Promise<SitacEvent> {
    await this.incidents.assertAccess(incidentId, passphrase, ip)

    await storageGuard.assertBelow(STORAGE_LIMIT_BYTES)
    if ((await this.countStored(incidentId)) >= MAX_EVENTS_PER_ROOM) {
      throw new ConflictException('Room is full')
    }

    const [row] = await getDb()
      .insert(events)
      .values({
        incidentId,
        actorLabel: input.actorLabel?.trim() || null,
        op: input.op,
        payload: input.payload,
      })
      .returning()
      .catch((err: unknown) => {
        if (isMissingRoomError(err)) {
          throw new NotFoundException('Incident not found')
        }
        throw err
      })

    if (!row) throw new Error('Failed to append event')
    storageGuard.recordEvent(input.payload)
    const event = toEvent(row)
    incidentEventBus.next({ incidentId, event })
    return event
  }

  private async countStored(incidentId: string): Promise<number> {
    const [stored] = await getDb()
      .select({ value: count() })
      .from(events)
      .where(eq(events.incidentId, incidentId))
    return stored?.value ?? 0
  }
}
