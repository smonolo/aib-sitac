import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common'
import {
  and,
  count,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  lte,
  ne,
  sql,
} from 'drizzle-orm'
import type { Request } from 'express'
import type { Account, PasswordLink } from '@aib-sitac/core'
import {
  getDb,
  incidents,
  passwordLinks,
  sessions,
  users,
  type UserRow,
} from '../db/index'
import { ROOM_CREATION_LIMIT_BYTES, storageGuard } from '../common/capacity'
import { createSecret, secretDigest } from '../common/secrets'
import { hashAccountPassword, verifyPassphrase } from '../common/security'
import { incidentAccessChangedBus } from '../events/bus'
import type { GoogleIdentity } from './google'
import { adminEmails, isAdmin, normalizeEmail } from './admin-emails'
import { SESSION_DAYS, readSessionCookie } from './session-cookie'

const MAX_ACCOUNTS_PER_DAY = 100
const PASSWORD_LINK_HOURS = 24
const DAY_MS = 24 * 60 * 60_000

let placeholderHash: Promise<string> | null = null

function unusedPasswordHash(): Promise<string> {
  placeholderHash ??= hashAccountPassword(createSecret().secret).catch(
    (error: unknown) => {
      placeholderHash = null
      throw error
    }
  )
  return placeholderHash
}

export function accountFromRow(row: UserRow): Account {
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    isAdmin: isAdmin(row),
    isBanned: row.bannedAt !== null,
    hasPassword: row.passwordHash !== null,
    hasGoogle: row.googleId !== null,
    createdAt: row.createdAt.toISOString(),
  }
}

function assertNotBanned(user: UserRow | null): void {
  if (user?.bannedAt) {
    throw new HttpException('Account banned', HttpStatus.LOCKED)
  }
}

