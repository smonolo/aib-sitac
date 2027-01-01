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
  type GoogleSignInResult,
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
import {
  canUseGoogle,
  endGoogleSignIn,
  identityWaitingForPassword,
  readGoogleIdentity,
  startGoogleSignIn,
  waitForPassword,
} from './google'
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
const googleCodeSchema = z
  .object({
    code: z.string().min(1).max(2_000),
    state: z.string().min(1).max(100),
  })
  .strict()
const googleConnectSchema = z.object({ password: existingPassword }).strict()
const deleteSchema = z
  .object({
    password: existingPassword.optional(),
    email: emailSchema.optional(),
  })
  .strict()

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
    await this.assertCanRegister(ip)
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

  @Get('google')
  googleStatus(@Req() req: Request): { enabled: boolean } {
    if (!readLimiter.check(clientIp(req))) throw tooManyRequests()
    return { enabled: canUseGoogle() }
  }

  @Post('google/start')
  @HttpCode(200)
  startGoogle(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): { url: string } {
    assertTrustedOrigin(req)
    if (!mutateLimiter.check(clientIp(req))) throw tooManyRequests()
    return { url: startGoogleSignIn(req, res) }
  }

  @Post('google/finish')
  @HttpCode(200)
  async finishGoogle(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<GoogleSignInResult> {
    assertTrustedOrigin(req)
    const ip = clientIp(req)
    if (!passwordLimiter.check(ip)) throw tooManyRequests()
    const input = parseInput(googleCodeSchema, body)
    const identity = await readGoogleIdentity(req, input)
    let user = await this.accounts.loginWithGoogle(identity.googleId)
    if (!user && (await this.accounts.findByEmail(identity.email))) {
      waitForPassword(req, identity)
      return { account: null, email: identity.email }
    }
    if (!user) {
      await this.assertCanRegister(ip)
      user = await this.accounts.registerWithGoogle(identity)
      reportAccountCreated(ip, user)
    }
    endGoogleSignIn(req, res)
    return { account: await this.signIn(req, res, user) }
  }

  @Post('google/connect')
  @HttpCode(200)
  async connectGoogle(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<Account> {
    assertTrustedOrigin(req)
    if (!passwordLimiter.check(clientIp(req))) throw tooManyRequests()
    const { password } = parseInput(googleConnectSchema, body)
    const identity = identityWaitingForPassword(req)
    const user = await this.accounts.connectGoogle(identity, password)
    endGoogleSignIn(req, res)
    return this.signIn(req, res, user)
  }

  @Delete('google')
  async disconnectGoogle(@Req() req: Request): Promise<Account> {
    if (!mutateLimiter.check(clientIp(req))) throw tooManyRequests()
    const user = await this.accounts.requireUser(req)
    return accountFromRow(await this.accounts.disconnectGoogle(user))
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
    await this.accounts.assertCanDelete(user, parseInput(deleteSchema, body))
    await this.accounts.deleteUsers([user.id])
    clearSessionCookie(req, res)
    return { ok: true }
  }

  private async assertCanRegister(ip: string): Promise<void> {
    await this.accounts.assertCanRegister()
    if (!registerHourlyLimiter.check(ip) || !registerDailyLimiter.check(ip)) {
      throw tooManyRequests()
    }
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
