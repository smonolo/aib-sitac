import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Patch,
  Post,
  Query,
  Req,
  Res,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import { z } from 'zod'
import {
  ACCOUNT_PASSWORD_MAX_LENGTH,
  ACCOUNT_PASSWORD_MIN_LENGTH,
  type Account,
  type ListIncidentsResult,
} from '@aib-sitac/core'
import {
  reportAccountCreated,
  reportPasswordRequest,
} from '../common/abuse-alerts'
import { clientIp } from '../common/client-ip'
import { canSendAlerts } from '../common/discord'
import { assertTrustedOrigin } from '../common/origins'
import { RateLimiter, tooManyRequests } from '../common/security'
import {
  emailSchema,
  fullNameSchema,
  listQuerySchema,
  parseInput,
} from '../common/validation'
import type { UserRow } from '../db/index'
import { IncidentsService } from '../incidents/incidents.service'
import { AccountsService, accountFromRow } from './accounts.service'
import { clearSessionCookie, writeSessionCookie } from './session-cookie'

const existingPassword = z.string().min(1).max(ACCOUNT_PASSWORD_MAX_LENGTH)
const newPassword = z
  .string()
  .min(ACCOUNT_PASSWORD_MIN_LENGTH)
  .max(ACCOUNT_PASSWORD_MAX_LENGTH)

const registerSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailSchema,
    password: newPassword,
  })
  .strict()
const loginSchema = z
  .object({ email: emailSchema, password: existingPassword })
  .strict()
const passwordRequestSchema = z.object({ email: emailSchema }).strict()
const renameSchema = z.object({ fullName: fullNameSchema }).strict()
const changePasswordSchema = z
  .object({ currentPassword: existingPassword, newPassword })
  .strict()
const passwordLinkSchema = z
  .object({ token: z.string().min(1).max(100), password: newPassword })
  .strict()
const deleteSchema = z.object({ password: existingPassword }).strict()

const HOUR_MS = 60 * 60_000

const readLimiter = new RateLimiter(120, 60_000)
const mutateLimiter = new RateLimiter(30, 60_000)
const passwordLimiter = new RateLimiter(20, 15 * 60_000)
const registerHourlyLimiter = new RateLimiter(5, HOUR_MS)
const registerDailyLimiter = new RateLimiter(10, 24 * HOUR_MS)
const passwordRequestLimiter = new RateLimiter(5, HOUR_MS)
const passwordRequestPerAccountLimiter = new RateLimiter(1, 6 * HOUR_MS)

@Controller('account')
export class AccountsController {
  constructor(
    @Inject(AccountsService) private readonly accounts: AccountsService,
    @Inject(IncidentsService) private readonly incidents: IncidentsService
  ) {}

  @Get()
  async current(@Req() req: Request): Promise<{ account: Account | null }> {
    if (!readLimiter.check(clientIp(req))) throw tooManyRequests()
    const user = await this.accounts.currentUser(req)
    return { account: user ? accountFromRow(user) : null }
  }

  @Get('incidents')
  async ownIncidents(
    @Query() query: unknown,
    @Req() req: Request
  ): Promise<ListIncidentsResult> {
    if (!readLimiter.check(clientIp(req))) throw tooManyRequests()
    const user = await this.accounts.requireUser(req)
    return this.incidents.listOwned(user.id, parseInput(listQuerySchema, query))
  }

  @Post('register')
  async register(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<Account> {
    assertTrustedOrigin(req)
    const ip = clientIp(req)
    if (!passwordLimiter.check(ip)) throw tooManyRequests()
    const input = parseInput(registerSchema, body)
    await this.accounts.assertCanRegister()
    if (!registerHourlyLimiter.check(ip) || !registerDailyLimiter.check(ip)) {
      throw tooManyRequests()
    }
    const user = await this.accounts.register(input)
    reportAccountCreated(ip, user)
    return this.signIn(req, res, user)
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<Account> {
    assertTrustedOrigin(req)
    if (!passwordLimiter.check(clientIp(req))) throw tooManyRequests()
    const input = parseInput(loginSchema, body)
    return this.signIn(req, res, await this.accounts.login(input))
  }

  @Post('password-request')
  @HttpCode(202)
  async requestPassword(
    @Body() body: unknown,
    @Req() req: Request
  ): Promise<{ ok: true }> {
    assertTrustedOrigin(req)
    if (!passwordRequestLimiter.check(clientIp(req))) throw tooManyRequests()
    const input = parseInput(passwordRequestSchema, body)
    if (!canSendAlerts()) {
      throw new ServiceUnavailableException('Password requests are off')
    }
    const user = await this.accounts.findByEmail(input.email)
    if (
      user &&
      !user.bannedAt &&
      passwordRequestPerAccountLimiter.check(user.id)
    ) {
      reportPasswordRequest(user.id)
    }
    return { ok: true }
  }

  @Post('password-link')
  @HttpCode(200)
  async usePasswordLink(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<Account> {
    assertTrustedOrigin(req)
    if (!passwordLimiter.check(clientIp(req))) throw tooManyRequests()
    const input = parseInput(passwordLinkSchema, body)
    return this.signIn(req, res, await this.accounts.usePasswordLink(input))
  }

  @Post('logout')
  @HttpCode(200)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<{ ok: true }> {
    assertTrustedOrigin(req)
    if (!mutateLimiter.check(clientIp(req))) throw tooManyRequests()
    await this.accounts.endSession(req)
    clearSessionCookie(req, res)
    return { ok: true }
  }

  @Patch()
  async rename(@Body() body: unknown, @Req() req: Request): Promise<Account> {
    if (!mutateLimiter.check(clientIp(req))) throw tooManyRequests()
    const user = await this.accounts.requireUser(req)
    const { fullName } = parseInput(renameSchema, body)
    return accountFromRow(await this.accounts.rename(user, fullName))
  }

  @Post('password')
  @HttpCode(200)
  async changePassword(
    @Body() body: unknown,
    @Req() req: Request
  ): Promise<{ ok: true }> {
    if (!passwordLimiter.check(clientIp(req))) throw tooManyRequests()
    const user = await this.accounts.requireUser(req)
    const input = parseInput(changePasswordSchema, body)
    await this.accounts.changePassword(req, user, input)
    return { ok: true }
  }

  @Delete()
  async delete(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<{ ok: true }> {
    if (!passwordLimiter.check(clientIp(req))) throw tooManyRequests()
    const user = await this.accounts.requireUser(req)
    const { password } = parseInput(deleteSchema, body)
    await this.accounts.assertPassword(user, password)
    await this.accounts.deleteUsers([user.id])
    clearSessionCookie(req, res)
    return { ok: true }
  }

  private async signIn(
    req: Request,
    res: Response,
    user: UserRow
  ): Promise<Account> {
    writeSessionCookie(req, res, await this.accounts.startSession(user.id))
    return accountFromRow(user)
  }
}
