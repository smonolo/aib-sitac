import type { MarkAction } from '@aib-sitac/core'
import { en } from './copy/en'
import { it } from './copy/it'
import { parseLocale, type Locale } from './locale'

type Widen<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]>
}

export type Copy = Widen<typeof it>

const COPY: Record<Locale, Copy> = { it, en }

export function copyFor(locale: Locale): Copy {
  return COPY[locale]
}

export function documentCopy(): Copy {
  return copyFor(parseLocale(document.documentElement.lang) ?? 'it')
}

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  let out = template
  for (const [key, value] of Object.entries(vars)) {
    out = out.replace(`{${key}}`, () => String(value))
  }
  return out
}

export function geometryKindLabel(
  copy: Copy,
  kind: 'point' | 'line' | 'arrow' | 'polygon' | 'text'
): string {
  if (kind === 'polygon') return copy.geomArea
  if (kind === 'arrow') return copy.geomArrow
  if (kind === 'line') return copy.geomLine
  if (kind === 'text') return copy.geomText
  return copy.geomPoint
}

export function drawHintForGeometry(
  copy: Copy,
  kind: 'point' | 'line' | 'arrow' | 'polygon' | 'text'
): string {
  if (kind === 'text') return copy.drawHintText
  if (kind === 'point') return copy.drawHintPoint
  if (kind === 'arrow') return copy.drawHintArrow
  if (kind === 'polygon') return copy.drawHintPolygon
  return copy.drawHintLine
}

export function formatPageOf(copy: Copy, page: number, total: number): string {
  return formatTemplate(copy.incidentsPageOf, { page, total })
}

export function actionLabels(c: Copy): Record<MarkAction, string> {
  return {
    add: c.timelineAdded,
    move: c.timelineMoved,
    edit: c.timelineEdited,
    remove: c.timelineRemoved,
  }
}
