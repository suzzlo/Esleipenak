import { useState } from 'react'
import { ChevronDown, ChevronRight, Search, X } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { useT } from '../i18n'

interface FilterGroupProps {
  column: string
  options: string[]
  selected: Set<string>
  onToggle: (value: string) => void
  onClear: () => void
}

export function FilterGroup({ column, options, selected, onToggle, onClear }: FilterGroupProps) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: column,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const MAX_VISIBLE = 500
  const matched = search
    ? options.filter((o) => o.toLowerCase().includes(search.toLowerCase()))
    : options
  const filtered = matched.slice(0, MAX_VISIBLE)
  const hidden = matched.length - filtered.length

  const activeCount = selected.size

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-white rounded-xl border border-slate-200 overflow-hidden"
    >
      <div className="flex items-center gap-2 px-3 py-2.5">
        <button
          className="text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing flex-shrink-0 touch-none"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <button
          className="flex-1 flex items-center gap-2 text-left"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? (
            <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
          )}
          <span className="text-sm font-semibold text-slate-700 truncate flex-1">{column}</span>
          <span className="flex-shrink-0 text-xs text-slate-400 font-normal">{options.length}</span>
          {activeCount > 0 && (
            <span className="flex-shrink-0 text-xs font-bold bg-sky-500 text-white rounded-full px-2 py-0.5">
              {activeCount}
            </span>
          )}
        </button>

        {activeCount > 0 && (
          <button
            onClick={onClear}
            className="flex-shrink-0 text-slate-400 hover:text-slate-600 p-0.5 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="border-t border-slate-100">
          {options.length > 10 && (
            <div className="px-3 py-2 border-b border-slate-100">
              <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-2 py-1.5">
                <Search className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="flex-1 bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="text-slate-400 hover:text-slate-600">
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="max-h-52 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">{t.noOptions}</p>
            ) : (
              <>
                {filtered.map((option) => (
                  <label
                    key={option}
                    className="flex items-center gap-2.5 px-3 py-1.5 hover:bg-slate-50 cursor-pointer group"
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(option)}
                      onChange={() => onToggle(option)}
                      className="w-4 h-4 rounded border-slate-300 text-sky-500 accent-sky-500 flex-shrink-0"
                    />
                    <span
                      className={`text-sm truncate ${
                        selected.has(option) ? 'text-sky-700 font-medium' : 'text-slate-600'
                      }`}
                    >
                      {option || <span className="italic text-slate-400">{t.emptyValue}</span>}
                    </span>
                  </label>
                ))}
                {hidden > 0 && (
                  <p className="text-xs text-slate-400 text-center py-2 border-t border-slate-100">
                    {hidden.toLocaleString()} {t.moreOptions}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
