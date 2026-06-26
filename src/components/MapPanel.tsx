import { useEffect, useRef, useState, useCallback } from 'react'
import maplibregl, { type GeoJSONSource } from 'maplibre-gl'
import type { Feature, Point, FeatureCollection } from 'geojson'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Map as MapIcon, Loader2 } from 'lucide-react'
import type { Row } from '../types'
import { useT } from '../i18n'

const STYLE = 'https://tiles.openfreemap.org/styles/positron'
const MAX_GEOCODE = 80

// Module-level cache — survives re-renders and component remounts
const geocodeCache = new Map<string, [number, number] | null>()

// Column-name patterns that suggest location data (Basque, Spanish, English)
const LOCATION_RE =
  /\b(herri(a)?|udalerri(a)?|hiri(a)?|auzo(a)?|kalea|helbide(a)?|leku(a)?|eskualde(a)?|probintzia|municipio|localidad|pueblo|ciudad|barrio|calle|direcci[oó]n|provincia|comarca|country|municipality|village|town|city|district|address|street|location|place|region|province)\b/i

function autoDetect(columns: string[]): string {
  return columns.find((c) => LOCATION_RE.test(c)) ?? ''
}

async function fetchGeocode(query: string): Promise<[number, number] | null> {
  if (geocodeCache.has(query)) return geocodeCache.get(query)!
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
      { headers: { 'User-Agent': 'Esleipenak/1.0' } }
    )
    const data = await res.json()
    if (Array.isArray(data) && data.length > 0) {
      const coord: [number, number] = [parseFloat(data[0].lon), parseFloat(data[0].lat)]
      geocodeCache.set(query, coord)
      return coord
    }
  } catch { /* network error — treat as null */ }
  geocodeCache.set(query, null)
  return null
}

function buildGeojson(rows: Row[], col: string) {
  const features: Feature<Point>[] = []
  for (const row of rows) {
    const val = row[col]
    if (!val) continue
    const coord = geocodeCache.get(val)
    if (!coord) continue
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: coord },
      properties: row,
    })
  }
  return { type: 'FeatureCollection' as const, features } as FeatureCollection<Point>
}

interface MapPanelProps {
  rows: Row[]
  columns: string[]
  distinctValues: Record<string, string[]>
}

