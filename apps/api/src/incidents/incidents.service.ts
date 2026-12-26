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
  inArray,
  isNull,
  sql,
  type SQL,
} from 'drizzle-orm'
import {
  DEFAULT_CENTER,
  ROME_TZ,
  type ListIncidentsQuery,
  type ListIncidentsResult,
  type SitacIncident,
} from '@aib-sitac/core'
import {
  events,
  getDb,
  incidents,
  type IncidentRow,
  type UserRow,
} from '../db/index'
import {
  MAX_ROOMS_PER_DAY,
  ROOM_CREATION_LIMIT_BYTES,
  storageGuard,
} from '../common/capacity'
import { likePattern, pageWindow } from '../common/pagination'
import { matchesSecret } from '../common/secrets'
import {
  hashPassphrase,
  isVerifiedPassphrase,
  passphraseAttemptLimiter,
  passphraseVerifyLimiter,
  rememberVerifiedPassphrase,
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

type RoomChanges = { title?: string; passphrase?: string | null }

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
    },
    owner: UserRow
  ): Promise<SitacIncident> {
    const [row] = await getDb()
      .insert(incidents)
      .values({
        title: input.title.trim() || 'Intervento',
        createdBy: owner.fullName,
        centerLng: input.centerLng ?? DEFAULT_CENTER.lng,
        centerLat: input.centerLat ?? DEFAULT_CENTER.lat,
        zoom: input.zoom ?? DEFAULT_CENTER.zoom,
        passphraseHash: input.passphrase
          ? await hashPassphrase(input.passphrase)
          : null,
        ownerId: owner.id,
      })
      .returning()

    if (!row) throw new Error('Failed to create incident')
    return incidentFromRow(row, { viewerId: owner.id })
  }

  async list(query: ListIncidentsQuery = {}): Promise<ListIncidentsResult> {
    const filters: SQL[] = []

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
      .orderBy(desc(incidents.createdAt), incidents.id)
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

    const attemptKey = `${ip}:${id}`
    if (passphraseAttemptLimiter.isExhausted(attemptKey)) {
      throw tooManyRequests()
    }
    if (isVerifiedPassphrase(passphrase, row.passphraseHash)) return row

    if (
      !passphraseAttemptLimiter.check(attemptKey) ||
      !passphraseVerifyLimiter.check(ip)
    ) {
      throw tooManyRequests()
    }
    if (!(await verifyPassphrase(passphrase, row.passphraseHash))) {
      throw new ForbiddenException('Invalid password')
    }
    rememberVerifiedPassphrase(passphrase, row.passphraseHash)
    return row
  }

  async update(
    id: string,
    userId: string,
    input: RoomChanges
  ): Promise<SitacIncident> {
    const current = await this.getRaw(id)
    if (current.ownerId !== userId) {
      throw new ForbiddenException('Only the owner can change this room')
    }
    const row = await this.applyChanges(current, input)
    return incidentFromRow(row, { viewerId: userId })
  }

  async updateAsAdmin(
    id: string,
    input: RoomChanges & { ownerId?: string | null }
  ): Promise<void> {
    await this.applyChanges(await this.getRaw(id), input)
  }

  private async applyChanges(
    current: IncidentRow,
    input: RoomChanges & { ownerId?: string | null }
  ): Promise<IncidentRow> {
    const patch: Partial<
      Pick<IncidentRow, 'title' | 'passphraseHash' | 'ownerId' | 'ownerKeyHash'>
    > = {}

    if (input.title !== undefined) {
      const trimmed = input.title.trim()
      if (!trimmed) {
        throw new BadRequestException('Title required')
      }
      patch.title = trimmed
    }

    if (input.passphrase !== undefined) {
      patch.passphraseHash = input.passphrase
        ? await hashPassphrase(input.passphrase)
        : null
    }

    if (input.ownerId !== undefined) {
      patch.ownerId = input.ownerId
      patch.ownerKeyHash = null
    }

    if (Object.keys(patch).length === 0) return current

    const [row] = await getDb()
      .update(incidents)
      .set(patch)
      .where(eq(incidents.id, current.id))
      .returning()

    if (!row) throw new NotFoundException('Incident not found')

    if (current.passphraseHash !== row.passphraseHash) {
      incidentAccessChangedBus.next({ incidentId: row.id })
    }
    return row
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
      .set({ ownerId: userId, ownerKeyHash: null })
      .where(and(eq(incidents.id, id), isNull(incidents.ownerId)))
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
