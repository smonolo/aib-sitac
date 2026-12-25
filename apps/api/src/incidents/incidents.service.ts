import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common'
import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  lt,
  notExists,
  sql,
  type SQL,
} from 'drizzle-orm'
import {
  DEFAULT_CENTER,
  ROME_TZ,
  type CreatedIncident,
  type ListIncidentsQuery,
  type ListIncidentsResult,
  type SitacIncident,
} from '@aib-sitac/core'
import { events, getDb, incidents, type IncidentRow } from '../db/index'
import {
  MAX_ROOMS_PER_DAY,
  ROOM_CREATION_LIMIT_BYTES,
  storageGuard,
} from '../common/capacity'
import { createOwnerKey, matchesOwnerKey } from '../common/owner-key'
import {
  hashPassphrase,
  passphraseFailLimiter,
  passphraseVerifyLimiter,
  tooManyRequests,
  verifyPassphrase,
} from '../common/security'
import { incidentAccessChangedBus } from '../events/bus'
import { incidentFromRow } from './incident-dto'

function isLikelyDbInputError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const code = 'code' in err ? String((err as { code?: unknown }).code) : ''
  return code === '22P02' || code === '22P05'
}

@Injectable()
export class IncidentsService {
  async assertCanCreate(): Promise<void> {
    await storageGuard.assertBelow(ROOM_CREATION_LIMIT_BYTES)
    const [row] = await getDb()
      .select({ value: count() })
      .from(incidents)
      .where(gte(incidents.createdAt, sql`now() - interval '24 hours'`))
    if (Number(row?.value ?? 0) >= MAX_ROOMS_PER_DAY) {
      throw new ServiceUnavailableException('Daily room limit reached')
    }
  }

  async create(input: {
    title: string
    centerLng?: number
    centerLat?: number
    zoom?: number
    passphrase?: string | null
    createdBy?: string | null
  }): Promise<CreatedIncident> {
    const hash =
      input.passphrase && input.passphrase.length > 0
        ? await hashPassphrase(input.passphrase)
        : null
    const createdBy = input.createdBy?.trim() || null
    const { ownerKey, ownerKeyHash } = createOwnerKey()

    const [row] = await getDb()
      .insert(incidents)
      .values({
        title: input.title.trim() || 'Intervento',
        createdBy,
        centerLng: input.centerLng ?? DEFAULT_CENTER.lng,
        centerLat: input.centerLat ?? DEFAULT_CENTER.lat,
        zoom: input.zoom ?? DEFAULT_CENTER.zoom,
        passphraseHash: hash,
        ownerKeyHash,
      })
      .returning()

    if (!row) throw new Error('Failed to create incident')
    return { ...incidentFromRow(row), ownerKey }
  }

  async list(query: ListIncidentsQuery = {}): Promise<ListIncidentsResult> {
    const page = Math.max(1, Math.floor(query.page ?? 1))
    const pageSize = Math.min(Math.max(Math.floor(query.pageSize ?? 10), 1), 50)
    const filters: SQL[] = []

    const q = query.q?.trim()
    if (q) {
      filters.push(ilike(incidents.title, `%${q.replace(/[%_]/g, '')}%`))
    }

    if (query.from) {
      filters.push(
        sql`(${incidents.createdAt} AT TIME ZONE ${ROME_TZ})::date >= ${query.from}::date`
      )
    }

    if (query.to) {
      filters.push(
        sql`(${incidents.createdAt} AT TIME ZONE ${ROME_TZ})::date <= ${query.to}::date`
      )
    }

    const where = filters.length > 0 ? and(...filters) : undefined
    const db = getDb()

    const [totalRow] = await db
      .select({ value: count() })
      .from(incidents)
      .where(where)
    const total = Number(totalRow?.value ?? 0)
    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const safePage = Math.min(page, totalPages)

    const rows = await db
      .select()
      .from(incidents)
      .where(where)
      .orderBy(desc(incidents.createdAt))
      .limit(pageSize)
      .offset((safePage - 1) * pageSize)

    return {
      items: rows.map(row => incidentFromRow(row, { redactMapView: true })),
      page: safePage,
      pageSize,
      total,
      totalPages,
    }
  }

