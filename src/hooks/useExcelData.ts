import { useState, useCallback, useEffect, useRef } from 'react'
import type { ExcelMeta, Row } from '../types'

type FilterCallback = (rows: Row[]) => void
type CascadeCallback = (cascadeValues: Record<string, string[]>) => void

interface UseExcelDataReturn {
  meta: ExcelMeta | null
  isLoading: boolean
  error: string | null
  parseFile: (file: File) => void
  reset: () => void
  sendFilter: (filters: Record<string, string[]>) => void
  onFilterDone: (cb: FilterCallback) => void
  sendCascade: (filters: Record<string, string[]>, filterOrder: string[]) => void
  onCascadeDone: (cb: CascadeCallback) => void
}

export function useExcelData(): UseExcelDataReturn {
  const [meta, setMeta] = useState<ExcelMeta | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const filterCallbackRef = useRef<FilterCallback | null>(null)
  const cascadeCallbackRef = useRef<CascadeCallback | null>(null)

  useEffect(() => {
    const w = new Worker(new URL('../workers/excel.worker.ts', import.meta.url), { type: 'module' })
    workerRef.current = w

    w.onmessage = (e: MessageEvent) => {
      const msg = e.data
      if (msg.type === 'PARSE_DONE') {
        setMeta({ columns: msg.columns, distinctValues: msg.distinctValues, rowCount: msg.rowCount })
        setIsLoading(false)
      } else if (msg.type === 'FILTER_DONE') {
        filterCallbackRef.current?.(msg.rows as Row[])
      } else if (msg.type === 'CASCADE_DONE') {
        cascadeCallbackRef.current?.(msg.cascadeValues as Record<string, string[]>)
      } else if (msg.type === 'ERROR') {
        setError(msg.message as string)
        setIsLoading(false)
      }
    }

    return () => {
      w.terminate()
      workerRef.current = null
    }
  }, [])

  const parseFile = useCallback((file: File) => {
    setIsLoading(true)
    setError(null)
    setMeta(null)
    void file.arrayBuffer().then((buffer) => {
      workerRef.current?.postMessage({ type: 'PARSE', buffer }, [buffer])
    })
  }, [])

  const sendFilter = useCallback((filters: Record<string, string[]>) => {
    workerRef.current?.postMessage({ type: 'FILTER', filters })
  }, [])

  const onFilterDone = useCallback((cb: FilterCallback) => {
    filterCallbackRef.current = cb
  }, [])

  const sendCascade = useCallback((filters: Record<string, string[]>, filterOrder: string[]) => {
    workerRef.current?.postMessage({ type: 'CASCADE', filters, filterOrder })
  }, [])

  const onCascadeDone = useCallback((cb: CascadeCallback) => {
    cascadeCallbackRef.current = cb
  }, [])

  const reset = useCallback(() => {
    setMeta(null)
    setError(null)
  }, [])

  return { meta, isLoading, error, parseFile, reset, sendFilter, onFilterDone, sendCascade, onCascadeDone }
}
