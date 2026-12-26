import { HttpException, HttpStatus } from '@nestjs/common'
import { z } from 'zod'
import { FULL_NAME_MAX_LENGTH, SYMBOL_IDS } from '@aib-sitac/core'
import { PASSPHRASE_MAX_LENGTH, PASSPHRASE_MIN_LENGTH } from './security'

export const uuidParamSchema = z.string().uuid()

export function isUuid(text: string): boolean {
  return uuidParamSchema.safeParse(text).success
}

export function parseUuidParam(id: string): string {
  const parsed = uuidParamSchema.safeParse(id)
  if (!parsed.success) {
    throw new HttpException('Not found', HttpStatus.NOT_FOUND)
  }
  return parsed.data
}

export function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input ?? {})
  if (!parsed.success) {
    throw new HttpException('Invalid input', HttpStatus.BAD_REQUEST)
  }
  return parsed.data
}

export const listQuerySchema = z
  .object({
    q: z.string().trim().max(200).optional(),
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(50).optional(),
  })
  .strict()

export const emailSchema = z.string().trim().max(254).pipe(z.email())
export const fullNameSchema = z.string().trim().min(1).max(FULL_NAME_MAX_LENGTH)
export const roomTitleSchema = z.string().min(1).max(200)
export const passphraseSchema = z
  .string()
  .min(PASSPHRASE_MIN_LENGTH)
  .max(PASSPHRASE_MAX_LENGTH)
  .nullable()
  .optional()

const lonLatSchema = z.tuple([
  z.number().finite().min(-180).max(180),
  z.number().finite().min(-90).max(90),
])

const MAX_LINE_COORDS = 256
const MAX_RING_COORDS = 256

const pointGeometry = z.object({
  type: z.literal('Point'),
  coordinates: lonLatSchema,
})

const lineGeometry = z.object({
  type: z.literal('LineString'),
  coordinates: z.array(lonLatSchema).min(2).max(MAX_LINE_COORDS),
})

const polygonGeometry = z.object({
  type: z.literal('Polygon'),
  coordinates: z
    .array(z.array(lonLatSchema).min(4).max(MAX_RING_COORDS))
    .min(1)
    .max(1),
})

const geometrySchema = z.discriminatedUnion('type', [
  pointGeometry,
  lineGeometry,
  polygonGeometry,
])

const featurePropsSchema = z
  .object({
    symbolId: z.enum(SYMBOL_IDS),
    geometryKind: z.enum(['point', 'line', 'arrow', 'polygon', 'text']),
    label: z.string().max(200).optional(),
    note: z.string().max(2_000).optional(),
    estimated: z.boolean().optional(),
    color: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/)
      .optional(),
  })
  .strict()

const upsertPayloadSchema = z
  .object({
    featureId: z.string().uuid(),
    geometry: geometrySchema,
    properties: featurePropsSchema,
  })
  .strict()

const deletePayloadSchema = z
  .object({
    featureId: z.string().uuid(),
  })
  .strict()

export const appendEventSchema = z.discriminatedUnion('op', [
  z
    .object({
      op: z.literal('upsert_feature'),
      payload: upsertPayloadSchema,
      actorLabel: z.string().max(100).optional().nullable(),
    })
    .strict(),
  z
    .object({
      op: z.literal('delete_feature'),
      payload: deletePayloadSchema,
      actorLabel: z.string().max(100).optional().nullable(),
    })
    .strict(),
])

export const MAX_EVENT_PAYLOAD_BYTES = 16_000
export const MAX_EVENTS_PER_ROOM = 2_000
export const MAX_EVENTS_READ = 15_000

export const eventsQuerySchema = z.object({
  known: z.coerce.number().int().min(0).max(MAX_EVENTS_READ).default(0),
})

export function assertPayloadSize(payload: unknown): void {
  const size = Buffer.byteLength(JSON.stringify(payload), 'utf8')
  if (size > MAX_EVENT_PAYLOAD_BYTES) {
    throw new Error('payload_too_large')
  }
}
