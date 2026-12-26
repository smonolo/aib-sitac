import {
  ROME_TZ,
  ringCentroid,
  type LonLat,
  type MarkEventSummary,
  type SitacGeometry,
} from '@aib-sitac/core'
import { actionLabels, formatTemplate, type Copy } from './i18n'

const SEPARATOR = ' | '

function logTime(iso: string): string {
  return new Date(iso)
    .toLocaleString('sv-SE', {
      timeZone: ROME_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'longOffset',
    })
    .replace('GMT', '')
}

function singleLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function formatPoint([lng, lat]: LonLat): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`
}

function formatPosition(c: Copy, geometry: SitacGeometry): string {
  if (geometry.type === 'Point') return formatPoint(geometry.coordinates)
  if (geometry.type === 'LineString') {
    const [first, ...rest] = geometry.coordinates
    return [first, rest.at(-1)]
      .filter(point => point !== undefined)
      .map(formatPoint)
      .join(' → ')
  }
  return formatTemplate(c.historyCenter, {
    position: formatPoint(ringCentroid(geometry.coordinates[0] ?? [])),
  })
}

function formatMark(c: Copy, { symbolId, label }: MarkEventSummary): string {
  const symbol = symbolId ? c.symbolLabel[symbolId] : null
  return symbol && symbol !== label ? `${symbol}: ${label}` : label
}

export function historyLog(
  c: Copy,
  title: string,
  summaries: readonly MarkEventSummary[],
  exportedAt: string
): string {
  const actions = actionLabels(c)
  const lines = summaries.map((summary, index) =>
    [
      `#${index + 1}`,
      logTime(summary.ts),
      actions[summary.action],
      formatMark(c, summary),
      summary.geometry && formatPosition(c, summary.geometry),
      summary.actorLabel,
      summary.note && formatTemplate(c.historyNote, { note: summary.note }),
    ]
      .filter(field => field !== null)
      .map(singleLine)
      .join(SEPARATOR)
  )
  return [
    `${c.brand} - ${c.historyTitle}`,
    c.testNotice,
    '',
    formatTemplate(c.historyIncident, { title: singleLine(title) }),
    formatTemplate(c.historyExported, { date: logTime(exportedAt) }),
    formatTemplate(c.historyChanges, { count: summaries.length }),
    '',
    ...lines,
    '',
  ].join('\n')
}
