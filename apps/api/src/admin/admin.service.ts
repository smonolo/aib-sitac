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
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import {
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
import { isUuid } from '../common/validation'
import { events, getDb, incidents, users } from '../db/index'

type AdminQuery = { q?: string; page?: number; pageSize?: number }

const isUnowned = isNull(incidents.ownerId)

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
  unowned: isUnowned,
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

export function searchFilter(
  text: string | undefined,
  id: AnyPgColumn,
  columns: AnyPgColumn[]
): SQL | undefined {
  if (!text) return undefined
  if (isUuid(text)) return eq(id, text)
  const pattern = likePattern(text)
  return or(...columns.map(column => ilike(column, pattern)))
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
          unowned: sql<number>`count(*) FILTER (WHERE ${isUnowned})::int`,
        })
        .from(incidents),
      measureStorage(),
    ])
    return {
      users: accountTotals[0]?.value ?? 0,
      incidents: roomTotals[0]?.all ?? 0,
      unownedIncidents: roomTotals[0]?.unowned ?? 0,
      storageBytes,
      storageLimitBytes: STORAGE_LIMIT_BYTES,
    }
  }

  async listIncidents(
    query: AdminQuery & { filter?: AdminIncidentFilter }
  ): Promise<Page<AdminIncident>> {
    const where = and(
      INCIDENT_FILTERS[query.filter ?? 'all'],
      searchFilter(query.q, incidents.id, [
        incidents.title,
        incidents.createdBy,
        users.email,
      ])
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
        lastActivityAt: lastActivityAt.toISOString(),
      })),
    }
  }

  async listUsers(query: AdminQuery): Promise<Page<AdminUser>> {
    const where = searchFilter(query.q, users.id, [users.email, users.fullName])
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
        isBanned: user.bannedAt !== null,
      })),
    }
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
