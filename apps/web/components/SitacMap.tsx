'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  MapMouseEvent,
  MapTouchEvent,
} from 'maplibre-gl'
import {
  SYMBOL_CATALOG,
  featuresToGeoJson,
  foldFeatures,
  geometriesBounds,
  getSymbol,
  isAnnotationSymbol,
  listMarkEvents,
  summarizeMarkEvents,
  translateGeometry,
  type LonLat,
  type SitacEvent,
  type SitacFeature,
  type SitacGeometry,
  type SitacIncident,
  type SymbolId,
} from '@aib-sitac/core'
import { AboutDialog } from '@/components/AboutDialog'
import { ActorDialog } from '@/components/ActorDialog'
import { DeleteMarkDialog } from '@/components/DeleteMarkDialog'
import { ExportDialog } from '@/components/ExportDialog'
import { BrandTitle } from '@/components/BrandTitle'
import { AppIcon } from '@/components/icons/app-icon'
import { MarkInfoDialog } from '@/components/MarkInfoDialog'
import { RoomSettingsDialog } from '@/components/RoomSettingsDialog'
import { TextMarkDialog } from '@/components/TextMarkDialog'
import { LanguageSelect } from '@/components/LanguageSelect'
import { ThemeSelect } from '@/components/ThemeSelect'
import { UnlockPassphraseDialog } from '@/components/UnlockPassphraseDialog'
import { useSession } from '@/components/SessionProvider'
import { Button, buttonVariants } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { Slider } from '@/components/ui/slider'
import { errorMessage, roomErrorMessage } from '@/lib/error-message'
import { downloadText } from '@/lib/download'
import { mapImageWithStrip } from '@/lib/export-image'
import { historyLog } from '@/lib/history-log'
import {
  appendEvent,
  eventsStreamUrl,
  isNotFoundError,
  isPassphraseError,
  listEvents,
} from '@/lib/api'
import {
  actionLabels,
  drawHintForGeometry,
  geometryKindLabel,
  type Copy,
} from '@/lib/i18n'
import { useCopy } from '@/components/LocaleProvider'
import { BASEMAP_STYLE, currentBasemapTone } from '@/lib/map-basemap'
import {
  draftToDisplayGeoJson,
  featuresToDisplayGeoJson,
} from '@/lib/map-display'
import { MarkIcon, markIconSize } from '@/components/MarkIcon'
import {
  addSitacSourcesAndLayers,
  highlightMark,
  setHighlightVisible,
  setMapTone,
} from '@/lib/map-layers'
import { featureIdsAt } from '@/lib/map-pick'
import { formatTs, readActor } from '@/lib/storage'
import {
  canBeginMove,
  canBeginTextEdit,
  canConfirmTextEdit,
  canDeleteSelected,
  canFinishDraw,
  canShowTextEditAction,
  isDoubleTap,
  textEditDraftFromFeature,
  textEditUpsertPayload,
} from '@/lib/mark-controls'
import { applyTextMarkLabel } from '@/lib/text-mark'
import {
  markScrubIndex,
  readTimelineStepParam,
  roomUrlWithTimelineStep,
  writeTimelineStepParam,
} from '@/lib/timeline-url'
import { cn } from '@/lib/utils'

const INITIAL_MARKS_VIEW = {
  padding: { top: 140, bottom: 100, left: 60, right: 60 },
  maxZoom: 15,
  animate: false,
}

const FLOATING_BAR_CLASS =
  'pointer-events-none absolute inset-x-0 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+2.75rem)] z-10 flex justify-center px-3 min-[440px]:bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+2rem)]'

type ActiveTool = 'select' | SymbolId
type DrawMode = 'idle' | 'drawing'
type PendingText = { coordinates: LonLat }

const ANNOTATION_SYMBOLS = SYMBOL_CATALOG.filter(s => isAnnotationSymbol(s.id))
const TACTICAL_SYMBOLS = SYMBOL_CATALOG.filter(s => !isAnnotationSymbol(s.id))