export function MapPanel({ rows, columns, distinctValues }: MapPanelProps) {
  const t = useT()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)

  const [selectedCol, setSelectedCol] = useState(() => autoDetect(columns))
  const [geocoding, setGeocoding] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [pointCount, setPointCount] = useState(0)
  // Bumped every time a new geocode lands — triggers the map-update effect
  const [cacheVersion, setCacheVersion] = useState(0)

  // Re-auto-detect when a new file is loaded
  useEffect(() => {
    setSelectedCol(autoDetect(columns))
  }, [columns])

  // ── Map initialisation (once) ────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE,
      center: [0, 20],
      zoom: 1.5,
    })
    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.addControl(new maplibregl.ScaleControl(), 'bottom-left')

    const popup = new maplibregl.Popup({ closeButton: true, closeOnClick: false, maxWidth: '280px' })

    map.on('click', 'points', (e) => {
      if (!e.features?.length) return
      const props = e.features[0].properties as Row
      const [lng, lat] = (e.features[0].geometry as Point).coordinates
      const html = Object.entries(props)
        .filter(([, v]) => v !== '' && v != null)
        .slice(0, 10)
        .map(([k, v]) => `<div class="map-popup-row"><span class="map-popup-key">${k}</span><span class="map-popup-val">${v}</span></div>`)
        .join('')
      popup.setLngLat([lng, lat]).setHTML(`<div class="map-popup">${html}</div>`).addTo(map)
    })
    map.on('mouseenter', 'points', () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', 'points', () => { map.getCanvas().style.cursor = '' })

    mapRef.current = map
    return () => { popup.remove(); map.remove(); mapRef.current = null }
  }, [])

  // ── Map-layer update ─────────────────────────────────────────────────────
  // Runs when: filtered rows change, column changes, or a new geocode arrives
  const prevColRef = useRef('')
  const updateMapLayer = useCallback((col: string, currentRows: Row[], fit: boolean) => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return

    if (!col) {
      if (map.getLayer('points')) map.removeLayer('points')
      if (map.getSource('points')) map.removeSource('points')
      setPointCount(0)
      return
    }

    const geojson = buildGeojson(currentRows, col)
    setPointCount(geojson.features.length)

    if (map.getSource('points')) {
      ;(map.getSource('points') as GeoJSONSource).setData(geojson)
    } else {
      map.addSource('points', { type: 'geojson', data: geojson })
      map.addLayer({
        id: 'points',
        type: 'circle',
        source: 'points',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 4, 10, 8],
          'circle-color': '#38bdf8',
          'circle-opacity': 0.85,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#0284c7',
        },
      })
    }

    if (fit && geojson.features.length > 0) {
      const coords = geojson.features.map((f) => f.geometry.coordinates as [number, number])
      const lngs = coords.map(([x]) => x)
      const lats = coords.map(([, y]) => y)
      map.fitBounds(
        [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
        { padding: 48, maxZoom: 12, duration: 600 }
      )
    }
  }, [])

  useEffect(() => {
    const fit = selectedCol !== prevColRef.current
    prevColRef.current = selectedCol

    const map = mapRef.current
    if (!map) return
    const apply = () => updateMapLayer(selectedCol, rows, fit)
    if (map.isStyleLoaded()) apply()
    else map.once('load', apply)
  }, [selectedCol, rows, cacheVersion, updateMapLayer])

  // ── Geocoding (runs when column or source data changes, not on filter changes) ──
  useEffect(() => {
    if (!selectedCol) { setGeocoding(false); return }

    const vals = (distinctValues[selectedCol] ?? []).filter(Boolean)
    // Skip if column looks numeric (coordinates handled elsewhere)
    if (vals.length > 0 && vals.slice(0, 5).every((v) => !isNaN(parseFloat(v)))) {
      setGeocoding(false)
      return
    }

    const toFetch = vals.filter((v) => !geocodeCache.has(v)).slice(0, MAX_GEOCODE)

    if (toFetch.length === 0) {
      setCacheVersion((v) => v + 1) // ensure map updates from existing cache
      return
    }

    const token = { cancelled: false }
    setGeocoding(true)
    setProgress({ done: 0, total: toFetch.length })

    ;(async () => {
      for (let i = 0; i < toFetch.length; i++) {
        if (token.cancelled) break
        await fetchGeocode(toFetch[i])
        setProgress({ done: i + 1, total: toFetch.length })
        setCacheVersion((v) => v + 1)
        if (i < toFetch.length - 1 && !token.cancelled) {
          await new Promise((r) => setTimeout(r, 1100))
        }
      }
      if (!token.cancelled) setGeocoding(false)
    })()

    return () => { token.cancelled = true; setGeocoding(false) }
  }, [selectedCol, distinctValues])

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-3 py-2 border-b border-slate-200 bg-white flex-shrink-0">
        <MapIcon className="w-4 h-4 text-slate-500 shrink-0" />
        <span className="font-semibold text-slate-700 text-sm shrink-0">{t.panelMap}</span>

        {geocoding ? (
          <span className="flex items-center gap-1 text-xs text-sky-500 shrink-0">
            <Loader2 className="w-3 h-3 animate-spin" />
            {t.mapGeocoding} {progress.done}/{progress.total}
          </span>
        ) : selectedCol ? (
          <span className="text-xs text-slate-400 tabular-nums shrink-0">
            {pointCount.toLocaleString()} {t.mapPoints}
          </span>
        ) : null}

        <div className="ml-auto flex items-center gap-1.5 min-w-0">
          <span className="text-xs text-slate-400 shrink-0">{t.mapLocationCol}</span>
          <select
            value={selectedCol}
            onChange={(e) => setSelectedCol(e.target.value)}
            className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-1.5 py-1 min-w-0 max-w-[140px] focus:outline-none focus:ring-1 focus:ring-sky-400"
          >
            <option value="">{t.mapNoneCol}</option>
            {columns.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 min-h-0 relative">
        <div ref={containerRef} className="absolute inset-0" />
        {selectedCol && !geocoding && pointCount === 0 && rows.length > 0 && (
          <div className="absolute inset-0 flex items-end justify-center pb-6 pointer-events-none">
            <span className="bg-white/90 text-xs text-slate-500 px-3 py-1.5 rounded-full shadow">
              {t.mapNoPoints}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
