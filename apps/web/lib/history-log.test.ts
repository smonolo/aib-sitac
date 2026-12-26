import { summarizeMarkEvents, type SitacEvent } from '@aib-sitac/core'
import { historyLog } from './history-log'
import { copyFor } from './i18n'

const base = { incidentId: 'i1', actorLabel: 'Anna Rossi' }

const events: SitacEvent[] = [
  {
    ...base,
    id: 'e1',
    ts: '2026-10-24T10:00:05.000Z',
    op: 'upsert_feature',
    payload: {
      featureId: 'f1',
      geometry: { type: 'Point', coordinates: [9.19, 45.46] },
      properties: {
        symbolId: 'note',
        geometryKind: 'text',
        label: 'Punto\nacqua',
        note: 'Solo mezzi\npiccoli',
      },
    },
  },
  {
    ...base,
    id: 'e2',
    ts: '2026-10-24T10:01:00.000Z',
    actorLabel: null,
    op: 'upsert_feature',
    payload: {
      featureId: 'f2',
      geometry: {
        type: 'LineString',
        coordinates: [
          [9, 45],
          [9.1, 45.1],
          [9.2, 45.2],
        ],
      },
      properties: { symbolId: 'arrow', geometryKind: 'arrow' },
    },
  },
  {
    ...base,
    id: 'e3',
    ts: '2026-10-26T10:00:00.000Z',
    op: 'delete_feature',
    payload: { featureId: 'f2' },
  },
]

function logFor(locale: 'it' | 'en') {
  const c = copyFor(locale)
  return historyLog(
    c,
    'Bosco Alto',
    summarizeMarkEvents(events, c.timelineUnknownMark, c.symbolLabel),
    '2026-12-26T12:00:00.000Z'
  )
}

describe('historyLog', () => {
  test('writes one line per change, with local time and offset', () => {
    expect(logFor('it')).toBe(
      [
        'AIB SITAC - Storico dei segni',
        'Versione di prova: non usarla per gestire emergenze reali.',
        '',
        'Intervento: Bosco Alto',
        'Esportato: 2026-12-26 13:00:00 +01:00',
        'Modifiche: 3',
        '',
        '#1 | 2026-10-24 12:00:05 +02:00 | Aggiunto | Testo: Punto acqua | 45.46000, 9.19000 | Anna Rossi | Nota: Solo mezzi piccoli',
        '#2 | 2026-10-24 12:01:00 +02:00 | Aggiunto | Freccia | 45.00000, 9.00000 → 45.20000, 9.20000',
        '#3 | 2026-10-26 11:00:00 +01:00 | Rimosso | Freccia | 45.00000, 9.00000 → 45.20000, 9.20000 | Anna Rossi',
        '',
      ].join('\n')
    )
  })

  test('follows the language of the app', () => {
    expect(logFor('en')).toContain('Incident: Bosco Alto')
    expect(logFor('en')).toContain('| Added | Arrow |')
  })
})
