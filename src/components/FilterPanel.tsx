import { useRef, useState, useEffect } from 'react'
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
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { FilterGroup } from './FilterGroup'
import { SlidersHorizontal, X, Download, Upload } from 'lucide-react'
import type { FilterParams } from '../hooks/useFilters'
import { useT } from '../i18n'

interface FilterPanelProps {
  filterOrder: string[]
  distinctValues: Record<string, string[]>
  activeFilters: Record<string, Set<string>>
  isCascading: boolean
  onToggleCascade: () => void
  onToggle: (col: string, value: string) => void
  onClear: (col: string) => void
  onClearAll: () => void
  onReorder: (newOrder: string[]) => void
  onSave: (filename: string) => void
  onLoad: (params: FilterParams) => void
}

export function FilterPanel({
  filterOrder,
  distinctValues,
  activeFilters,
  isCascading,
  onToggleCascade,
  onToggle,
  onClear,
  onClearAll,
  onReorder,
  onSave,
  onLoad,
}: FilterPanelProps) {
  const t = useT()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [saveName, setSaveName] = useState('esleipenak-params')
  const saveInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (saveDialogOpen) saveInputRef.current?.select()
  }, [saveDialogOpen])

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      const oldIndex = filterOrder.indexOf(String(active.id))
      const newIndex = filterOrder.indexOf(String(over.id))
      onReorder(arrayMove(filterOrder, oldIndex, newIndex))
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const params = JSON.parse(ev.target?.result as string) as FilterParams
        onLoad(params)
      } catch {
        // invalid JSON — silently ignore
      }
    }
    reader.readAsText(file)
  }

  const totalActive = Object.values(activeFilters).reduce((sum, s) => sum + s.size, 0)

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-slate-200 bg-white flex-shrink-0">
        <SlidersHorizontal className="w-4 h-4 text-slate-500 shrink-0" />
        <span className="font-semibold text-slate-700 text-sm">{t.filtersTitle}</span>
        {totalActive > 0 && (
          <span className="text-xs font-bold bg-sky-500 text-white rounded-full px-2 py-0.5">
            {totalActive}
          </span>
        )}

        <div className="ml-auto flex items-center gap-1">
          {totalActive > 0 && (
            <button
              onClick={onClearAll}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-500 transition-colors px-1.5 py-1 rounded"
              title={t.clearAll}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => setSaveDialogOpen(true)}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
            title={t.saveParams}
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
            title={t.loadParams}
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>

      {/* Save dialog */}
      {saveDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
          onClick={(e) => { if (e.target === e.currentTarget) setSaveDialogOpen(false) }}
        >
          <div className="bg-white rounded-2xl shadow-xl p-6 w-80">
            <h2 className="text-sm font-semibold text-slate-800 mb-4">{t.saveDialogTitle}</h2>
            <label className="block text-xs text-slate-500 mb-1.5">{t.saveDialogLabel}</label>
            <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-sky-400">
              <input
                ref={saveInputRef}
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && saveName.trim()) {
                    onSave(saveName.trim())
                    setSaveDialogOpen(false)
                  }
                  if (e.key === 'Escape') setSaveDialogOpen(false)
                }}
                className="flex-1 px-3 py-2 text-sm text-slate-700 outline-none"
                placeholder={t.saveDialogPlaceholder}
              />
              <span className="px-3 py-2 text-xs text-slate-400 bg-slate-50 border-l border-slate-200 select-none">
                .json
              </span>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setSaveDialogOpen(false)}
                className="px-4 py-1.5 text-sm text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
              >
                {t.cancel}
              </button>
              <button
                onClick={() => {
                  if (saveName.trim()) {
                    onSave(saveName.trim())
                    setSaveDialogOpen(false)
                  }
                }}
                disabled={!saveName.trim()}
                className="px-4 py-1.5 text-sm font-medium bg-sky-500 text-white rounded-lg hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {t.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cascade toggle */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-slate-100 bg-slate-50/60">
        <button
          role="switch"
          aria-checked={isCascading}
          onClick={onToggleCascade}
          title={t.cascadeTooltip}
          className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-sky-400 ${
            isCascading ? 'bg-sky-500' : 'bg-slate-300'
          }`}
        >
          <span
            className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
              isCascading ? 'translate-x-3.5' : 'translate-x-0.5'
            }`}
          />
        </button>
        <span
          className={`text-xs select-none cursor-pointer ${isCascading ? 'text-sky-700 font-medium' : 'text-slate-400'}`}
          onClick={onToggleCascade}
          title={t.cascadeTooltip}
        >
          {t.cascade}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={filterOrder} strategy={verticalListSortingStrategy}>
            {filterOrder.map((col) => (
              <FilterGroup
                key={col}
                column={col}
                options={distinctValues[col] ?? []}
                selected={activeFilters[col] ?? new Set()}
                onToggle={(value) => onToggle(col, value)}
                onClear={() => onClear(col)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  )
}
