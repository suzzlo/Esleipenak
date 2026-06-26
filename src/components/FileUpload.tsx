import { useRef, useState, type DragEvent, type ChangeEvent } from 'react'
import { Upload, FileSpreadsheet } from 'lucide-react'
import { useT } from '../i18n'
import { AboutModal } from './AboutModal'

interface FileUploadProps {
  onFile: (file: File) => void
  isLoading: boolean
  error: string | null
}

const ACCEPTED = '.xlsx,.xls,.csv'

export function FileUpload({ onFile, isLoading, error }: FileUploadProps) {
  const t = useT()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)

  function handleFile(file: File) {
    onFile(file)
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ''
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-sky-100 mb-4">
            <FileSpreadsheet className="w-8 h-8 text-sky-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Esleipenak</h1>
          <p className="mt-2 text-slate-500">{t.appSubtitle}</p>
          <button
            onClick={() => setAboutOpen(true)}
            className="mt-3 text-xs text-slate-400 hover:text-sky-600 transition-colors underline underline-offset-2"
          >
            {t.aboutBtn}
          </button>
        </div>

        <div
          className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-150 ${
            isDragging
              ? 'border-sky-500 bg-sky-50'
              : 'border-slate-200 bg-white hover:border-sky-400 hover:bg-sky-50/50'
          }`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED}
            className="hidden"
            onChange={onChange}
          />

          {isLoading ? (
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-3 border-sky-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-slate-600 font-medium">{t.parsing}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${isDragging ? 'bg-sky-200' : 'bg-slate-100'}`}>
                <Upload className={`w-6 h-6 ${isDragging ? 'text-sky-600' : 'text-slate-500'}`} />
              </div>
              <div>
                <p className="font-semibold text-slate-700">
                  {isDragging ? t.dropActive : t.dropIdle}
                </p>
                <p className="text-sm text-slate-400 mt-1">{t.browse}</p>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
            {error}
          </div>
        )}
      </div>
    </div>
  )
}