  async getRaw(id: string): Promise<IncidentRow> {
    try {
      const [row] = await getDb()
        .select()
        .from(incidents)
        .where(eq(incidents.id, id))
        .limit(1)
      if (!row) throw new NotFoundException('Incident not found')
      return row
    } catch (err) {
      if (err instanceof HttpException) throw err
      if (isLikelyDbInputError(err)) {
        throw new NotFoundException('Incident not found')
      }
      throw err
    }
  }

  async gate(id: string): Promise<{ hasPassphrase: boolean }> {
    const row = await this.getRaw(id)
    return { hasPassphrase: Boolean(row.passphraseHash) }
  }

  async getAuthorized(
    id: string,
    passphrase: string | undefined,
    ip?: string
  ): Promise<SitacIncident> {
    return incidentFromRow(await this.assertAccess(id, passphrase, ip))
  }

  async assertAccess(
    id: string,
    passphrase: string | undefined,
    ip = 'unknown'
  ): Promise<IncidentRow> {
    const row = await this.getRaw(id)
    if (!row.passphraseHash) return row
    if (!passphrase) {
      throw new UnauthorizedException('Password required')
    }

    if (!passphraseVerifyLimiter.check(`verify:${ip}`)) {
      throw tooManyRequests()
    }

    let ok = false
    try {
      ok = await verifyPassphrase(passphrase, row.passphraseHash)
    } catch (err) {
      if (err instanceof HttpException) throw err
      throw err
    }

    if (!ok) {
      if (!passphraseFailLimiter.check(`fail:${ip}:${id}`)) {
        throw tooManyRequests()
      }
      throw new ForbiddenException('Invalid password')
    }
    return row
  }

  async update(
    id: string,
    passphrase: string | undefined,
    ownerKey: string | string[] | undefined,
    input: {
      title?: string
      passphrase?: string | null
    },
    ip?: string
  ): Promise<SitacIncident> {
    const current = await this.assertAccess(id, passphrase, ip)
    if (
      !current.passphraseHash &&
      !matchesOwnerKey(ownerKey, current.ownerKeyHash)
    ) {
      throw new ForbiddenException('Only the creator can change an open room')
    }

    const patch: Partial<Pick<IncidentRow, 'title' | 'passphraseHash'>> = {}

    if (input.title !== undefined) {
      const trimmed = input.title.trim()
      if (!trimmed) {
        throw new BadRequestException('Title required')
      }
      patch.title = trimmed
    }

    if (input.passphrase !== undefined) {
      if (input.passphrase === null || input.passphrase === '') {
        patch.passphraseHash = null
      } else {
        patch.passphraseHash = await hashPassphrase(input.passphrase)
      }
    }

    if (Object.keys(patch).length === 0) {
      return incidentFromRow(current)
    }

    const [row] = await getDb()
      .update(incidents)
      .set(patch)
      .where(eq(incidents.id, id))
      .returning()

    if (!row) throw new NotFoundException('Incident not found')

    if (current.passphraseHash !== row.passphraseHash) {
      incidentAccessChangedBus.next({ incidentId: id })
    }

    return incidentFromRow(row)
  }

  async deleteEmptyRooms(): Promise<number> {
    const deleted = await getDb()
      .delete(incidents)
      .where(
        and(
          lt(incidents.createdAt, sql`now() - interval '24 hours'`),
          notExists(
            getDb()
              .select({ id: events.id })
              .from(events)
              .where(eq(events.incidentId, incidents.id))
          )
        )
      )
      .returning({ id: incidents.id })
    for (const { id } of deleted) {
      incidentAccessChangedBus.next({ incidentId: id })
    }
    return deleted.length
  }
}