@Injectable()
export class AccountsService {
  async currentUser(req: Request): Promise<UserRow | null> {
    const token = readSessionCookie(req)
    if (!token) return null
    const [row] = await getDb()
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          eq(sessions.tokenHash, secretDigest(token)),
          gt(sessions.expiresAt, sql`now()`)
        )
      )
    return row?.user ?? null
  }

  async activeUser(req: Request): Promise<UserRow | null> {
    const user = await this.currentUser(req)
    assertNotBanned(user)
    return user
  }

  async requireUser(req: Request): Promise<UserRow> {
    const user = await this.activeUser(req)
    if (!user) throw new UnauthorizedException('Sign in required')
    return user
  }

  async requireAdmin(req: Request): Promise<UserRow> {
    const user = await this.currentUser(req)
    if (!user || !isAdmin(user)) throw new NotFoundException('Not found')
    return user
  }

  async assertCanRegister(): Promise<void> {
    await storageGuard.assertBelow(ROOM_CREATION_LIMIT_BYTES)
    const [row] = await getDb()
      .select({ value: count() })
      .from(users)
      .where(gte(users.createdAt, sql`now() - interval '24 hours'`))
    if (Number(row?.value ?? 0) >= MAX_ACCOUNTS_PER_DAY) {
      throw new ServiceUnavailableException('Daily account limit reached')
    }
  }

  async register(input: {
    fullName: string
    email: string
    password: string
  }): Promise<UserRow> {
    return this.createUser({
      email: input.email,
      fullName: input.fullName,
      passwordHash: await hashAccountPassword(input.password),
    })
  }

  async registerWithGoogle(identity: GoogleIdentity): Promise<UserRow> {
    return this.createUser(identity)
  }

  private async createUser(input: {
    email: string
    fullName: string | null
    passwordHash?: string
    googleId?: string
  }): Promise<UserRow> {
    const email = normalizeEmail(input.email)
    const [row] = adminEmails().includes(email)
      ? []
      : await getDb()
          .insert(users)
          .values({ ...input, email, lastLoginAt: new Date() })
          .onConflictDoNothing()
          .returning()
    if (!row) throw new ConflictException('Email already registered')
    return row
  }

  async login(input: { email: string; password: string }): Promise<UserRow> {
    const user = await this.findByEmail(input.email)
    const matches = await verifyPassphrase(
      input.password,
      user?.passwordHash ?? (await unusedPasswordHash())
    )
    if (!user?.passwordHash || !matches) {
      throw new UnauthorizedException('Wrong email or password')
    }
    await getDb()
      .update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.id, user.id))
    return user
  }

  async loginWithGoogle(googleId: string): Promise<UserRow | null> {
    const [user] = await getDb()
      .update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.googleId, googleId))
      .returning()
    return user ?? null
  }

  async connectGoogle(
    identity: GoogleIdentity,
    password: string
  ): Promise<UserRow> {
    const user = await this.findByEmail(identity.email)
    if (!user) throw new NotFoundException('User not found')
    await this.assertPassword(user, password)
    assertNotBanned(user)
    const [row] = await getDb()
      .update(users)
      .set({ googleId: identity.googleId, lastLoginAt: new Date() })
      .where(eq(users.id, user.id))
      .returning()
    if (!row) throw new NotFoundException('User not found')
    return row
  }

  async disconnectGoogle(user: UserRow): Promise<UserRow> {
    const [row] = await getDb()
      .update(users)
      .set({ googleId: null })
      .where(and(eq(users.id, user.id), isNotNull(users.passwordHash)))
      .returning()
    if (!row) throw new BadRequestException('Password required')
    return row
  }

  async startSession(userId: string): Promise<string> {
    const { secret, hash } = createSecret()
    await getDb()
      .insert(sessions)
      .values({
        tokenHash: hash,
        userId,
        expiresAt: new Date(Date.now() + SESSION_DAYS * DAY_MS),
      })
    return secret
  }

  async endSession(req: Request): Promise<void> {
    const token = readSessionCookie(req)
    if (!token) return
    await getDb()
      .delete(sessions)
      .where(eq(sessions.tokenHash, secretDigest(token)))
  }

  async rename(user: UserRow, fullName: string): Promise<UserRow> {
    const [row] = await getDb()
      .update(users)
      .set({ fullName })
      .where(eq(users.id, user.id))
      .returning()
    if (!row) throw new UnauthorizedException('Sign in required')
    return row
  }

  async updateAsAdmin(
    userId: string,
    input: { email?: string; fullName?: string; banned?: boolean }
  ): Promise<void> {
    const [user] = await getDb()
      .select()
      .from(users)
      .where(eq(users.id, userId))
    if (!user) throw new NotFoundException('User not found')
    const email = normalizeEmail(input.email ?? user.email)
    const changes: Partial<UserRow> = {
      fullName: input.fullName ?? user.fullName,
    }
    if (email !== user.email) {
      if (isAdmin(user)) {
        throw new ForbiddenException('The email of an admin cannot be changed')
      }
      if (adminEmails().includes(email) || (await this.findByEmail(email))) {
        throw new ConflictException('Email not available')
      }
      changes.email = email
      changes.emailVerifiedAt = null
    }
    if (input.banned && isAdmin(user)) {
      throw new UnprocessableEntityException('An admin cannot be banned')
    }
    if (input.banned !== undefined) {
      changes.bannedAt = input.banned ? (user.bannedAt ?? new Date()) : null
    }
    await getDb().transaction(async tx => {
      if (changes.email || changes.bannedAt) {
        await tx.delete(passwordLinks).where(eq(passwordLinks.userId, userId))
      }
      await tx.update(users).set(changes).where(eq(users.id, userId))
    })
  }

  async changePassword(
    req: Request,
    user: UserRow,
    input: { currentPassword: string; newPassword: string }
  ): Promise<void> {
    await this.assertPassword(user, input.currentPassword)
    const passwordHash = await hashAccountPassword(input.newPassword)
    const currentSession = secretDigest(readSessionCookie(req) ?? '')
    await getDb().transaction(async tx => {
      await tx.update(users).set({ passwordHash }).where(eq(users.id, user.id))
      await tx
        .delete(sessions)
        .where(
          and(
            eq(sessions.userId, user.id),
            ne(sessions.tokenHash, currentSession)
          )
        )
      await tx.delete(passwordLinks).where(eq(passwordLinks.userId, user.id))
    })
  }

  async assertPassword(user: UserRow, password: string): Promise<void> {
    if (
      !user.passwordHash ||
      !(await verifyPassphrase(password, user.passwordHash))
    ) {
      throw new BadRequestException('Wrong password')
    }
  }

  async assertCanDelete(
    user: UserRow,
    proof: { password?: string; email?: string }
  ): Promise<void> {
    if (user.passwordHash) {
      await this.assertPassword(user, proof.password ?? '')
    } else if (normalizeEmail(proof.email ?? '') !== user.email) {
      throw new BadRequestException('Wrong email')
    }
  }

  async createPasswordLink(userId: string): Promise<PasswordLink> {
    const { secret, hash } = createSecret()
    const expiresAt = new Date(Date.now() + PASSWORD_LINK_HOURS * 60 * 60_000)
    const link = { tokenHash: hash, expiresAt }
    const [user] = await getDb()
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
    if (!user) throw new NotFoundException('User not found')
    await getDb()
      .insert(passwordLinks)
      .values({ userId, ...link })
      .onConflictDoUpdate({ target: passwordLinks.userId, set: link })
    return { token: secret, expiresAt: expiresAt.toISOString() }
  }

  async findByEmail(email: string): Promise<UserRow | null> {
    const [user] = await getDb()
      .select()
      .from(users)
      .where(eq(users.email, normalizeEmail(email)))
    return user ?? null
  }

  async requireIdByEmail(email: string): Promise<string> {
    const user = await this.findByEmail(email)
    if (!user) throw new UnprocessableEntityException('No such account')
    return user.id
  }

  async createAccountLink(email: string): Promise<PasswordLink> {
    const normalized = normalizeEmail(email)
    await getDb()
      .insert(users)
      .values({ email: normalized })
      .onConflictDoNothing()
    const [user] = await getDb()
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalized))
    if (!user) throw new NotFoundException('User not found')
    return this.createPasswordLink(user.id)
  }

  async usePasswordLink(input: {
    token: string
    password: string
  }): Promise<UserRow> {
    const tokenHash = secretDigest(input.token)
    const isUsable = and(
      eq(passwordLinks.tokenHash, tokenHash),
      gt(passwordLinks.expiresAt, sql`now()`)
    )
    const [pending] = await getDb()
      .select({ userId: passwordLinks.userId })
      .from(passwordLinks)
      .where(isUsable)
    if (!pending) throw new NotFoundException('Link expired')
    const passwordHash = await hashAccountPassword(input.password)
    return getDb().transaction(async tx => {
      const [link] = await tx
        .delete(passwordLinks)
        .where(isUsable)
        .returning({ userId: passwordLinks.userId })
      if (!link) throw new NotFoundException('Link expired')
      await tx.delete(sessions).where(eq(sessions.userId, link.userId))
      const [user] = await tx
        .update(users)
        .set({
          passwordHash,
          emailVerifiedAt: new Date(),
          lastLoginAt: new Date(),
        })
        .where(eq(users.id, link.userId))
        .returning()
      if (!user) throw new NotFoundException('Link expired')
      return user
    })
  }

  async deleteUsers(userIds: string[]): Promise<number> {
    if (userIds.length === 0) return 0
    const { rooms, deleted } = await getDb().transaction(async tx => {
      const rooms = await tx
        .delete(incidents)
        .where(inArray(incidents.ownerId, userIds))
        .returning({ id: incidents.id })
      const deleted = await tx
        .delete(users)
        .where(inArray(users.id, userIds))
        .returning({ id: users.id })
      return { rooms, deleted: deleted.length }
    })
    for (const { id } of rooms) {
      incidentAccessChangedBus.next({ incidentId: id })
    }
    return deleted
  }

  async deleteExpiredSecrets(): Promise<void> {
    await getDb()
      .delete(sessions)
      .where(lte(sessions.expiresAt, sql`now()`))
    await getDb()
      .delete(passwordLinks)
      .where(lte(passwordLinks.expiresAt, sql`now()`))
  }
}
