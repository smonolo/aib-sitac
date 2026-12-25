import type {
  ExpressionFilterSpecification,
  ExpressionSpecification,
  Map as MapLibreMap,
} from 'maplibre-gl'
import { SYMBOL_CATALOG } from '@aib-sitac/core'
import {
  EMPTY_FEATURE_COLLECTION,
  setBasemapTone,
  type BasemapTone,
} from '@/lib/map-basemap'
import {
  ARROW_HEAD_IMAGE_ID,
  SELECTION_IMAGE_ID,
  loadArrowHeadIcon,
  loadSelectionIcon,
  loadSymbolIcon,
} from '@/lib/map-icons'

const POINT_ICON_SCALE = 1.15
const MARK_ICON_SCALE = 0.7
const TEXT_ICON_SCALE = 0.85

const FAR_ZOOM = 12
const NEAR_ZOOM = 15
const FAR_ICON_FACTOR = 0.7
const LIGHT_EDGE_LAYER = 'sitac-light-edge'

function shrinkWhenFar(
  scale: number | ExpressionSpecification
): ExpressionSpecification {
  return [
    'interpolate',
    ['linear'],
    ['zoom'],
    FAR_ZOOM,
    ['*', FAR_ICON_FACTOR, scale],
    NEAR_ZOOM,
    scale,
  ]
}

const SELECTION_OUTLINES = [
  { id: 'sitac-selected-casing', color: '#171717', width: 10 },
  { id: 'sitac-selected-outline', color: '#ffffff', width: 8 },
] as const
const SELECTION_ICON_LAYER = 'sitac-selected-icon'

function isMark(markId: string | null): ExpressionFilterSpecification {
  return ['==', ['get', 'id'], markId ?? '']
}

function selectedLineFilter(
  markId: string | null
): ExpressionFilterSpecification {
  return ['all', isMark(markId), ['!=', ['geometry-type'], 'Point']]
}

function selectedIconFilter(
  markId: string | null
): ExpressionFilterSpecification {
  return [
    'all',
    isMark(markId),
    ['==', ['geometry-type'], 'Point'],
    ['!=', ['get', 'isArrowHead'], true],
  ]
}

export function highlightMark(map: MapLibreMap, markId: string | null): void {
  for (const { id } of SELECTION_OUTLINES) {
    map.setFilter(id, selectedLineFilter(markId))
  }
  map.setFilter(SELECTION_ICON_LAYER, selectedIconFilter(markId))
}

export function setMapTone(map: MapLibreMap, tone: BasemapTone): void {
  setBasemapTone(map, tone)
  map.setLayoutProperty(
    LIGHT_EDGE_LAYER,
    'visibility',
    tone === 'dark' ? 'visible' : 'none'
  )
}

export function setHighlightVisible(map: MapLibreMap, visible: boolean): void {
  for (const id of [
    ...SELECTION_OUTLINES.map(outline => outline.id),
    SELECTION_ICON_LAYER,
  ]) {
    map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none')
  }
}

