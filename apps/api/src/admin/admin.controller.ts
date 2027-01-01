import {
  Body,
  Controller,
  Get,
  HttpCode,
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
  ADMIN_BATCH_LIMIT,
  ADMIN_INCIDENT_FILTERS,
  ALERT_KINDS,
  type AdminIncident,
  type AdminOverview,
  type AdminUser,
  type AlertTestResult,
  type Page,
  type PasswordLink,
} from '@aib-sitac/core'
import { AccountsService } from '../accounts/accounts.service'
import { sendTestAlert } from '../common/abuse-alerts'
import { clientIp } from '../common/client-ip'
import { RateLimiter, tooManyRequests } from '../common/security'
import {
  emailSchema,
  fullNameSchema,
  listQuerySchema,
  parseInput,
  parseUuidParam,
  passphraseSchema,
  roomTitleSchema,
  uuidParamSchema,
} from '../common/validation'
import type { UserRow } from '../db/index'
import { IncidentsService } from '../incidents/incidents.service'
import { AdminService } from './admin.service'

const batchSchema = z
  .object({ ids: z.array(uuidParamSchema).min(1).max(ADMIN_BATCH_LIMIT) })
  .strict()
const incidentsQuerySchema = listQuerySchema.extend({
  filter: z.enum(ADMIN_INCIDENT_FILTERS).optional(),
})

const updateIncidentSchema = z
  .object({
    title: roomTitleSchema.optional(),
    passphrase: passphraseSchema,
    ownerEmail: emailSchema.nullable().optional(),
  })
  .strict()

const updateUserSchema = z
  .object({
    email: emailSchema.optional(),
    fullName: fullNameSchema.optional(),
    banned: z.boolean().optional(),
  })
  .strict()

const testAlertSchema = z.object({ kind: z.enum(ALERT_KINDS) }).strict()

const adminLimiter = new RateLimiter(120, 60_000)
const testAlertLimiter = new RateLimiter(12, 60_000)

@Controller('admin')
export class AdminController {
  constructor(
    @Inject(AccountsService) private readonly accounts: AccountsService,
    @Inject(IncidentsService) private readonly incidents: IncidentsService,
    @Inject(AdminService) private readonly admin: AdminService
  ) {}

  @Get('overview')
  async overview(@Req() req: Request): Promise<AdminOverview> {
    await this.authorize(req)
    return this.admin.overview()
  }

  @Get('incidents')
  async listIncidents(
    @Query() query: unknown,
    @Req() req: Request
  ): Promise<Page<AdminIncident>> {
    await this.authorize(req)
    return this.admin.listIncidents(parseInput(incidentsQuerySchema, query))
  }

  @Get('users')
  async listUsers(
    @Query() query: unknown,
    @Req() req: Request
  ): Promise<Page<AdminUser>> {
    await this.authorize(req)
    return this.admin.listUsers(parseInput(listQuerySchema, query))
  }

  @Patch('incidents/:id')
  async updateIncident(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: Request
  ): Promise<{ ok: true }> {
    await this.authorize(req)
    const { ownerEmail, ...changes } = parseInput(updateIncidentSchema, body)
    const ownerId = ownerEmail
      ? await this.accounts.requireIdByEmail(ownerEmail)
      : ownerEmail
    await this.incidents.updateAsAdmin(parseUuidParam(id), {
      ...changes,
      ownerId,
    })
    return { ok: true }
  }

  @Patch('users/:id')
  async updateUser(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: Request
  ): Promise<{ ok: true }> {
    await this.authorize(req)
    await this.accounts.updateAsAdmin(
      parseUuidParam(id),
      parseInput(updateUserSchema, body)
    )
    return { ok: true }
  }

  @Post('incidents/delete')
  @HttpCode(200)
  async deleteIncidents(
    @Body() body: unknown,
    @Req() req: Request
  ): Promise<{ count: number }> {
    await this.authorize(req)
    const { ids } = parseInput(batchSchema, body)
    return { count: await this.incidents.deleteRooms(ids) }
  }

  @Post('users/delete')
  @HttpCode(200)
  async deleteUsers(
    @Body() body: unknown,
    @Req() req: Request
  ): Promise<{ count: number }> {
    await this.authorize(req)
    const { ids } = parseInput(batchSchema, body)
    return { count: await this.admin.deleteUsers(ids) }
  }

  @Post('users/:id/password-link')
  async createPasswordLink(
    @Param('id') id: string,
    @Req() req: Request
  ): Promise<PasswordLink> {
    await this.authorize(req)
    return this.accounts.createPasswordLink(parseUuidParam(id))
  }

  @Post('alerts/test')
  @HttpCode(200)
  async testAlert(
    @Body() body: unknown,
    @Req() req: Request
  ): Promise<{ result: AlertTestResult }> {
    const admin = await this.authorize(req)
    const { kind } = parseInput(testAlertSchema, body)
    if (!testAlertLimiter.check(admin.id)) throw tooManyRequests()
    return { result: await sendTestAlert(kind, admin.id) }
  }

  private async authorize(req: Request): Promise<UserRow> {
    if (!adminLimiter.check(clientIp(req))) throw tooManyRequests()
    return this.accounts.requireAdmin(req)
  }
}
