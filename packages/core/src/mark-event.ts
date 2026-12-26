import { getSymbol } from './symbols'
import type { GeometryKind, SymbolId } from './symbols'
import type { SitacEvent, SitacGeometry } from './types'

export type MarkAction = 'add' | 'move' | 'edit' | 'remove'

export type MarkEventSummary = {
  eventId: string
  ts: string
  action: MarkAction
  featureId: string
  symbolId: SymbolId | null
  geometryKind: GeometryKind | null
  label: string
  color: string | null
  note: string | null
  geometry: SitacGeometry | null
  actorLabel: string | null
}

type MarkDetails = Pick<
  MarkEventSummary,
  'symbolId' | 'geometryKind' | 'label' | 'color' | 'note' | 'geometry'
>

type KnownMark = {
  details: MarkDetails
  removed: boolean
}

function upsertAction(
  prior: KnownMark | undefined,
  geometry: SitacGeometry
): MarkAction {
  if (!prior || prior.removed) return 'add'
  return JSON.stringify(prior.details.geometry) === JSON.stringify(geometry)
    ? 'edit'
    : 'move'
}

export function summarizeMarkEvents(
  markEvents: readonly SitacEvent[],
  fallbackLabel = 'Segno',
  symbolLabels: Partial<Record<SymbolId, string>> = {}
): MarkEventSummary[] {
  const known = new Map<string, KnownMark>()
  const out: MarkEventSummary[] = []

  for (const event of markEvents) {
    if (event.op !== 'upsert_feature' && event.op !== 'delete_feature') continue
    const { featureId } = event.payload
    const prior = known.get(featureId)
    const base = {
      eventId: event.id,
      ts: event.ts,
      featureId,
      actorLabel: event.actorLabel?.trim() || null,
    }

    if (event.op === 'delete_feature') {
      if (prior) prior.removed = true
      const details = prior?.details ?? {
        symbolId: null,
        geometryKind: null,
        label: fallbackLabel,
        color: null,
        note: null,
        geometry: null,
      }
      out.push({ ...base, ...details, action: 'remove' })
      continue
    }

    const { geometry, properties } = event.payload
    const symbol = getSymbol(properties.symbolId)
    const details: MarkDetails = {
      symbolId: properties.symbolId,
      geometryKind: properties.geometryKind,
      label:
        properties.label?.trim() ||
        symbolLabels[properties.symbolId] ||
        symbol?.label ||
        fallbackLabel,
      color: properties.color ?? symbol?.color ?? null,
      note: properties.note?.trim() || null,
      geometry,
    }
    out.push({ ...base, ...details, action: upsertAction(prior, geometry) })
    known.set(featureId, { details, removed: false })
  }

  return out
}