function primaryFontFamily(): string {
  const [first = ''] = getComputedStyle(document.body).fontFamily.split(',')
  return first.replace(/["']/g, '').trim()
}

function setMapLabels(map: MapLibreMap, c: Copy): void {
  map.getCanvas().setAttribute('aria-label', c.mapLabel)
  for (const [button, label] of [
    ['zoom-in', c.zoomIn],
    ['zoom-out', c.zoomOut],
    ['compass', c.resetNorth],
  ] as const) {
    const element = map
      .getContainer()
      .querySelector(`.maplibregl-ctrl-${button}`)
    element?.setAttribute('aria-label', label)
    element?.setAttribute('title', label)
  }
}

type Props = {
  incident: SitacIncident
  passphrase: string | null
  locked?: boolean
  unlockBusy?: boolean
  unlockError?: string | null
  onUnlock?: (passphrase: string) => void
  onIncidentChange?: (incident: SitacIncident) => void
  onPassphraseChange?: (passphrase: string | null) => void
  onAccessDenied?: () => void
  onRoomGone?: () => void
}

export function SitacMap({
  incident,
  passphrase,
  locked = false,
  unlockBusy = false,
  unlockError = null,
  onUnlock,
  onIncidentChange,
  onPassphraseChange,
  onAccessDenied,
  onRoomGone,
}: Props) {
  const c = useCopy()
  const router = useRouter()
  const onRoomGoneRef = useRef(onRoomGone)
  onRoomGoneRef.current = onRoomGone
  const onAccessDeniedRef = useRef(onAccessDenied)
  onAccessDeniedRef.current = onAccessDenied
  const latestPassphraseRef = useRef(passphrase)
  latestPassphraseRef.current = passphrase
  const passphraseChangingRef = useRef(false)
  const lockedRef = useRef(locked)
  lockedRef.current = locked
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const initialViewRef = useRef({
    lng: incident.centerLng,
    lat: incident.centerLat,
    zoom: Math.min(incident.zoom, 19),
  })
  const [events, setEvents] = useState<SitacEvent[]>([])
  const knownEventsRef = useRef(0)
  knownEventsRef.current = events.length
  const [scrubTs, setScrubTs] = useState<string | null>(null)
  const [tool, setTool] = useState<ActiveTool>('select')
  const [drawCoords, setDrawCoords] = useState<LonLat[]>([])
  const [drawMode, setDrawMode] = useState<DrawMode>('idle')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [mapReady, setMapReady] = useState(false)
  const [pendingText, setPendingText] = useState<PendingText | null>(null)
  const [editingText, setEditingText] = useState(false)
  const [textDraft, setTextDraft] = useState('')
  const [textError, setTextError] = useState<string | null>(null)
  const [textEditBusy, setTextEditBusy] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [actorOpen, setActorOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)
  const [markInfoOpen, setMarkInfoOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [moveMode, setMoveMode] = useState(false)
  const [moveDelta, setMoveDelta] = useState<LonLat | null>(null)
  const [moveBusy, setMoveBusy] = useState(false)
  const [moveOverride, setMoveOverride] = useState<{
    featureId: string
    geometry: SitacGeometry
  } | null>(null)
  const [eventsReady, setEventsReady] = useState(false)
  const [guestName, setGuestName] = useState('')
  const { account } = useSession()
  const accountRef = useRef(account)
  accountRef.current = account
  const [menuOpen, setMenuOpen] = useState(false)
  const menuCloseRef = useRef<HTMLButtonElement>(null)
  const menuOpenRef = useRef<HTMLButtonElement>(null)
  const actorWaitersRef = useRef<Array<(name: string | null) => void>>([])
  const urlStepAppliedRef = useRef(false)
  const initialMarksFramedRef = useRef(false)
  const moveOriginRef = useRef<LonLat | null>(null)
  const moveDragBaseRef = useRef<LonLat>([0, 0])
  const moveDeltaRef = useRef<LonLat | null>(null)
  const moveDraggingRef = useRef(false)
  const moveBusyRef = useRef(false)
  const lastTapRef = useRef<Parameters<typeof isDoubleTap>[0]>(null)
  const selectedFeatureRef = useRef<SitacFeature | null>(null)

  const selectMode = tool === 'select'
  const symbol = selectMode ? null : (getSymbol(tool) ?? null)
  const live = scrubTs === null
  const features = useMemo(
    () => foldFeatures(events, scrubTs),
    [events, scrubTs]
  )
  moveDeltaRef.current = moveDelta
  const displayFeatures = useMemo(() => {
    let next = features
    if (moveOverride) {
      next = next.map(feature =>
        feature.id === moveOverride.featureId
          ? { ...feature, geometry: moveOverride.geometry }
          : feature
      )
    }
    if (moveMode && selectedId && moveDelta) {
      const [dLng, dLat] = moveDelta
      if (dLng !== 0 || dLat !== 0) {
        next = next.map(feature =>
          feature.id === selectedId
            ? {
                ...feature,
                geometry: translateGeometry(feature.geometry, dLng, dLat),
              }
            : feature
        )
      }
    }
    return next
  }, [features, moveDelta, moveMode, moveOverride, selectedId])
  const displayGeoJson = useMemo(
    () => featuresToDisplayGeoJson(displayFeatures),
    [displayFeatures]
  )
  const markEvents = useMemo(() => listMarkEvents(events), [events])
  const markSummaries = useMemo(
    () => summarizeMarkEvents(markEvents, c.timelineUnknownMark, c.symbolLabel),
    [markEvents, c.timelineUnknownMark, c.symbolLabel]
  )
  const scrubIndex = useMemo(
    () => markScrubIndex(markEvents, scrubTs),
    [markEvents, scrubTs]
  )

  const showError = useCallback((message: string) => {
    setError(message)
    setMenuOpen(false)
  }, [])

  const goToMarkStep = useCallback(
    (idx: number) => {
      if (markEvents.length === 0) {
        setScrubTs(null)
        writeTimelineStepParam(null)
        return
      }
      const clamped = Math.max(0, Math.min(idx, markEvents.length - 1))
      if (clamped >= markEvents.length - 1) {
        setScrubTs(null)
        writeTimelineStepParam(null)
        return
      }
      setScrubTs(markEvents[clamped]!.ts)
      writeTimelineStepParam(clamped + 1)
    },
    [markEvents]
  )

  const refresh = useCallback(async () => {
    if (lockedRef.current) return
    const known = knownEventsRef.current
    const list = await listEvents(incident.id, passphrase, known)
    if (lockedRef.current) return
    if (known === 0 || list.length > 0) setEvents(list)
    setEventsReady(true)
  }, [incident.id, passphrase])

  const isAccessLost = useCallback(
    (err: unknown) =>
      isPassphraseError(err) &&
      !passphraseChangingRef.current &&
      latestPassphraseRef.current === passphrase,
    [passphrase]
  )

  useEffect(() => {
    setGuestName(readActor())
  }, [])

  useEffect(() => {
    if (locked) {
      initialMarksFramedRef.current = false
      setEvents([])
      setEventsReady(false)
      urlStepAppliedRef.current = false
      setScrubTs(null)
      setSelectedId(null)
      setError(null)
      setDrawCoords([])
      setDrawMode('idle')
      setPendingText(null)
      setTextDraft('')
      setTool('select')
      moveDraggingRef.current = false
      moveOriginRef.current = null
      moveDragBaseRef.current = [0, 0]
      moveDeltaRef.current = null
      moveBusyRef.current = false
      setMoveMode(false)
      setMoveDelta(null)
      setMoveBusy(false)
      setMoveOverride(null)
      setSettingsOpen(false)
      setExportOpen(false)
      setMarkInfoOpen(false)
      setDeleteConfirmOpen(false)
      return
    }
    setEventsReady(false)
    urlStepAppliedRef.current = false
    setScrubTs(null)
    refresh().catch(err => {
      if (isPassphraseError(err)) {
        if (isAccessLost(err)) onAccessDeniedRef.current?.()
        return
      }
      showError(roomErrorMessage(err))
    })
  }, [isAccessLost, locked, refresh, showError])

  useEffect(() => {
    if (locked || !eventsReady || urlStepAppliedRef.current) return
    urlStepAppliedRef.current = true
    const step = readTimelineStepParam()
    if (step == null || markEvents.length === 0) return
    goToMarkStep(step - 1)
  }, [eventsReady, goToMarkStep, locked, markEvents.length])

  useEffect(() => {
    if (locked) return
    if (passphrase) {
      const poll = () => {
        if (lockedRef.current || document.hidden) return
        refresh().catch(err => {
          if (isAccessLost(err)) onAccessDeniedRef.current?.()
          else if (isNotFoundError(err)) onRoomGoneRef.current?.()
        })
      }
      const id = window.setInterval(poll, 4000)
      document.addEventListener('visibilitychange', poll)
      return () => {
        window.clearInterval(id)
        document.removeEventListener('visibilitychange', poll)
      }
    }
    let stopped = false
    const es = new EventSource(eventsStreamUrl(incident.id))
    es.onmessage = msg => {
      if (lockedRef.current || stopped) return
      try {
        const event = JSON.parse(msg.data) as SitacEvent
        setEvents(prev =>
          prev.some(e => e.id === event.id) ? prev : [...prev, event]
        )
      } catch {}
    }
    const resync = () => {
      if (stopped || lockedRef.current) return
      void refresh().catch(err => {
        if (stopped) return
        const gone = isNotFoundError(err)
        if (!gone && !isAccessLost(err)) return
        stopped = true
        es.close()
        if (gone) onRoomGoneRef.current?.()
        else onAccessDeniedRef.current?.()
      })
    }
    es.onopen = resync
    es.onerror = resync
    return () => {
      stopped = true
      es.close()
    }
  }, [incident.id, isAccessLost, locked, passphrase, refresh])

  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return

    let cancelled = false
    let map: MapLibreMap | null = null
    let resizeObserver: ResizeObserver | null = null
    const view = initialViewRef.current

    void (async () => {
      type MaplibreGl = typeof import('maplibre-gl')
      const mod = (await import('maplibre-gl')) as MaplibreGl & {
        default?: MaplibreGl
      }
      const maplibregl: MaplibreGl = mod.default ?? mod
      if (cancelled || !containerRef.current) return

      const instance = new maplibregl.Map({
        container: containerRef.current,
        style: BASEMAP_STYLE,
        center: [view.lng, view.lat],
        zoom: view.zoom,
        maxZoom: 22,
        attributionControl: { compact: false },
        canvasContextAttributes: { preserveDrawingBuffer: true },
      })
      map = instance
      instance.addControl(
        new maplibregl.NavigationControl({ showCompass: true }),
        'top-right'
      )
      mapRef.current = instance
      setMapReady(false)

      const resize = () => {
        instance.resize()
      }
      requestAnimationFrame(resize)
      resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(el)

      instance.on('load', () => {
        void (async () => {
          instance.resize()
          await addSitacSourcesAndLayers(instance, primaryFontFamily())
          if (cancelled) return
          setMapReady(true)
        })()
      })
    })()

    return () => {
      cancelled = true
      resizeObserver?.disconnect()
      map?.remove()
      mapRef.current = null
      setMapReady(false)
      if (containerRef.current) containerRef.current.innerHTML = ''
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (mapReady && map) setMapLabels(map, c)
  }, [c, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map) return
    map.jumpTo({
      center: [incident.centerLng, incident.centerLat],
      zoom: Math.min(incident.zoom, 19),
    })
  }, [incident.centerLat, incident.centerLng, incident.zoom, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (locked || !eventsReady || !mapReady || !map) return
    if (initialMarksFramedRef.current) return
    initialMarksFramedRef.current = true
    const step = readTimelineStepParam()
    const untilTs = step == null ? null : markEvents[step - 1]?.ts
    const bounds = geometriesBounds(
      foldFeatures(markEvents, untilTs).map(feature => feature.geometry)
    )
    if (bounds) map.fitBounds(bounds, INITIAL_MARKS_VIEW)
  }, [eventsReady, locked, mapReady, markEvents])

  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map || !map.getSource('sitac')) return
    ;(map.getSource('sitac') as GeoJSONSource).setData(displayGeoJson)
  }, [displayGeoJson, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (mapReady && map) highlightMark(map, live ? selectedId : null)
  }, [live, mapReady, selectedId])

  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map) return
    const applyTone = () => setMapTone(map, currentBasemapTone())
    applyTone()
    const observer = new MutationObserver(applyTone)
    observer.observe(document.documentElement, { attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map || !map.getSource('draft')) return
    const kind =
      symbol?.geometry === 'arrow' ||
      symbol?.geometry === 'line' ||
      symbol?.geometry === 'polygon'
        ? symbol.geometry
        : null
    ;(map.getSource('draft') as GeoJSONSource).setData(
      draftToDisplayGeoJson(drawCoords, kind, symbol?.color)
    )
  }, [drawCoords, mapReady, symbol])

  const resolveActorLabel = useCallback(async (): Promise<string | null> => {
    const existing = accountRef.current
      ? accountRef.current.fullName
      : readActor().trim()
    if (existing) return existing
    setActorOpen(true)
    return await new Promise<string | null>(resolve => {
      actorWaitersRef.current.push(resolve)
    })
  }, [])

  const settleActorWaiters = useCallback((name: string | null) => {
    const waiters = actorWaitersRef.current
    actorWaitersRef.current = []
    for (const resolve of waiters) resolve(name)
  }, [])

  const pushEvent = useCallback(
    async (op: SitacEvent['op'], payload: SitacEvent['payload']) => {
      if (lockedRef.current) return null
      setError(null)
      const actor = await resolveActorLabel()
      if (!actor || lockedRef.current) {
        if (!actor) showError(c.actorRequired)
        return null
      }
      const event = await appendEvent(
        incident.id,
        { op, payload, actorLabel: actor },
        passphrase
      )
      if (lockedRef.current) return null
      setEvents(prev =>
        prev.some(e => e.id === event.id) ? prev : [...prev, event]
      )
      setScrubTs(null)
      writeTimelineStepParam(null)
      return event
    },
    [c.actorRequired, incident.id, passphrase, resolveActorLabel, showError]
  )

  const commitGeometry = useCallback(
    async (geometry: SitacGeometry, text?: string): Promise<boolean> => {
      if (!symbol) return false
      const featureId = crypto.randomUUID()
      const event = await pushEvent('upsert_feature', {
        featureId,
        geometry,
        properties: applyTextMarkLabel(
          {
            symbolId: symbol.id,
            geometryKind: symbol.geometry,
            color: symbol.color,
          },
          text ?? ''
        ),
      })
      if (!event) return false
      setDrawCoords([])
      setDrawMode('idle')
      return true
    },
    [pushEvent, symbol]
  )

  const saveErrorMessage = useCallback(
    (err: unknown) => `${c.markNotSaved} ${roomErrorMessage(err)}`,
    [c.markNotSaved]
  )

  const canFinish =
    symbol != null && canFinishDraw(symbol.geometry, drawCoords.length)

  const finishDraw = useCallback(async () => {
    if (!symbol || !canFinish) return
    const geometry: SitacGeometry =
      symbol.geometry === 'polygon'
        ? {
            type: 'Polygon',
            coordinates: [[...drawCoords, drawCoords[0]!]],
          }
        : { type: 'LineString', coordinates: drawCoords }
    try {
      await commitGeometry(geometry)
    } catch (err) {
      showError(saveErrorMessage(err))
    }
  }, [
    canFinish,
    commitGeometry,
    drawCoords,
    saveErrorMessage,
    showError,
    symbol,
  ])

  const cancelTextEdit = useCallback(() => {
    if (textEditBusy) return
    setEditingText(false)
    setTextDraft('')
    setTextError(null)
  }, [textEditBusy])

  const cancelDraw = useCallback(() => {
    setDrawCoords([])
    setDrawMode('idle')
    setPendingText(null)
    setEditingText(false)
    setTextDraft('')
    setTextError(null)
    lastTapRef.current = null
  }, [])

  const undoLastPoint = useCallback(() => {
    lastTapRef.current = null
    const remaining = drawCoords.slice(0, -1)
    setDrawCoords(remaining)
    if (remaining.length === 0) setDrawMode('idle')
  }, [drawCoords])

  const cancelMove = useCallback(() => {
    moveDraggingRef.current = false
    moveOriginRef.current = null
    moveDragBaseRef.current = [0, 0]
    moveDeltaRef.current = null
    moveBusyRef.current = false
    setMoveMode(false)
    setMoveDelta(null)
    setMoveBusy(false)
    setMoveOverride(null)
  }, [])

  const selectSelectTool = () => {
    if (locked) return
    setTool('select')
    cancelDraw()
    cancelMove()
    setMenuOpen(false)
  }

  const selectSymbolTool = (id: SymbolId) => {
    if (locked) return
    setTool(id)
    setSelectedId(null)
    cancelDraw()
    cancelMove()
    setMenuOpen(false)
  }

  const confirmTextMark = async () => {
    const label = textDraft.trim()
    if (!pendingText || !label) return
    const retry = (message: string) => {
      setError(null)
      setTextError(message)
      setPendingText(pendingText)
    }
    setPendingText(null)
    setTextError(null)
    try {
      const saved = await commitGeometry(
        { type: 'Point', coordinates: pendingText.coordinates },
        label
      )
      if (saved) setTextDraft('')
      else retry(c.actorRequired)
    } catch (err) {
      retry(saveErrorMessage(err))
    }
  }

  const beginTextEdit = () => {
    const feature = selectedFeatureRef.current
    if (
      !feature ||
      !canBeginTextEdit({
        locked,
        live,
        moveMode,
        textEditBusy,
        feature,
      })
    ) {
      return
    }
    setMarkInfoOpen(false)
    setDeleteConfirmOpen(false)
    setTextDraft(textEditDraftFromFeature(feature))
    setEditingText(true)
  }

  const confirmTextEdit = async () => {
    const feature = selectedFeatureRef.current
    if (
      !feature ||
      !canConfirmTextEdit({ textEditBusy, draft: textDraft, feature })
    ) {
      return
    }
    const payload = textEditUpsertPayload(feature, textDraft)
    if (!payload) return
    const retry = (message: string) => {
      setError(null)
      setTextError(message)
      setEditingText(true)
    }
    setTextEditBusy(true)
    setEditingText(false)
    setTextError(null)
    try {
      const event = await pushEvent('upsert_feature', payload)
      if (event) setTextDraft('')
      else retry(c.actorRequired)
    } catch (err) {
      retry(saveErrorMessage(err))
    } finally {
      setTextEditBusy(false)
    }
  }

  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map) return

    const onClick = (e: MapMouseEvent) => {
      if (
        locked ||
        !live ||
        pendingText ||
        editingText ||
        moveMode ||
        moveDraggingRef.current
      ) {
        return
      }

      if (selectMode || !symbol) {
        setSelectedId(featureIdsAt(map, e.point)[0] ?? null)
        return
      }

      setSelectedId(null)
      const lngLat: LonLat = [e.lngLat.lng, e.lngLat.lat]

      if (symbol.geometry === 'text') {
        setTextDraft('')
        setPendingText({ coordinates: lngLat })
        return
      }

      if (symbol.geometry === 'point') {
        void commitGeometry({ type: 'Point', coordinates: lngLat }).catch(err =>
          showError(saveErrorMessage(err))
        )
        return
      }

      const tap = { time: e.originalEvent.timeStamp, ...e.point }
      const closesDrawing = isDoubleTap(lastTapRef.current, tap)
      lastTapRef.current = tap
      if (closesDrawing) {
        void finishDraw()
        return
      }
      setDrawMode('drawing')
      setDrawCoords(prev => [...prev, lngLat])
    }

    map.on('click', onClick)

    return () => {
      map.off('click', onClick)
    }
  }, [
    commitGeometry,
    editingText,
    finishDraw,
    live,
    locked,
    mapReady,
    moveMode,
    pendingText,
    saveErrorMessage,
    selectMode,
    showError,
    symbol,
  ])

  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map || selectMode) return
    map.doubleClickZoom.disable()
    return () => {
      map.doubleClickZoom.enable()
    }
  }, [mapReady, selectMode])

  const deleteSelected = async () => {
    if (
      !selectedId ||
      !canDeleteSelected({
        locked,
        live,
        selectedId,
        deleteBusy,
        moveMode,
      })
    ) {
      return
    }
    const featureId = selectedId
    setDeleteBusy(true)
    setDeleteConfirmOpen(false)
    try {
      const event = await pushEvent('delete_feature', { featureId })
      if (event) setSelectedId(null)
    } catch (err) {
      showError(`${c.markNotDeleted} ${roomErrorMessage(err)}`)
    } finally {
      setDeleteBusy(false)
    }
  }

  const finishMove = useCallback(async () => {
    const feature = selectedFeatureRef.current
    const delta = moveDeltaRef.current
    if (!feature || moveBusyRef.current) return
    if (!delta || (Math.abs(delta[0]) < 1e-10 && Math.abs(delta[1]) < 1e-10)) {
      cancelMove()
      return
    }
    const geometry = translateGeometry(feature.geometry, delta[0], delta[1])
    moveBusyRef.current = true
    moveDraggingRef.current = false
    moveOriginRef.current = null
    moveDragBaseRef.current = [0, 0]
    moveDeltaRef.current = null
    setMoveBusy(true)
    setMoveOverride({ featureId: feature.id, geometry })
    setMoveMode(false)
    setMoveDelta(null)
    try {
      const event = await pushEvent('upsert_feature', {
        featureId: feature.id,
        geometry,
        properties: { ...feature.properties },
      })
      if (!event) {
        setMoveOverride(null)
        return
      }
    } catch (err) {
      setMoveOverride(null)
      showError(saveErrorMessage(err))
    } finally {
      moveBusyRef.current = false
      setMoveBusy(false)
      setMoveOverride(null)
    }
  }, [cancelMove, pushEvent, saveErrorMessage, showError])

  useEffect(() => {
    if (moveMode && live && selectedId && selectMode) return
    if (moveMode) cancelMove()
  }, [cancelMove, live, moveMode, selectMode, selectedId])

  useEffect(() => {
    if (editingText && live && selectedId && selectMode) return
    if (editingText) cancelTextEdit()
  }, [cancelTextEdit, editingText, live, selectMode, selectedId])

  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map) return

    if (!moveMode) return
    map.getCanvas().style.cursor = 'grab'

    const startDrag = (e: MapMouseEvent | MapTouchEvent) => {
      if (!selectedId || moveBusyRef.current) return
      if (!featureIdsAt(map, e.point).includes(selectedId)) return
      e.preventDefault()
      moveDraggingRef.current = true
      moveDragBaseRef.current = moveDeltaRef.current ?? [0, 0]
      moveOriginRef.current = [e.lngLat.lng, e.lngLat.lat]
      map.getCanvas().style.cursor = 'grabbing'
    }

    const drag = (e: MapMouseEvent | MapTouchEvent) => {
      if (!moveDraggingRef.current || !moveOriginRef.current) return
      const [originLng, originLat] = moveOriginRef.current
      const [baseLng, baseLat] = moveDragBaseRef.current
      setMoveDelta([
        baseLng + (e.lngLat.lng - originLng),
        baseLat + (e.lngLat.lat - originLat),
      ])
    }

    const endDrag = () => {
      if (!moveDraggingRef.current) return
      moveDraggingRef.current = false
      moveOriginRef.current = null
      map.getCanvas().style.cursor = 'grab'
    }

    const startTouchDrag = (e: MapTouchEvent) => {
      if (e.points.length > 1) endDrag()
      else startDrag(e)
    }

    map.on('mousedown', startDrag)
    map.on('mousemove', drag)
    map.on('mouseup', endDrag)
    map.on('touchstart', startTouchDrag)
    map.on('touchmove', drag)
    map.on('touchend', endDrag)
    map.on('touchcancel', endDrag)
    window.addEventListener('mouseup', endDrag)

    return () => {
      map.off('mousedown', startDrag)
      map.off('mousemove', drag)
      map.off('mouseup', endDrag)
      map.off('touchstart', startTouchDrag)
      map.off('touchmove', drag)
      map.off('touchend', endDrag)
      map.off('touchcancel', endDrag)
      window.removeEventListener('mouseup', endDrag)
      map.getCanvas().style.cursor = ''
    }
  }, [mapReady, moveMode, selectedId])

  const exportGeoJson = () => {
    downloadText(
      `sitac-${incident.id}.geojson`,
      JSON.stringify(featuresToGeoJson(features), null, 2),
      'application/geo+json'
    )
    setExportOpen(false)
  }

  const exportHistory = () => {
    downloadText(
      `sitac-${incident.id}-log.txt`,
      historyLog(c, incident.title, markSummaries, new Date().toISOString()),
      'text/plain;charset=utf-8'
    )
    setExportOpen(false)
  }

  const exportPng = async () => {
    const map = mapRef.current
    if (!map || exportBusy) return
    setExportBusy(true)
    try {
      setHighlightVisible(map, false)
      setMapTone(map, 'light')
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          reject(new Error('PNG export timed out'))
        }, 8000)
        map.once('render', () => {
          window.clearTimeout(timeout)
          try {
            resolve(
              mapImageWithStrip(map.getCanvas(), {
                notice: c.testNoticeShort,
                credit: c.mapCredit,
                pixelRatio: map.getPixelRatio(),
                fontFamily: getComputedStyle(document.body).fontFamily,
              })
            )
          } catch (err) {
            reject(err)
          }
        })
        map.triggerRepaint()
      })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `sitac-${incident.id}.png`
      a.click()
    } catch (err) {
      showError(errorMessage(err))
    } finally {
      setHighlightVisible(map, true)
      setMapTone(map, currentBasemapTone())
      setExportOpen(false)
      setExportBusy(false)
    }
  }

  const copyLink = async () => {
    const step = live || markEvents.length === 0 ? null : scrubIndex + 1
    const url = roomUrlWithTimelineStep(window.location.href, step)
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      showError(c.copyFailed)
      return
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  const selectedFeature = useMemo(
    () => (selectedId ? features.find(f => f.id === selectedId) : null),
    [features, selectedId]
  )
  selectedFeatureRef.current = selectedFeature ?? null
  const selectedSymbol = selectedFeature
    ? (getSymbol(selectedFeature.properties.symbolId) ?? null)
    : null

  const currentMarkSummary = markSummaries[scrubIndex] ?? null
  const drawing = drawMode === 'drawing' && !selectMode

  const markInfo = useMemo((): {
    symbolId?: SymbolId
    icon?: React.ReactNode
    title: string
    kindLabel?: string
    purpose: string
    howTo: string
  } | null => {
    if (symbol) {
      return {
        symbolId: symbol.id,
        title: c.symbolLabel[symbol.id],
        kindLabel: geometryKindLabel(c, symbol.geometry),
        purpose: c.symbolPurpose[symbol.id],
        howTo: drawHintForGeometry(c, symbol.geometry),
      }
    }
    if (selectMode && selectedSymbol && selectedFeature) {
      const label =
        selectedFeature.properties.label?.trim() ||
        c.symbolLabel[selectedSymbol.id]
      return {
        symbolId: selectedSymbol.id,
        title: label,
        kindLabel: geometryKindLabel(
          c,
          selectedFeature.properties.geometryKind
        ),
        purpose: c.symbolPurpose[selectedSymbol.id],
        howTo: moveMode ? c.moveHint : c.selectedMarkHow,
      }
    }
    if (selectMode) {
      return {
        icon: <AppIcon name="cursor" size={20} />,
        title: c.selectTool,
        purpose: c.selectToolPurpose,
        howTo: c.selectToolHow,
      }
    }
    return null
  }, [c, moveMode, selectMode, selectedFeature, selectedSymbol, symbol])

  useEffect(() => {
    setMarkInfoOpen(false)
    setDeleteConfirmOpen(false)
    setEditingText(false)
    setTextDraft('')
  }, [tool, selectedId, drawMode, moveMode])

  const dialogOpen =
    locked ||
    settingsOpen ||
    actorOpen ||
    aboutOpen ||
    exportOpen ||
    markInfoOpen ||
    deleteConfirmOpen ||
    editingText ||
    pendingText != null

  useEffect(() => {
    if (dialogOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (e.target instanceof Element && e.target.closest('[role="menu"]')) {
        return
      }
      if (menuOpen) setMenuOpen(false)
      else if (moveMode) cancelMove()
      else if (drawing) cancelDraw()
      else setSelectedId(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [cancelDraw, cancelMove, dialogOpen, drawing, menuOpen, moveMode])

  useEffect(() => {
    if (!menuOpen) return
    const opener = menuOpenRef.current
    menuCloseRef.current?.focus()
    return () => opener?.focus()
  }, [menuOpen])

  const showMarkControls =
    !locked &&
    live &&
    (markInfo != null ||
      drawing ||
      moveMode ||
      (selectMode && selectedId != null))

  return (
    <div className="relative flex min-h-0 flex-1 bg-aib-canvas text-aib-fg md:gap-3 md:p-3 dark:bg-aib-canvas-inverse dark:text-aib-fg-inverse">
      {menuOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          aria-label={c.menuClose}
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside
        id="sitac-room-menu"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[min(100%,20rem)] max-w-full flex-col overflow-hidden bg-aib-surface shadow-lg duration-200 ease-out md:relative md:inset-auto md:z-auto md:w-64 md:max-w-none md:translate-x-0 md:rounded-aib md:shadow-lg lg:w-72 dark:bg-aib-surface-dark short:overflow-y-auto',
          menuOpen
            ? 'translate-x-0 transition-[translate]'
            : '-translate-x-full transition-[translate,visibility] max-md:invisible md:translate-x-0'
        )}
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
        aria-label={c.roomInfo}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-aib-border p-3 dark:border-aib-border-dark">
          <Link
            href="/"
            className="flex min-h-9 min-w-0 flex-1 items-center rounded-aib-sm px-1 pointer-coarse:min-h-11"
            aria-label={c.homeAria}
          >
            <BrandTitle />
          </Link>
          <IconButton
            ref={menuCloseRef}
            className="md:hidden"
            aria-label={c.menuClose}
            onClick={() => setMenuOpen(false)}
          >
            <AppIcon name="close" size={20} />
          </IconButton>
        </div>

        <section
          className="shrink-0 space-y-2 border-b border-aib-border p-3 dark:border-aib-border-dark"
          aria-label={c.roomInfo}
        >
          <div className="flex items-center gap-2">
            <h1 className="line-clamp-2 min-w-0 flex-1 text-[0.9375rem] leading-snug font-semibold wrap-anywhere text-aib-fg dark:text-aib-fg-inverse">
              {incident.title}
            </h1>
            {incident.hasPassphrase ? (
              <span
                className="inline-flex text-aib-muted dark:text-aib-muted-dark"
                role="img"
                aria-label={c.roomPassProtected}
              >
                <AppIcon name="lock" size={14} />
              </span>
            ) : null}
          </div>
        </section>

        <div className="min-h-0 flex-1 overflow-hidden p-3 short:flex-none">
          <div
            className="aib-scroll-hint flex max-h-full flex-col overflow-y-auto overscroll-contain rounded-aib-sm"
            role="group"
            aria-label={c.palette}
          >
            <div className="flex flex-col gap-0.5 p-1.5">
              <button
                type="button"
                aria-pressed={selectMode}
                disabled={locked || !live}
                onClick={selectSelectTool}
                className={cn(
                  'aib-tool-btn w-full',
                  selectMode ? 'aib-tool-btn-active' : 'aib-tool-btn-idle'
                )}
              >
                <AppIcon name="cursor" size={18} />
                <span className="min-w-0 flex-1 truncate">{c.selectTool}</span>
              </button>
            </div>
            <div className="flex flex-col gap-0.5 border-t border-aib-border p-1.5 dark:border-aib-border-dark">
              {ANNOTATION_SYMBOLS.map(s => (
                <SymbolToolButton
                  key={s.id}
                  symbol={s}
                  label={c.symbolLabel[s.id]}
                  active={tool === s.id}
                  disabled={locked || !live}
                  onSelect={selectSymbolTool}
                />
              ))}
            </div>
            <div className="flex flex-col gap-0.5 border-t border-aib-border p-1.5 dark:border-aib-border-dark">
              {TACTICAL_SYMBOLS.map(s => (
                <SymbolToolButton
                  key={s.id}
                  symbol={s}
                  label={c.symbolLabel[s.id]}
                  active={tool === s.id}
                  disabled={locked || !live}
                  onSelect={selectSymbolTool}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col">
          <div className="grid grid-cols-2 gap-0.5 border-t border-aib-border p-3 dark:border-aib-border-dark">
            <Button
              variant="quiet"
              size="sm"
              className="w-full gap-2 px-2"
              disabled={locked || !live}
              onClick={() => setSettingsOpen(true)}
            >
              <AppIcon name="settings" size={16} />
              {c.roomSettingsOpen}
            </Button>
            <Button
              variant="quiet"
              size="sm"
              className="w-full gap-2 px-2"
              onClick={() => void copyLink()}
            >
              <AppIcon name="link" size={16} />
              {copied ? c.copied : c.shareLink}
            </Button>
            <Button
              variant="quiet"
              size="sm"
              className="w-full gap-2 px-2"
              disabled={locked}
              onClick={() => setExportOpen(true)}
            >
              <AppIcon name="download" size={16} />
              {c.exportOpen}
            </Button>
            <Button
              variant="quiet"
              size="sm"
              className="w-full gap-2 px-2"
              onClick={() => setAboutOpen(true)}
            >
              <AppIcon name="help" size={16} />
              {c.aboutOpen}
            </Button>
          </div>
          <div className="flex items-center gap-2 border-t border-aib-border p-3 dark:border-aib-border-dark">
            {account?.fullName ? (
              <Link
                href="/account"
                className={cn(
                  buttonVariants({ variant: 'quiet', size: 'sm' }),
                  'min-w-0 flex-1 gap-2.5'
                )}
              >
                <AppIcon name="user" size={16} />
                <span className="min-w-0 truncate">{account.fullName}</span>
              </Link>
            ) : (
              <Button
                variant="quiet"
                size="sm"
                className="min-w-0 flex-1 gap-2.5"
                onClick={() => setActorOpen(true)}
              >
                <AppIcon name="user" size={16} />
                <span className="min-w-0 truncate">
                  {(!account && guestName) || c.actorDialogTitle}
                </span>
              </Button>
            )}
            <div
              role="group"
              aria-label={c.preferences}
              className="flex shrink-0 items-center"
            >
              <LanguageSelect compact />
              <ThemeSelect />
            </div>
          </div>
        </div>
      </aside>

      <div className="relative min-h-0 min-w-0 flex-1">
        <div className="relative h-full min-h-0 w-full overflow-hidden bg-aib-canvas md:rounded-aib md:border md:border-aib-border md:shadow-lg dark:bg-aib-canvas-inverse md:dark:border-aib-border-dark">
          <div
            ref={containerRef}
            className="absolute inset-0 h-full w-full [&_.maplibregl-map]:h-full [&_.maplibregl-map]:w-full"
          />

          <Button
            ref={menuOpenRef}
            type="button"
            variant="secondary"
            size="sm"
            className={cn(
              'absolute top-[max(0.75rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] z-20 size-11 rounded-aib p-0 shadow-lg md:hidden [&_svg]:size-5',
              menuOpen && 'invisible'
            )}
            aria-label={c.menuOpen}
            aria-expanded={menuOpen}
            aria-controls="sitac-room-menu"
            onClick={() => setMenuOpen(true)}
          >
            <AppIcon name="menu" size={20} />
          </Button>

          <div className="@container pointer-events-none absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] left-[calc(max(0.75rem,env(safe-area-inset-left))+3.25rem)] z-10 flex flex-col items-center gap-1.5 md:inset-x-16">
            <div
              className="pointer-events-auto flex w-full max-w-3xl min-w-0 flex-col gap-1 overflow-hidden rounded-aib border border-aib-border bg-aib-surface px-2.5 py-1.5 shadow-lg @min-[40rem]:flex-row @min-[40rem]:items-center @min-[40rem]:gap-2 dark:border-aib-border-dark dark:bg-aib-surface-dark"
              role="region"
              aria-label={c.timeline}
            >
              <div className="flex min-w-0 items-center">
                <button
                  type="button"
                  disabled={
                    locked || markEvents.length === 0 || scrubIndex <= 0
                  }
                  aria-label={c.firstStep}
                  onClick={() => goToMarkStep(0)}
                  className="aib-step-btn"
                >
                  <AppIcon name="chevronsLeft" size={16} />
                </button>
                <button
                  type="button"
                  disabled={
                    locked || markEvents.length === 0 || scrubIndex <= 0
                  }
                  aria-label={c.prevStep}
                  onClick={() => goToMarkStep(scrubIndex - 1)}
                  className="aib-step-btn"
                >
                  <AppIcon name="chevronLeft" size={16} />
                </button>
                <Slider
                  className="mx-2 min-w-0 flex-1 @min-[40rem]:w-44 @min-[40rem]:flex-none"
                  aria-label={c.timeline}
                  aria-valuetext={
                    currentMarkSummary
                      ? `${scrubIndex + 1}/${markEvents.length} · ${currentMarkSummary.label}`
                      : c.noEvents
                  }
                  min={0}
                  max={Math.max(markEvents.length - 1, 1)}
                  value={[scrubIndex]}
                  disabled={locked || markEvents.length <= 1}
                  onValueChange={values => {
                    const list = Array.isArray(values) ? values : [values]
                    goToMarkStep(Number(list[0] ?? 0))
                  }}
                />
                <button
                  type="button"
                  disabled={
                    locked ||
                    markEvents.length === 0 ||
                    scrubIndex >= markEvents.length - 1
                  }
                  aria-label={c.nextStep}
                  onClick={() => goToMarkStep(scrubIndex + 1)}
                  className="aib-step-btn"
                >
                  <AppIcon name="chevronRight" size={16} />
                </button>
                <button
                  type="button"
                  disabled={
                    locked ||
                    markEvents.length === 0 ||
                    scrubIndex >= markEvents.length - 1
                  }
                  aria-label={c.lastStep}
                  onClick={() => goToMarkStep(markEvents.length - 1)}
                  className="aib-step-btn"
                >
                  <AppIcon name="chevronsRight" size={16} />
                </button>
              </div>
              <div
                className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden border-t border-aib-border py-1 @min-[40rem]:border-t-0 @min-[40rem]:border-l @min-[40rem]:py-0 @min-[40rem]:pl-2.5 dark:border-aib-border-dark"
                role="status"
              >
                {currentMarkSummary ? (
                  <>
                    {currentMarkSummary.symbolId ? (
                      <MarkIcon
                        symbolId={currentMarkSummary.symbolId}
                        size={markIconSize.timeline}
                      />
                    ) : (
                      <span
                        className="shrink-0 rounded-aib-sm bg-aib-border dark:bg-aib-border-dark"
                        style={{
                          width: markIconSize.timeline,
                          height: markIconSize.timeline,
                        }}
                      />
                    )}
                    <TimelineMarkText
                      label={currentMarkSummary.label}
                      time={formatTs(currentMarkSummary.ts)}
                      action={actionLabels(c)[currentMarkSummary.action]}
                      actor={currentMarkSummary.actorLabel}
                    />
                  </>
                ) : (
                  <span className="min-w-0 flex-1 text-[0.8125rem] leading-tight text-aib-muted dark:text-aib-muted-dark">
                    {eventsReady || locked ? c.noEvents : c.loading}
                  </span>
                )}
                <p className="shrink-0 text-right font-mono text-[0.8125rem] text-aib-muted tabular-nums dark:text-aib-muted-dark">
                  {markEvents.length === 0 ? 0 : scrubIndex + 1}/
                  {markEvents.length}
                </p>
              </div>
            </div>
            <p className="-ml-13 max-w-full self-start rounded-aib-sm border border-aib-border bg-aib-surface px-2.5 py-1 text-center text-[0.8125rem] leading-snug font-semibold text-aib-fg shadow-lg md:ml-0 md:self-center dark:border-aib-border-dark dark:bg-aib-surface-dark dark:text-aib-fg-inverse">
              {c.testNoticeShort}
            </p>
            {error ? (
              <div
                className="pointer-events-auto -ml-13 flex max-w-full items-center gap-1 self-start rounded-aib-sm border border-aib-brand bg-aib-surface py-1 pr-1 pl-3 shadow-lg md:ml-0 md:max-w-full md:self-center dark:bg-aib-surface-dark"
                role="alert"
              >
                <p className="min-w-0 text-[0.8125rem] leading-snug font-medium">
                  {error}
                </p>
                <IconButton
                  aria-label={c.errorClose}
                  onClick={() => setError(null)}
                >
                  <AppIcon name="close" size={16} />
                </IconButton>
              </div>
            ) : null}
          </div>

          {!live && !locked ? (
            <div className={FLOATING_BAR_CLASS}>
              <div
                className="pointer-events-auto flex max-w-full items-center gap-3 rounded-aib border border-aib-border bg-aib-surface py-1.5 pr-2 pl-4 shadow-lg dark:border-aib-border-dark dark:bg-aib-surface-dark"
                role="status"
              >
                <p className="text-[0.8125rem] font-semibold">
                  {c.viewingPast}
                </p>
                <Button
                  size="sm"
                  onClick={() => goToMarkStep(markEvents.length - 1)}
                >
                  {c.backToNow}
                </Button>
              </div>
            </div>
          ) : null}

          {showMarkControls ? (
            <div className={FLOATING_BAR_CLASS}>
              <div
                className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-aib border border-aib-border bg-aib-surface px-2.5 py-1.5 shadow-lg dark:border-aib-border-dark dark:bg-aib-surface-dark"
                role="region"
                aria-label={c.markControls}
              >
                {markInfo ? (
                  <div className="flex min-w-0 items-center gap-2 px-1">
                    {markInfo.symbolId ? (
                      <MarkIcon
                        symbolId={markInfo.symbolId}
                        size={markIconSize.control}
                      />
                    ) : markInfo.icon ? (
                      <span
                        className="flex shrink-0 items-center justify-center text-aib-fg dark:text-aib-fg-inverse [&_svg]:size-[18px]"
                        style={{
                          width: markIconSize.control,
                          height: markIconSize.control,
                        }}
                      >
                        {markInfo.icon}
                      </span>
                    ) : null}
                    <span className="max-w-[9rem] truncate text-[0.8125rem] font-semibold text-aib-fg sm:max-w-[12rem] dark:text-aib-fg-inverse">
                      {markInfo.title}
                    </span>
                    <IconButton
                      aria-label={c.markInfoOpen}
                      aria-expanded={markInfoOpen}
                      onClick={() => setMarkInfoOpen(true)}
                    >
                      <AppIcon name="info" size={16} />
                    </IconButton>
                  </div>
                ) : null}
                {drawing ? (
                  <>
                    <Button
                      size="sm"
                      disabled={!canFinish}
                      onClick={() => void finishDraw()}
                    >
                      {c.finishDraw}
                    </Button>
                    <IconButton
                      aria-label={c.undoPoint}
                      title={c.undoPoint}
                      onClick={undoLastPoint}
                    >
                      <AppIcon name="undo" size={16} />
                    </IconButton>
                    <Button variant="secondary" size="sm" onClick={cancelDraw}>
                      {c.cancelDraw}
                    </Button>
                  </>
                ) : null}
                {selectMode && selectedId && !moveMode ? (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={
                        !canBeginMove({
                          locked,
                          live,
                          selectedId,
                          moveBusy,
                          moveMode,
                        })
                      }
                      onClick={() => {
                        setMoveMode(true)
                        setMoveDelta(null)
                      }}
                    >
                      {c.moveFeature}
                    </Button>
                    {canShowTextEditAction({
                      selectMode,
                      selectedId,
                      moveMode,
                      geometryKind: selectedFeature?.properties.geometryKind,
                    }) ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={
                          !canBeginTextEdit({
                            locked,
                            live,
                            moveMode,
                            textEditBusy,
                            feature: selectedFeature,
                          })
                        }
                        onClick={beginTextEdit}
                      >
                        {c.editTextFeature}
                      </Button>
                    ) : null}
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={
                        !canDeleteSelected({
                          locked,
                          live,
                          selectedId,
                          deleteBusy,
                          moveMode,
                        })
                      }
                      onClick={() => setDeleteConfirmOpen(true)}
                    >
                      {c.deleteFeature}
                    </Button>
                  </>
                ) : null}
                {moveMode ? (
                  <>
                    <Button
                      size="sm"
                      disabled={moveBusy}
                      onClick={() => void finishMove()}
                    >
                      {c.finishMove}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={moveBusy}
                      onClick={cancelMove}
                    >
                      {c.cancelMove}
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
        <MarkInfoDialog
          open={markInfoOpen && markInfo != null}
          title={markInfo?.title ?? ''}
          kindLabel={markInfo?.kindLabel}
          symbolId={markInfo?.symbolId}
          icon={markInfo?.icon}
          purpose={markInfo?.purpose ?? ''}
          howTo={markInfo?.howTo ?? ''}
          onClose={() => setMarkInfoOpen(false)}
        />
        <DeleteMarkDialog
          open={deleteConfirmOpen && selectedId != null}
          markLabel={
            selectMode && selectedSymbol && selectedFeature
              ? selectedFeature.properties.label?.trim() ||
                c.symbolLabel[selectedSymbol.id]
              : undefined
          }
          onCancel={() => setDeleteConfirmOpen(false)}
          onConfirm={() => void deleteSelected()}
        />
        <TextMarkDialog
          open={pendingText != null || editingText}
          value={textDraft}
          confirmLabel={editingText ? c.textDialogSave : c.textDialogConfirm}
          error={textError}
          onChange={setTextDraft}
          onConfirm={() =>
            void (editingText ? confirmTextEdit() : confirmTextMark())
          }
          onCancel={editingText ? cancelTextEdit : cancelDraw}
        />
        <RoomSettingsDialog
          open={settingsOpen && !locked}
          incident={incident}
          onClose={() => setSettingsOpen(false)}
          onIncidentChange={onIncidentChange}
          onPassphraseChanging={changing => {
            passphraseChangingRef.current = changing
          }}
          onPassphraseChange={next => {
            latestPassphraseRef.current = next
            onPassphraseChange?.(next)
          }}
          onDeleted={() => router.replace('/account')}
        />
        <ActorDialog
          open={actorOpen}
          onClose={() => {
            setActorOpen(false)
            const name = readActor().trim()
            setGuestName(name)
            settleActorWaiters(name || null)
          }}
          onChange={name => {
            const trimmed = name.trim()
            setGuestName(trimmed)
            if (trimmed) {
              setActorOpen(false)
              settleActorWaiters(trimmed)
            }
          }}
        />
        <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
        <ExportDialog
          open={exportOpen && !locked}
          busy={exportBusy}
          hasHistory={markEvents.length > 0}
          onClose={() => {
            if (!exportBusy) setExportOpen(false)
          }}
          onExportGeoJson={exportGeoJson}
          onExportPng={() => void exportPng()}
          onExportHistory={exportHistory}
        />
        <UnlockPassphraseDialog
          open={locked}
          busy={unlockBusy}
          error={unlockError}
          onSubmit={pass => onUnlock?.(pass)}
        />
      </div>
    </div>
  )
}

function TimelineMarkText({
  label,
  time,
  action,
  actor,
}: {
  label: string
  time: string
  action: string
  actor: string | null
}) {
  const labelRef = useRef<HTMLSpanElement>(null)
  const actorRef = useRef<HTMLSpanElement>(null)
  const [tip, setTip] = useState<string | undefined>()
  const full = [label, action, time, actor].filter(Boolean).join(' · ')

  useEffect(() => {
    const labelEl = labelRef.current
    const actorEl = actorRef.current
    if (!labelEl || !actorEl) return

    const update = () => {
      const cut =
        labelEl.scrollWidth > labelEl.clientWidth + 0.5 ||
        actorEl.scrollWidth > actorEl.clientWidth + 0.5
      setTip(cut ? full : undefined)
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(labelEl)
    observer.observe(actorEl)
    return () => observer.disconnect()
  }, [full])

  return (
    <span className="min-w-0 flex-1 overflow-hidden leading-tight" title={tip}>
      <span className="flex gap-1.5 text-[0.8125rem]">
        <span
          ref={labelRef}
          className="min-w-0 truncate font-semibold text-aib-fg dark:text-aib-fg-inverse"
        >
          {label}
        </span>
        <span className="shrink-0 text-aib-muted dark:text-aib-muted-dark">
          {action}
        </span>
      </span>
      <span className="flex gap-1.5 text-[0.8125rem] text-aib-muted dark:text-aib-muted-dark">
        <time className="shrink-0 font-mono tracking-tight">{time}</time>
        <span ref={actorRef} className="min-w-0 truncate">
          {actor}
        </span>
      </span>
    </span>
  )
}

function SymbolToolButton({
  symbol,
  label,
  active,
  disabled = false,
  onSelect,
}: {
  symbol: (typeof SYMBOL_CATALOG)[number]
  label: string
  active: boolean
  disabled?: boolean
  onSelect: (id: SymbolId) => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={() => onSelect(symbol.id)}
      className={cn(
        'aib-tool-btn',
        active ? 'aib-tool-btn-active' : 'aib-tool-btn-idle'
      )}
    >
      <MarkIcon
        symbolId={symbol.id}
        size={markIconSize.sidebar}
        sidebar
        active={active}
      />
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </button>
  )
}
