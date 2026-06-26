import { useState, useCallback, useEffect, useRef } from 'react'
import type { ExcelMeta, Row } from '../types'

export interface FilterParams {
  version: 1
  activeFilters: Record<string, string[]>
  filterOrder: string[]
  visibleColumns: string[]
  columnOrder: string[]
}

interface UseFiltersReturn {
  filterOrder: string[]
  activeFilters: Record<string, Set<string>>
  filteredRows: Row[]
  visibleColumns: string[]
  columnOrder: string[]
  isFiltering: boolean
  effectiveDistinctValues: Record<string, string[]>
  isCascading: boolean
  toggleCascading: () => void
  toggleValue: (col: string, value: string) => void
  clearFilter: (col: string) => void
  clearAll: () => void
  reorderFilters: (newOrder: string[]) => void
  toggleColumn: (col: string) => void
  reorderColumns: (newOrder: string[]) => void
  saveParams: (filename: string) => void
  applyParams: (params: FilterParams) => void
}

export function useFilters(
  meta: ExcelMeta | null,
  sendFilter: (filters: Record<string, string[]>) => void,
  onFilterDone: (cb: (rows: Row[]) => void) => void,
  sendCascade: (filters: Record<string, string[]>, filterOrder: string[]) => void,
  onCascadeDone: (cb: (cascadeValues: Record<string, string[]>) => void) => void,
): UseFiltersReturn {
  const [filterOrder, setFilterOrder] = useState<string[]>([])
  const [activeFilters, setActiveFilters] = useState<Record<string, Set<string>>>({})
  const [filteredRows, setFilteredRows] = useState<Row[]>([])
  const [visibleColumns, setVisibleColumns] = useState<string[]>([])
  const [columnOrder, setColumnOrder] = useState<string[]>([])
  const [isFiltering, setIsFiltering] = useState(false)
  const [isCascading, setIsCascading] = useState(false)
  const [cascadeValues, setCascadeValues] = useState<Record<string, string[]>>({})

  const metaRef = useRef(meta)
  metaRef.current = meta

  // Register result handlers
  useEffect(() => {
    onFilterDone((rows) => {
      setFilteredRows(rows)
      setIsFiltering(false)
    })
  }, [onFilterDone])

  useEffect(() => {
    onCascadeDone((values) => setCascadeValues(values))
  }, [onCascadeDone])

  // Reset UI state when a new file is loaded
  useEffect(() => {
    if (!meta) {
      setFilteredRows([])
      setIsFiltering(false)
      setCascadeValues({})
      return
    }
    setFilterOrder(meta.columns)
    setActiveFilters({})
    setVisibleColumns(meta.columns)
    setColumnOrder(meta.columns)
    setCascadeValues(meta.distinctValues)
  }, [meta])

  // Send FILTER to worker on activeFilters change
  useEffect(() => {
    if (!metaRef.current) return
    setIsFiltering(true)
    const filters = buildFilters(activeFilters)
    const timer = setTimeout(() => sendFilter(filters), 16)
    return () => clearTimeout(timer)
  }, [activeFilters, sendFilter])

  // Send CASCADE to worker when cascading is on and filters/order change
  useEffect(() => {
    if (!isCascading || !metaRef.current) return
    const filters = buildFilters(activeFilters)
    const timer = setTimeout(() => sendCascade(filters, filterOrder), 16)
    return () => clearTimeout(timer)
  }, [isCascading, activeFilters, filterOrder, sendCascade])

  const toggleCascading = useCallback(() => {
    setIsCascading((prev) => {
      const next = !prev
      if (!next && metaRef.current) {
        // Restore full distinct values when turning cascade off
        setCascadeValues(metaRef.current.distinctValues)
      }
      return next
    })
  }, [])

  const toggleValue = useCallback((col: string, value: string) => {
    setActiveFilters((prev) => {
      const current = new Set(prev[col] ?? [])
      if (current.has(value)) current.delete(value)
      else current.add(value)
      return { ...prev, [col]: current }
    })
  }, [])

  const clearFilter = useCallback((col: string) => {
    setActiveFilters((prev) => {
      const next = { ...prev }
      delete next[col]
      return next
    })
  }, [])

  const clearAll = useCallback(() => setActiveFilters({}), [])
  const reorderFilters = useCallback((newOrder: string[]) => setFilterOrder(newOrder), [])

  const toggleColumn = useCallback((col: string) => {
    setVisibleColumns((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    )
  }, [])

  const reorderColumns = useCallback((newOrder: string[]) => setColumnOrder(newOrder), [])

  const saveParams = useCallback((filename: string) => {
    const params: FilterParams = {
      version: 1,
      activeFilters: Object.fromEntries(
        Object.entries(activeFilters).map(([col, s]) => [col, [...s]])
      ),
      filterOrder,
      visibleColumns,
      columnOrder,
    }
    const blob = new Blob([JSON.stringify(params, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename.endsWith('.json') ? filename : `${filename}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [activeFilters, filterOrder, visibleColumns, columnOrder])

  const applyParams = useCallback((params: FilterParams) => {
    if (!metaRef.current) return
    const valid = new Set(metaRef.current.columns)

    const newFilterOrder = params.filterOrder.filter((c) => valid.has(c))
    if (newFilterOrder.length > 0) setFilterOrder(newFilterOrder)

    const newVisible = params.visibleColumns.filter((c) => valid.has(c))
    if (newVisible.length > 0) setVisibleColumns(newVisible)

    const newColOrder = params.columnOrder.filter((c) => valid.has(c))
    if (newColOrder.length > 0) setColumnOrder(newColOrder)

    const newActive: Record<string, Set<string>> = {}
    for (const [col, vals] of Object.entries(params.activeFilters)) {
      if (valid.has(col) && vals.length > 0) {
        newActive[col] = new Set(vals)
      }
    }
    setActiveFilters(newActive)
  }, [])

  const effectiveDistinctValues = isCascading
    ? cascadeValues
    : (metaRef.current?.distinctValues ?? {})

  return {
    filterOrder,
    activeFilters,
    filteredRows,
    visibleColumns,
    columnOrder,
    isFiltering,
    effectiveDistinctValues,
    isCascading,
    toggleCascading,
    toggleValue,
    clearFilter,
    clearAll,
    reorderFilters,
    toggleColumn,
    reorderColumns,
    saveParams,
    applyParams,
  }
}

function buildFilters(activeFilters: Record<string, Set<string>>): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(activeFilters)
      .filter(([, s]) => s.size > 0)
      .map(([col, s]) => [col, [...s]])
  )
}
