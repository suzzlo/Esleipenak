import { useState, useRef, useEffect } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Columns3, GripVertical, Filter } from 'lucide-react'
import { useT } from '../i18n'

interface SortableHeaderProps {
  col: string
}

function SortableHeader({ col }: SortableHeaderProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: col,
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <th
      ref={setNodeRef}
      style={style}
      className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap bg-slate-50 border-b border-slate-200 select-none"
    >
      <div className="flex items-center gap-1.5">
        <span
          className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500 touch-none"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-3.5 h-3.5" />
        </span>
        <span className="truncate max-w-[160px]" title={col}>{col}</span>
      </div>
    </th>
  )
}

interface DataTableProps {
  rows: Record<string, string>[]
  columnOrder: string[]
  visibleColumns: string[]
  allColumns: string[]
  isFiltering?: boolean
  onToggleColumn: (col: string) => void
  onReorderColumns: (newOrder: string[]) => void
}

const ROW_HEIGHT = 36
const VISIBLE_ROWS = 40

export function DataTable({
  rows,
  columnOrder,
  visibleColumns,
  allColumns,
  isFiltering = false,
  onToggleColumn,
  onReorderColumns,
}: DataTableProps) {
  const t = useT()
  const [colPickerOpen, setColPickerOpen] = useState(false)
  const [scrollTop, setScrollTop] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const pickerRef = useRef<HTMLDivElement>(null)

  const displayedColumns = columnOrder.filter((c) => visibleColumns.includes(c))

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setColPickerOpen(false)
      }
    }
    if (colPickerOpen) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [colPickerOpen])

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      const oldIndex = columnOrder.indexOf(String(active.id))
      const newIndex = columnOrder.indexOf(String(over.id))
      onReorderColumns(arrayMove(columnOrder, oldIndex, newIndex))
    }
  }

  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 5)
  const endIndex = Math.min(rows.length, startIndex + VISIBLE_ROWS + 10)
  const visibleRows = rows.slice(startIndex, endIndex)
  const paddingTop = startIndex * ROW_HEIGHT
  const paddingBottom = (rows.length - endIndex) * ROW_HEIGHT

  const rowLabel = rows.length === 1 ? t.rowSingular : t.rowPlural

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-white flex-shrink-0">
        <div className="flex items-center gap-2">
          <Filter className={`w-4 h-4 ${isFiltering ? 'text-sky-400 animate-pulse' : 'text-slate-400'}`} />
          <span className="text-sm text-slate-600">
            <span className="font-semibold text-slate-800">{rows.length.toLocaleString()}</span>
            {' '}{rowLabel}
          </span>
        </div>

        <div className="relative" ref={pickerRef}>
          <button
            onClick={() => setColPickerOpen((v) => !v)}
            className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white transition-colors"
          >
            <Columns3 className="w-4 h-4" />
            {t.columnsBtn}
          </button>

          {colPickerOpen && (
            <div className="absolute right-0 top-full mt-1 z-20 bg-white border border-slate-200 rounded-xl shadow-lg p-2 min-w-[200px] max-h-80 overflow-y-auto">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 py-1 mb-1">
                {t.toggleColumns}
              </p>
              {allColumns.map((col) => (
                <label
                  key={col}
                  className="flex items-center gap-2.5 px-2 py-1.5 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={visibleColumns.includes(col)}
                    onChange={() => onToggleColumn(col)}
                    className="w-4 h-4 rounded border-slate-300 accent-sky-500"
                  />
                  <span className="text-sm text-slate-700 truncate">{col}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div
        className="flex-1 overflow-auto"
        ref={containerRef}
        onScroll={(e) => setScrollTop((e.target as HTMLDivElement).scrollTop)}
      >
        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-12">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
              <Filter className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-slate-500 font-medium">{t.noRowsTitle}</p>
            <p className="text-slate-400 text-sm mt-1">{t.noRowsSubtitle}</p>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <table className="w-full border-collapse text-sm" style={{ minWidth: 'max-content' }}>
              <thead className="sticky top-0 z-10">
                <tr>
                  <SortableContext items={displayedColumns} strategy={horizontalListSortingStrategy}>
                    {displayedColumns.map((col) => (
                      <SortableHeader key={col} col={col} />
                    ))}
                  </SortableContext>
                </tr>
              </thead>
              <tbody>
                {paddingTop > 0 && (
                  <tr style={{ height: paddingTop }}>
                    <td colSpan={displayedColumns.length} />
                  </tr>
                )}
                {visibleRows.map((row, i) => (
                  <tr
                    key={startIndex + i}
                    className={`border-b border-slate-100 hover:bg-sky-50/50 transition-colors ${
                      (startIndex + i) % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                    }`}
                    style={{ height: ROW_HEIGHT }}
                  >
                    {displayedColumns.map((col) => (
                      <td
                        key={col}
                        className="px-3 py-2 text-slate-700 whitespace-nowrap max-w-[300px] overflow-hidden text-ellipsis"
                        title={String(row[col] ?? '')}
                      >
                        {String(row[col] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
                {paddingBottom > 0 && (
                  <tr style={{ height: paddingBottom }}>
                    <td colSpan={displayedColumns.length} />
                  </tr>
                )}
              </tbody>
            </table>
          </DndContext>
        )}
      </div>
    </div>
  )
}
