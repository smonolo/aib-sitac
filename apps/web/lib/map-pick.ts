import type { Map as MapLibreMap, PointLike } from 'maplibre-gl'
import { PICK_LAYERS } from '@/lib/map-layers'

const PICK_PADDING = 16

export function featureIdsAt(
  map: MapLibreMap,
  point: { x: number; y: number }
): string[] {
  const area: [PointLike, PointLike] = [
    [point.x - PICK_PADDING, point.y - PICK_PADDING],
    [point.x + PICK_PADDING, point.y + PICK_PADDING],
  ]
  const layers = PICK_LAYERS.filter(id => map.getLayer(id))
  if (layers.length === 0) return []
  return map
    .queryRenderedFeatures(area, { layers })
    .map(hit => String(hit.properties?.id ?? hit.id ?? ''))
    .filter(Boolean)
}
