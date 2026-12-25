import { Inject, Injectable } from '@nestjs/common'
import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNotNull,
  isNull,
  or,
  sql,
  type SQL,
} from 'drizzle-orm'
import {
  TEMPORARY_ROOM_DAYS,
  type AdminIncident,
  type AdminIncidentFilter,
  type AdminOverview,
  type AdminUser,
  type Page,
} from '@aib-sitac/core'
import { AccountsService } from '../accounts/accounts.service'
import { isAdmin } from '../accounts/admin-emails'
import { STORAGE_LIMIT_BYTES, measureStorage } from '../common/capacity'
import { likePattern, pageWindow } from '../common/pagination'
import { events, getDb, incidents, users } from '../db/index'

type AdminQuery = { q?: string; page?: number; pageSize?: number }

const isTemporary = and(
  isNull(incidents.ownerId),
  isNotNull(incidents.expiresAt)
)
const isLegacy = and(isNull(incidents.ownerId), isNull(incidents.expiresAt))

const activity = sql`(
  SELECT count(*)::int AS changes,
         coalesce(sum(pg_column_size(${events.payload})), 0)::int AS bytes,
         max(${events.ts}) AS last_ts
  FROM ${events}
  WHERE ${events.incidentId} = ${incidents.id}
) AS activity`

const INCIDENT_FILTERS: Record<AdminIncidentFilter, SQL | undefined> = {
  all: undefined,
  account: isNotNull(incidents.ownerId),
  temporary: isTemporary,
  legacy: isLegacy,
  empty: sql`NOT EXISTS (
    SELECT 1 FROM ${events} WHERE ${events.incidentId} = ${incidents.id}
  )`,
  inactive: sql`${incidents.createdAt} < now() - interval '90 days'
    AND NOT EXISTS (
      SELECT 1 FROM ${events}
      WHERE ${events.incidentId} = ${incidents.id}
        AND ${events.ts} >= now() - interval '90 days'
    )`,
}

@Injectable()
export class AdminService {
  constructor(
    @Inject(AccountsService) private readonly accounts: AccountsService
  ) {}

  async overview(): Promise<AdminOverview> {
    const db = getDb()
    const [accountTotals, roomTotals, storageBytes] = await Promise.all([
      db.select({ value: count() }).from(users),
      db
        .select({
          all: count(),
          temporary: sql<number>`count(*) FILTER (WHERE ${isTemporary})::int`,
          legacy: sql<number>`count(*) FILTER (WHERE ${isLegacy})::int`,
        })
        .from(incidents),
      measureStorage(),
    ])
    return {
      users: accountTotals[0]?.value ?? 0,
      incidents: roomTotals[0]?.all ?? 0,
      temporaryIncidents: roomTotals[0]?.temporary ?? 0,
      legacyIncidents: roomTotals[0]?.legacy ?? 0,
      storageBytes,
      storageLimitBytes: STORAGE_LIMIT_BYTES,
    }
  }

  async listIncidents(
    query: AdminQuery & { filter?: AdminIncidentFilter }
  ): Promise<Page<AdminIncident>> {
    const pattern = query.q ? likePattern(query.q) : null
    const where = and(
      INCIDENT_FILTERS[query.filter ?? 'all'],
      pattern
        ? or(
            ilike(incidents.title, pattern),
            ilike(incidents.createdBy, pattern),
            ilike(users.email, pattern)
          )
        : undefined
    )
    const db = getDb()
    const [totalRow] = await db
      .select({ value: count() })
      .from(incidents)
      .leftJoin(users, eq(users.id, incidents.ownerId))
      .where(where)
    const { offset, ...window } = pageWindow(totalRow?.value ?? 0, query)
    const rows = await db
      .select({
        incident: incidents,
        ownerEmail: users.email,
        changes: sql<number>`activity.changes`,
        bytes: sql<number>`activity.bytes`,
        lastActivityAt:
          sql`coalesce(activity.last_ts, ${incidents.createdAt})`.mapWith(
            incidents.createdAt
          ),
      })
      .from(incidents)
      .leftJoin(users, eq(users.id, incidents.ownerId))
      .crossJoinLateral(activity)
      .where(where)
      .orderBy(desc(incidents.createdAt), incidents.id)
      .limit(window.pageSize)
      .offset(offset)
    return {
      ...window,
      items: rows.map(({ incident, lastActivityAt, ...row }) => ({
        ...row,
        id: incident.id,
        title: incident.title,
        createdAt: incident.createdAt.toISOString(),
        createdBy: incident.createdBy,
        hasPassphrase: incident.passphraseHash !== null,
        expiresAt: incident.expiresAt?.toISOString() ?? null,
        lastActivityAt: lastActivityAt.toISOString(),
      })),
    }
  }

  async listUsers(query: AdminQuery): Promise<Page<AdminUser>> {
    const pattern = query.q ? likePattern(query.q) : null
    const where = pattern
      ? or(ilike(users.email, pattern), ilike(users.fullName, pattern))
      : undefined
    const db = getDb()
    const [totalRow] = await db
      .select({ value: count() })
      .from(users)
      .where(where)
    const { offset, ...window } = pageWindow(totalRow?.value ?? 0, query)
    const rows = await db
      .select({ user: users, incidents: count(incidents.id) })
      .from(users)
      .leftJoin(incidents, eq(incidents.ownerId, users.id))
      .where(where)
      .groupBy(users.id)
      .orderBy(desc(users.createdAt), users.id)
      .limit(window.pageSize)
      .offset(offset)
    return {
      ...window,
      items: rows.map(({ user, incidents: owned }) => ({
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        createdAt: user.createdAt.toISOString(),
        lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
        incidents: owned,
        isAdmin: isAdmin(user),
      })),
    }
  }

  async expireLegacyIncidents(ids: string[]): Promise<number> {
    const updated = await getDb()
      .update(incidents)
      .set({
        expiresAt: sql`now() + make_interval(days => ${TEMPORARY_ROOM_DAYS})`,
      })
      .where(and(isLegacy, inArray(incidents.id, ids)))
      .returning({ id: incidents.id })
    return updated.length
  }

  async deleteUsers(ids: string[]): Promise<number> {
    const selected = await getDb()
      .select()
      .from(users)
      .where(inArray(users.id, ids))
    return this.accounts.deleteUsers(
      selected.filter(user => !isAdmin(user)).map(user => user.id)
    )
  }
}
