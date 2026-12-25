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
  gt,
  gte,
  ilike,
  inArray,
  isNull,
  lt,
  lte,
  notExists,
  or,
  sql,
  type SQL,
} from 'drizzle-orm'
import {
  DEFAULT_CENTER,
  ROME_TZ,
  TEMPORARY_ROOM_DAYS,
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
import { likePattern, pageWindow } from '../common/pagination'
import { createSecret, matchesSecret } from '../common/secrets'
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

const isNotExpired = or(
  isNull(incidents.expiresAt),
  gt(incidents.expiresAt, sql`now()`)
)

const temporaryRoomExpiry = sql`now() + make_interval(days => ${TEMPORARY_ROOM_DAYS})`

export type RoomCredentials = {
  passphrase?: string
  ownerKey?: string | string[]
  viewerId?: string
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

  async create(
    input: {
      title: string
      centerLng?: number
      centerLat?: number
      zoom?: number
      passphrase?: string | null
      createdBy?: string | null
    },
    ownerId?: string
  ): Promise<CreatedIncident> {
    const hash =
      input.passphrase && input.passphrase.length > 0
        ? await hashPassphrase(input.passphrase)
        : null
    const createdBy = input.createdBy?.trim() || null
    const ownerKey = ownerId ? null : createSecret()

    const [row] = await getDb()
      .insert(incidents)
      .values({
        title: input.title.trim() || 'Intervento',
        createdBy,
        centerLng: input.centerLng ?? DEFAULT_CENTER.lng,
        centerLat: input.centerLat ?? DEFAULT_CENTER.lat,
        zoom: input.zoom ?? DEFAULT_CENTER.zoom,
        passphraseHash: hash,
        ownerKeyHash: ownerKey?.hash,
        ownerId,
        expiresAt: ownerId ? null : temporaryRoomExpiry,
      })
      .returning()

    if (!row) throw new Error('Failed to create incident')
    return {
      ...incidentFromRow(row, { viewerId: ownerId }),
      ownerKey: ownerKey?.secret ?? null,
    }
  }

  async list(query: ListIncidentsQuery = {}): Promise<ListIncidentsResult> {
    const filters = [isNotExpired]

    if (query.q) filters.push(ilike(incidents.title, likePattern(query.q)))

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

    return this.listWhere(and(...filters), query, { redactMapView: true })
  }

  async listOwned(
    ownerId: string,
    query: ListIncidentsQuery
  ): Promise<ListIncidentsResult> {
    const where = and(
      eq(incidents.ownerId, ownerId),
      query.q ? ilike(incidents.title, likePattern(query.q)) : undefined
    )
    return this.listWhere(where, query, { viewerId: ownerId })
  }

  private async listWhere(
    where: SQL | undefined,
    query: ListIncidentsQuery,
    dtoOptions: Parameters<typeof incidentFromRow>[1]
  ): Promise<ListIncidentsResult> {
    const db = getDb()
    const [totalRow] = await db
      .select({ value: count() })
      .from(incidents)
      .where(where)
    const { offset, ...window } = pageWindow(totalRow?.value ?? 0, query)
    const rows = await db
      .select()
      .from(incidents)
      .where(where)
      .orderBy(desc(incidents.createdAt))
      .limit(window.pageSize)
      .offset(offset)
    return {
      ...window,
      items: rows.map(row => incidentFromRow(row, dtoOptions)),
    }
  }

  async getRaw(id: string): Promise<IncidentRow> {
    try {
      const [row] = await getDb()
        .select()
        .from(incidents)
        .where(and(eq(incidents.id, id), isNotExpired))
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
    viewerId: string | undefined,
    ip?: string
  ): Promise<SitacIncident> {
    return incidentFromRow(await this.assertAccess(id, passphrase, ip), {
      viewerId,
    })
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

  private async assertCanManage(
    id: string,
    { passphrase, ownerKey, viewerId }: RoomCredentials,
    ip?: string
  ): Promise<IncidentRow> {
    const row = await this.getRaw(id)
    if (row.ownerId) {
      if (row.ownerId === viewerId) return row
      throw new ForbiddenException('Only the owner can change this room')
    }
    if (row.passphraseHash) return this.assertAccess(id, passphrase, ip)
    if (matchesSecret(ownerKey, row.ownerKeyHash)) return row
    throw new ForbiddenException('Only the creator can change an open room')
  }

  async update(
    id: string,
    credentials: RoomCredentials,
    input: {
      title?: string
      passphrase?: string | null
    },
    ip?: string
  ): Promise<SitacIncident> {
    const current = await this.assertCanManage(id, credentials, ip)
    const { viewerId } = credentials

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
      return incidentFromRow(current, { viewerId })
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

    return incidentFromRow(row, { viewerId })
  }

  async claim(
    id: string,
    ownerKey: string | string[] | undefined,
    userId: string
  ): Promise<SitacIncident> {
    const current = await this.getRaw(id)
    if (current.ownerId || !matchesSecret(ownerKey, current.ownerKeyHash)) {
      throw new ForbiddenException('Only the creator can keep this room')
    }
    const [row] = await getDb()
      .update(incidents)
      .set({ ownerId: userId, ownerKeyHash: null, expiresAt: null })
      .where(and(eq(incidents.id, id), isNull(incidents.ownerId), isNotExpired))
      .returning()
    if (!row) throw new NotFoundException('Incident not found')
    return incidentFromRow(row, { viewerId: userId })
  }

  async deleteOwned(id: string, userId: string): Promise<void> {
    const deleted = await this.deleteWhere(
      and(eq(incidents.id, id), eq(incidents.ownerId, userId))
    )
    if (deleted === 0) throw new NotFoundException('Incident not found')
  }

  async deleteRooms(ids: string[]): Promise<number> {
    return this.deleteWhere(inArray(incidents.id, ids))
  }

  async deleteExpiredRooms(): Promise<number> {
    const isEmptyAfterADay = and(
      isNull(incidents.ownerId),
      lt(incidents.createdAt, sql`now() - interval '24 hours'`),
      notExists(
        getDb()
          .select({ id: events.id })
          .from(events)
          .where(eq(events.incidentId, incidents.id))
      )
    )
    return this.deleteWhere(
      or(lte(incidents.expiresAt, sql`now()`), isEmptyAfterADay)
    )
  }

  private async deleteWhere(where: SQL | undefined): Promise<number> {
    if (!where) throw new Error('Refusing to delete every room')
    const deleted = await getDb()
      .delete(incidents)
      .where(where)
      .returning({ id: incidents.id })
    for (const { id } of deleted) {
      incidentAccessChangedBus.next({ incidentId: id })
    }
    return deleted.length
  }
}
