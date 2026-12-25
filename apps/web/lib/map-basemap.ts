import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl'

export const EMPTY_FEATURE_COLLECTION: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [],
}

export const BASEMAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: [
        'https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
        'https://b.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://www.hotosm.org" target="_blank" rel="noopener">Humanitarian OpenStreetMap Team</a>',
    },
  },
  layers: [
    {
      id: 'osm',
      type: 'raster',
      source: 'osm',
      paint: {
        'raster-saturation-transition': { duration: 0 },
        'raster-brightness-max-transition': { duration: 0 },
      },
    },
  ],
}

export type BasemapTone = 'light' | 'dark'

const BASEMAP_TONES = {
  light: { saturation: -0.55, brightness: 1 },
  dark: { saturation: -0.5, brightness: 0.88 },
} as const

export function setBasemapTone(map: MapLibreMap, tone: BasemapTone): void {
  const { saturation, brightness } = BASEMAP_TONES[tone]
  map.setPaintProperty('osm', 'raster-saturation', saturation)
  map.setPaintProperty('osm', 'raster-brightness-max', brightness)
}

export function currentBasemapTone(): BasemapTone {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}
