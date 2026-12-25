import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common'
import type { Request } from 'express'
import { z } from 'zod'
import {
  PASSPHRASE_MAX_LENGTH,
  PASSPHRASE_MIN_LENGTH,
  RateLimiter,
  normalizePassphraseHeader,
  tooManyRequests,
} from '../common/security'
import { clientIp } from '../common/client-ip'
import { listQuerySchema, parseUuidParam } from '../common/validation'
import { AccountsService } from '../accounts/accounts.service'
import { IncidentsService } from './incidents.service'

const passphraseField = z
  .string()
  .min(PASSPHRASE_MIN_LENGTH)
  .max(PASSPHRASE_MAX_LENGTH)
  .optional()
  .nullable()

const createSchema = z
  .object({
    title: z.string().min(1).max(200),
    centerLng: z.number().finite().min(-180).max(180).optional(),
    centerLat: z.number().finite().min(-90).max(90).optional(),
    zoom: z.number().finite().min(1).max(19).optional(),
    passphrase: passphraseField,
    createdBy: z.string().min(1).max(80).optional().nullable(),
    withAccount: z.boolean().optional(),
  })
  .strict()

const updateSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    passphrase: passphraseField,
  })
  .strict()
  .refine(data => data.title !== undefined || data.passphrase !== undefined, {
    message: 'Empty update',
  })

const calendarDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()

const listSchema = listQuerySchema.extend({
  from: calendarDay,
  to: calendarDay,
})

const HOUR_MS = 60 * 60_000

const createAttemptLimiter = new RateLimiter(20, 60_000)
const createHourlyLimiter = new RateLimiter(5, HOUR_MS)
const createDailyLimiter = new RateLimiter(15, 24 * HOUR_MS)
const listLimiter = new RateLimiter(120, 60_000)
const getLimiter = new RateLimiter(120, 60_000)
const mutateLimiter = new RateLimiter(30, 60_000)

@Controller('incidents')
export class IncidentsController {
  constructor(
    @Inject(IncidentsService) private readonly incidents: IncidentsService,
    @Inject(AccountsService) private readonly accounts: AccountsService
  ) {}

  @Post()
  async create(@Body() body: unknown, @Req() req: Request) {
    const ip = clientIp(req)
    if (!createAttemptLimiter.check(ip)) throw tooManyRequests()
    const parsed = createSchema.safeParse(body)
    if (!parsed.success) {
      throw new HttpException('Invalid body', HttpStatus.BAD_REQUEST)
    }
    const { withAccount, ...input } = parsed.data
    const owner = withAccount
      ? await this.accounts.requireUser(req)
      : await this.accounts.currentUser(req)
    await this.incidents.assertCanCreate()
    if (!createHourlyLimiter.check(ip) || !createDailyLimiter.check(ip)) {
      throw tooManyRequests()
    }
    return this.incidents.create(input, owner?.id)
  }

  @Get()
  async list(@Query() query: Record<string, unknown>, @Req() req: Request) {
    if (!listLimiter.check(clientIp(req))) throw tooManyRequests()
    const parsed = listSchema.safeParse(query)
    if (!parsed.success) {
      throw new HttpException('Invalid query', HttpStatus.BAD_REQUEST)
    }
    return this.incidents.list(parsed.data)
  }

  @Get(':id/gate')
  async gate(@Param('id') id: string, @Req() req: Request) {
    if (!getLimiter.check(clientIp(req))) throw tooManyRequests()
    return this.incidents.gate(parseUuidParam(id))
  }

  @Get(':id')
  async get(
    @Param('id') id: string,
    @Headers('x-passphrase') passphraseHeader: string | string[] | undefined,
    @Req() req: Request
  ) {
    const ip = clientIp(req)
    if (!getLimiter.check(ip)) throw tooManyRequests()
    const viewer = await this.accounts.currentUser(req)
    return this.incidents.getAuthorized(
      parseUuidParam(id),
      normalizePassphraseHeader(passphraseHeader),
      viewer?.id,
      ip
    )
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-passphrase') passphraseHeader: string | string[] | undefined,
    @Headers('x-owner-key') ownerKey: string | string[] | undefined,
    @Req() req: Request
  ) {
    const ip = clientIp(req)
    if (!mutateLimiter.check(ip)) throw tooManyRequests()
    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) {
      throw new HttpException('Invalid body', HttpStatus.BAD_REQUEST)
    }
    const viewer = await this.accounts.currentUser(req)
    return this.incidents.update(
      parseUuidParam(id),
      {
        passphrase: normalizePassphraseHeader(passphraseHeader),
        ownerKey,
        viewerId: viewer?.id,
      },
      parsed.data,
      ip
    )
  }

  @Post(':id/claim')
  @HttpCode(200)
  async claim(
    @Param('id') id: string,
    @Headers('x-owner-key') ownerKey: string | string[] | undefined,
    @Req() req: Request
  ) {
    if (!mutateLimiter.check(clientIp(req))) throw tooManyRequests()
    const user = await this.accounts.requireUser(req)
    return this.incidents.claim(parseUuidParam(id), ownerKey, user.id)
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Req() req: Request) {
    if (!mutateLimiter.check(clientIp(req))) throw tooManyRequests()
    const user = await this.accounts.requireUser(req)
    await this.incidents.deleteOwned(parseUuidParam(id), user.id)
    return { ok: true }
  }
}
