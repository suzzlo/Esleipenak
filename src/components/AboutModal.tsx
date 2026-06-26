import { X, FileSpreadsheet } from 'lucide-react'
import { useT } from '../i18n'

interface AboutModalProps {
  onClose: () => void
}

export function AboutModal({ onClose }: AboutModalProps) {
  const t = useT()

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center gap-3 px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-sky-100 flex-shrink-0">
            <FileSpreadsheet className="w-5 h-5 text-sky-600" />
          </div>
          <h2 className="text-base font-bold text-slate-800 flex-1">{t.aboutTitle}</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-3">
          <p className="text-sm text-slate-600 leading-relaxed">{t.aboutBody1}</p>
          <p className="text-sm text-slate-600 leading-relaxed">{t.aboutBody2}</p>
          <p className="text-sm text-slate-600 leading-relaxed">{t.aboutBody3}</p>
        </div>

        <div className="flex justify-end px-6 pb-5">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-sm font-medium bg-sky-500 text-white rounded-lg hover:bg-sky-600 transition-colors"
          >
            {t.aboutClose}
          </button>
        </div>
      </div>
    </div>
  )
}
