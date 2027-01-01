import { sql } from 'drizzle-orm'
import {
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { DEFAULT_CENTER, type SitacEventPayload } from '@aib-sitac/core'

export const aibSitac = pgSchema('aib_sitac')

export const users = aibSitac.table('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  fullName: text('full_name'),
  googleId: text('google_id').unique(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  bannedAt: timestamp('banned_at', { withTimezone: true }),
})

export const sessions = aibSitac.table(
  'sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  table => [index('sessions_user_idx').on(table.userId)]
)

export const passwordLinks = aibSitac.table('password_links', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
})

export const incidents = aibSitac.table(
  'incidents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    title: text('title').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdBy: text('created_by'),
    centerLng: doublePrecision('center_lng')
      .notNull()
      .default(DEFAULT_CENTER.lng),
    centerLat: doublePrecision('center_lat')
      .notNull()
      .default(DEFAULT_CENTER.lat),
    zoom: doublePrecision('zoom').notNull().default(DEFAULT_CENTER.zoom),
    passphraseHash: text('passphrase_hash'),
    ownerKeyHash: text('owner_key_hash'),
    ownerId: uuid('owner_id').references(() => users.id, {
      onDelete: 'cascade',
    }),
    schemaVersion: integer('schema_version').notNull().default(1),
  },
  table => [
    index('incidents_owner_idx').on(table.ownerId),
    index('incidents_created_at_idx').on(table.createdAt),
  ]
)

export const events = aibSitac.table(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    incidentId: uuid('incident_id')
      .notNull()
      .references(() => incidents.id, { onDelete: 'cascade' }),
    ts: timestamp('ts', { withTimezone: true }).notNull().defaultNow(),
    actorLabel: text('actor_label'),
    op: text('op').notNull(),
    payload: jsonb('payload').$type<SitacEventPayload>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [
    index('events_incident_ts_idx').on(table.incidentId, table.ts),
    check(
      'events_op_check',
      sql`${table.op} in ('upsert_feature', 'delete_feature', 'named_snapshot', 'set_view')`
    ),
  ]
)

export type IncidentRow = typeof incidents.$inferSelect
export type EventRow = typeof events.$inferSelect
export type UserRow = typeof users.$inferSelect