export async function addSitacSourcesAndLayers(
  map: MapLibreMap,
  labelFont: string
): Promise<void> {
  await Promise.all([
    document.fonts.load(`16px "${labelFont}"`),
    ...SYMBOL_CATALOG.map(s => loadSymbolIcon(map, s.id, s.color)),
    loadArrowHeadIcon(map),
  ])
  loadSelectionIcon(map)

  map.addSource('sitac', {
    type: 'geojson',
    data: EMPTY_FEATURE_COLLECTION,
    promoteId: 'id',
  })
  map.addLayer({
    id: 'sitac-fill',
    type: 'fill',
    source: 'sitac',
    filter: [
      'all',
      ['==', ['geometry-type'], 'Polygon'],
      ['!=', ['get', 'isArrowHead'], true],
    ],
    paint: {
      'fill-color': ['coalesce', ['get', 'color'], '#AF2525'],
      'fill-opacity': 0.35,
    },
  })
  map.addLayer({
    id: LIGHT_EDGE_LAYER,
    type: 'line',
    source: 'sitac',
    filter: ['!=', ['geometry-type'], 'Point'],
    layout: {
      visibility: 'none',
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: { 'line-color': '#ffffff', 'line-opacity': 0.7, 'line-width': 5 },
  })
  for (const { id, color, width } of SELECTION_OUTLINES) {
    map.addLayer({
      id,
      type: 'line',
      source: 'sitac',
      filter: selectedLineFilter(null),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': width },
    })
  }
  map.addLayer({
    id: 'sitac-line',
    type: 'line',
    source: 'sitac',
    filter: [
      'all',
      [
        'any',
        ['==', ['geometry-type'], 'LineString'],
        ['==', ['geometry-type'], 'Polygon'],
      ],
      ['!=', ['get', 'isArrowHead'], true],
    ],
    paint: {
      'line-color': ['coalesce', ['get', 'color'], '#AF2525'],
      'line-width': 3,
    },
  })
  map.addLayer({
    id: 'sitac-arrow-head',
    type: 'symbol',
    source: 'sitac',
    filter: ['==', ['get', 'isArrowHead'], true],
    layout: {
      'icon-image': ARROW_HEAD_IMAGE_ID,
      'icon-size': 0.45,
      'icon-rotate': ['coalesce', ['get', 'bearing'], 0],
      'icon-rotation-alignment': 'map',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: {
      'icon-color': ['coalesce', ['get', 'color'], '#AF2525'],
    },
  })
  map.addLayer({
    id: SELECTION_ICON_LAYER,
    type: 'symbol',
    source: 'sitac',
    filter: selectedIconFilter(null),
    layout: {
      'icon-image': SELECTION_IMAGE_ID,
      'icon-size': shrinkWhenFar([
        'case',
        ['==', ['get', 'isMarkIcon'], true],
        MARK_ICON_SCALE,
        ['==', ['get', 'geometryKind'], 'text'],
        TEXT_ICON_SCALE,
        POINT_ICON_SCALE,
      ]),
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
  map.addLayer({
    id: 'sitac-point',
    type: 'symbol',
    source: 'sitac',
    filter: [
      'all',
      ['==', ['geometry-type'], 'Point'],
      ['!=', ['get', 'isArrowHead'], true],
      ['!=', ['get', 'isMarkIcon'], true],
      ['!=', ['get', 'geometryKind'], 'text'],
    ],
    layout: {
      'icon-image': [
        'concat',
        'sitac-icon-',
        ['coalesce', ['get', 'symbolId'], 'hotspot'],
      ],
      'icon-size': shrinkWhenFar(POINT_ICON_SCALE),
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
  map.addLayer({
    id: 'sitac-mark-icon',
    type: 'symbol',
    source: 'sitac',
    filter: ['==', ['get', 'isMarkIcon'], true],
    layout: {
      'icon-image': [
        'concat',
        'sitac-icon-',
        ['coalesce', ['get', 'symbolId'], 'hotspot'],
      ],
      'icon-size': shrinkWhenFar(MARK_ICON_SCALE),
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
  map.addLayer({
    id: 'sitac-text',
    type: 'symbol',
    source: 'sitac',
    filter: [
      'all',
      ['==', ['geometry-type'], 'Point'],
      ['==', ['get', 'geometryKind'], 'text'],
      ['!=', ['get', 'isMarkIcon'], true],
    ],
    layout: {
      'icon-image': [
        'concat',
        'sitac-icon-',
        ['coalesce', ['get', 'symbolId'], 'note'],
      ],
      'icon-size': shrinkWhenFar(TEXT_ICON_SCALE),
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'text-field': ['coalesce', ['get', 'label'], ['get', 'note'], ''],
      'text-font': [labelFont],
      'text-size': 14,
      'text-offset': [0, 1.6],
      'text-anchor': 'top',
      'text-max-width': 14,
      'text-allow-overlap': true,
      'text-optional': false,
    },
    paint: {
      'text-color': '#171717',
      'text-halo-color': '#ffffff',
      'text-halo-width': 2,
    },
  })

  map.addSource('draft', {
    type: 'geojson',
    data: EMPTY_FEATURE_COLLECTION,
  })
  map.addLayer({
    id: 'draft-fill',
    type: 'fill',
    source: 'draft',
    filter: ['==', ['geometry-type'], 'Polygon'],
    paint: {
      'fill-color': ['coalesce', ['get', 'color'], '#171717'],
      'fill-opacity': 0.2,
    },
  })
  map.addLayer({
    id: 'draft-line',
    type: 'line',
    source: 'draft',
    filter: [
      'any',
      ['==', ['geometry-type'], 'LineString'],
      ['==', ['geometry-type'], 'Polygon'],
    ],
    paint: {
      'line-color': ['coalesce', ['get', 'color'], '#171717'],
      'line-width': 2,
      'line-dasharray': [2, 2],
    },
  })
  map.addLayer({
    id: 'draft-arrow-head',
    type: 'symbol',
    source: 'draft',
    filter: ['==', ['get', 'isArrowHead'], true],
    layout: {
      'icon-image': ARROW_HEAD_IMAGE_ID,
      'icon-size': 0.4,
      'icon-rotate': ['coalesce', ['get', 'bearing'], 0],
      'icon-rotation-alignment': 'map',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: {
      'icon-color': ['coalesce', ['get', 'color'], '#171717'],
      'icon-opacity': 0.85,
    },
  })
  map.addLayer({
    id: 'draft-point',
    type: 'circle',
    source: 'draft',
    filter: [
      'all',
      ['==', ['geometry-type'], 'Point'],
      ['!=', ['get', 'isArrowHead'], true],
    ],
    paint: {
      'circle-radius': 5,
      'circle-color': ['coalesce', ['get', 'color'], '#171717'],
    },
  })
}

export const PICK_LAYERS = [
  'sitac-text',
  'sitac-mark-icon',
  'sitac-point',
  'sitac-arrow-head',
  'sitac-line',
  'sitac-fill',
] as const
