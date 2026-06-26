import { useState, useRef, useCallback, type ReactNode } from 'react'
import { SlidersHorizontal, RefreshCw, BarChart3, Table2, Info } from 'lucide-react'
import { useT, useLang } from '../i18n'
import { AboutModal } from './AboutModal'

interface AppLayoutProps {
  filterPanel: ReactNode
  dataPanel: ReactNode
  statsPanel: ReactNode
  fileName: string
  onReset: () => void
}

const MIN_PANEL = 180
const DEFAULT_FILTER_W = 288
const DEFAULT_STATS_W = 320

export function AppLayout({ filterPanel, dataPanel, statsPanel, fileName, onReset }: AppLayoutProps) {
  const t = useT()
  const [lang, setLang] = useLang()
  const [aboutOpen, setAboutOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(true)
  const [dataOpen, setDataOpen] = useState(true)
  const [statsOpen, setStatsOpen] = useState(true)
  const [filterW, setFilterW] = useState(DEFAULT_FILTER_W)
  const [statsW, setStatsW] = useState(DEFAULT_STATS_W)
  const containerRef = useRef<HTMLDivElement>(null)

  const startDrag = useCallback(
    (panel: 'filter' | 'stats') =>
      (e: React.MouseEvent) => {
        e.preventDefault()
        const startX = e.clientX
        const startW = panel === 'filter' ? filterW : statsW

        function onMove(ev: MouseEvent) {
          const delta = panel === 'filter' ? ev.clientX - startX : startX - ev.clientX
          const next = Math.max(MIN_PANEL, startW + delta)
          if (panel === 'filter') setFilterW(next)
          else setStatsW(next)
        }

        function onUp() {
          document.removeEventListener('mousemove', onMove)
          document.removeEventListener('mouseup', onUp)
        }

        document.addEventListener('mousemove', onMove)
        document.addEventListener('mouseup', onUp)
      },
    [filterW, statsW]
  )

  const panelBtn = (active: boolean, first: boolean) =>
    `flex items-center gap-1.5 px-3 py-1.5 text-sm transition-colors ${!first ? 'border-l border-slate-200' : ''} ${
      active ? 'bg-sky-50 text-sky-600 font-medium' : 'text-slate-500 hover:bg-slate-50'
    }`

  return (
    <div className="flex flex-col h-screen bg-slate-100">
      {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-2.5 bg-white border-b border-slate-200 flex-shrink-0 z-10">
        <span className="font-bold text-slate-800 text-sm tracking-tight">Esleipenak</span>

        <span className="text-slate-300">|</span>

        <span className="text-sm text-slate-500 truncate max-w-xs" title={fileName}>
          {fileName}
        </span>

        <div className="ml-auto flex items-center gap-2">
          {/* Panel toggles */}
          <div className="flex items-center rounded-lg border border-slate-200 overflow-hidden">
            <button
              onClick={() => setFilterOpen((v) => !v)}
              className={panelBtn(filterOpen, true)}
              title="Toggle filter panel"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t.panelFilters}
            </button>
            <button
              onClick={() => setDataOpen((v) => !v)}
              className={panelBtn(dataOpen, false)}
              title="Toggle data table"
            >
              <Table2 className="w-3.5 h-3.5" />
              {t.panelData}
            </button>
            <button
              onClick={() => setStatsOpen((v) => !v)}
              className={panelBtn(statsOpen, false)}
              title="Toggle statistics panel"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              {t.panelStats}
            </button>
          </div>

          {/* Language toggle */}
          <div className="flex items-center rounded-lg border border-slate-200 overflow-hidden text-sm">
            <button
              onClick={() => setLang('eu')}
              className={`px-2.5 py-1.5 transition-colors border-r border-slate-200 font-medium ${
                lang === 'eu' ? 'bg-sky-50 text-sky-600' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              EU
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-2.5 py-1.5 transition-colors font-medium ${
                lang === 'en' ? 'bg-sky-50 text-sky-600' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              EN
            </button>
          </div>

          <button
            onClick={() => setAboutOpen(true)}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
            title={t.aboutBtn}
          >
            <Info className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onReset}
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t.newFile}
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 min-h-0 select-none" ref={containerRef}>
        {/* Filter sidebar */}
        {filterOpen && (
          <>
            <aside
              className="flex-shrink-0 border-r border-slate-200 bg-slate-50 flex flex-col min-h-0"
              style={{ width: filterW }}
            >
              {filterPanel}
            </aside>

            <div
              className="w-1 flex-shrink-0 bg-slate-200 hover:bg-sky-400 active:bg-sky-500 cursor-col-resize transition-colors"
              onMouseDown={startDrag('filter')}
            />
          </>
        )}

        {/* Data panel */}
        {dataOpen && (
          <main className="flex-1 min-w-0 bg-white flex flex-col min-h-0">
            {dataPanel}
          </main>
        )}

        {/* Resize handle — data | stats */}
        {statsOpen && dataOpen && (
          <div
            className="w-1 flex-shrink-0 bg-slate-200 hover:bg-sky-400 active:bg-sky-500 cursor-col-resize transition-colors"
            onMouseDown={startDrag('stats')}
          />
        )}

        {/* Stats panel */}
        {statsOpen && (
          <aside
            className="flex-shrink-0 border-l border-slate-200 bg-white flex flex-col min-h-0"
            style={{ width: statsW }}
          >
            {statsPanel}
          </aside>
        )}

      </div>
    </div>
  )
}
