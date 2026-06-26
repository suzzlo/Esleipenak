import { useMemo, useState } from 'react'
import { PieChart, ChevronDown, ChevronRight } from 'lucide-react'
import type { Row } from '../types'
import { useT } from '../i18n'

interface StatsPanelProps {
  filteredRows: Row[]
  filterOrder: string[]
  distinctValues: Record<string, string[]>
  activeFilters: Record<string, Set<string>>
}

const MAX_SLICES = 8
const COLORS = [
  '#38bdf8', '#818cf8', '#34d399', '#fb923c', '#f472b6',
  '#a78bfa', '#4ade80', '#facc15',
]

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function slicePath(cx: number, cy: number, r: number, start: number, end: number): string {
  if (end - start >= 359.999) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`
  }
  const s = polarToCartesian(cx, cy, r, start)
  const e = polarToCartesian(cx, cy, r, end)
  const large = end - start > 180 ? 1 : 0
  return `M ${cx} ${cy} L ${s.x.toFixed(3)} ${s.y.toFixed(3)} A ${r} ${r} 0 ${large} 1 ${e.x.toFixed(3)} ${e.y.toFixed(3)} Z`
}

interface Slice {
  label: string
  count: number
  total: number
  path: string
  color: string
}

interface TooltipState {
  slice: Slice
  x: number
  y: number
}

function ColumnPie({
  column,
  rows,
  selected,
}: {
  column: string
  rows: Row[]
  selected: Set<string>
}) {
  const t = useT()
  const [open, setOpen] = useState(true)
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  const slices = useMemo(() => {
    const map = new Map<string, number>()
    for (const row of rows) {
      const v = row[column] ?? ''
      map.set(v, (map.get(v) ?? 0) + 1)
    }
    const sorted = [...map.entries()].sort((a, b) => b[1] - a[1])
    const top = sorted.slice(0, MAX_SLICES)
    const otherTotal = sorted.slice(MAX_SLICES).reduce((s, [, c]) => s + c, 0)
    if (otherTotal > 0) top.push([t.other, otherTotal])

    const total = top.reduce((s, [, c]) => s + c, 0)
    const SIZE = 110
    const cx = SIZE / 2
    const cy = SIZE / 2
    const r = SIZE / 2 - 3

    let angle = 0
    return top.map(([label, count], i) => {
      const sweep = (count / total) * 360
      const path = slicePath(cx, cy, r, angle, angle + sweep)
      angle += sweep
      return { label, count, total, path, color: COLORS[i % COLORS.length] }
    })
  }, [rows, column, t])

  if (slices.length === 0) return null

  const SIZE = 110

  return (
    <div className="border-b border-slate-100 last:border-0">
      {/* Collapsible header */}
      <button
        className="w-full flex items-center gap-1.5 py-2.5 text-left group"
        onClick={() => setOpen((v) => !v)}
      >
        {open
          ? <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          : <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        }
        <span
          className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate flex-1 group-hover:text-slate-700 transition-colors"
          title={column}
        >
          {column}
        </span>
        <span className="text-xs text-slate-400 shrink-0 tabular-nums">
          {slices.reduce((s, sl) => s + sl.count, 0).toLocaleString()}
        </span>
      </button>

      {open && (
        <div className="flex gap-3 items-center pb-4 relative">
          {/* SVG pie with hover tooltips */}
          <div
            className="relative shrink-0"
            onMouseLeave={() => setTooltip(null)}
          >
            <svg width={SIZE} height={SIZE}>
              {slices.map((slice) => {
                const isDimmed = selected.size > 0 && !selected.has(slice.label)
                return (
                  <path
                    key={slice.label}
                    d={slice.path}
                    fill={slice.color}
                    stroke="white"
                    strokeWidth={1.5}
                    opacity={isDimmed ? 0.25 : 1}
                    style={{ transition: 'opacity 0.2s', cursor: 'pointer' }}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.closest('svg')!.getBoundingClientRect()
                      setTooltip({
                        slice,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      })
                    }}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.closest('svg')!.getBoundingClientRect()
                      setTooltip((prev) => prev ? { ...prev, x: e.clientX - rect.left, y: e.clientY - rect.top } : null)
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  />
                )
              })}
            </svg>

            {/* Tooltip */}
            {tooltip && (
              <div
                className="absolute z-20 pointer-events-none bg-slate-800 text-white text-xs rounded-lg px-2.5 py-1.5 shadow-lg whitespace-nowrap"
                style={{
                  left: tooltip.x + 10,
                  top: tooltip.y - 36,
                  transform: tooltip.x > SIZE * 0.6 ? 'translateX(-110%)' : undefined,
                }}
              >
                <span className="font-medium">
                  {tooltip.slice.label || t.emptyValue}
                </span>
                <span className="text-slate-300 ml-1.5">
                  {tooltip.slice.count.toLocaleString()} · {Math.round((tooltip.slice.count / tooltip.slice.total) * 100)}%
                </span>
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="flex-1 space-y-1.5 min-w-0">
            {slices.map(({ label, count, total, color }) => {
              const pct = Math.round((count / total) * 100)
              const isDimmed = selected.size > 0 && !selected.has(label)
              const displayLabel = label || t.emptyValue
              return (
                <div
                  key={label}
                  className="flex items-center gap-1.5"
                  style={{ opacity: isDimmed ? 0.35 : 1, transition: 'opacity 0.2s' }}
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-xs text-slate-600 truncate flex-1 min-w-0" title={displayLabel}>
                    {label ? label : <span className="italic text-slate-400">{t.emptyValue}</span>}
                  </span>
                  <span className="text-xs text-slate-400 tabular-nums shrink-0">{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export function StatsPanel({ filteredRows, filterOrder, distinctValues, activeFilters }: StatsPanelProps) {
  const t = useT()

  const chartColumns = useMemo(
    () => filterOrder.filter((col) => (distinctValues[col]?.length ?? 0) > 1 && (distinctValues[col]?.length ?? 0) <= 200),
    [filterOrder, distinctValues]
  )

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200 bg-white flex-shrink-0">
        <PieChart className="w-4 h-4 text-slate-500" />
        <span className="font-semibold text-slate-700 text-sm">{t.statsTitle}</span>
        <span className="text-xs text-slate-400 ml-1">
          {filteredRows.length.toLocaleString()} {filteredRows.length === 1 ? t.rowSingular : t.rowPlural}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-4">
        {filteredRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <PieChart className="w-10 h-10 text-slate-200 mb-3" />
            <p className="text-sm text-slate-400">{t.noData}</p>
          </div>
        ) : chartColumns.length === 0 ? (
          <p className="text-sm text-slate-400 text-center mt-8">{t.noCategorical}</p>
        ) : (
          chartColumns.map((col) => (
            <ColumnPie
              key={col}
              column={col}
              rows={filteredRows}
              selected={activeFilters[col] ?? new Set()}
            />
          ))
        )}
      </div>
    </div>
  )
}
