import { useState } from 'react'
import { FileUpload } from './components/FileUpload'
import { AppLayout } from './components/AppLayout'
import { FilterPanel } from './components/FilterPanel'
import { DataTable } from './components/DataTable'
import { StatsPanel } from './components/StatsPanel'
import { useExcelData } from './hooks/useExcelData'
import { useFilters } from './hooks/useFilters'
import './index.css'

function App() {
  const [fileName, setFileName] = useState('')
  const { meta, isLoading, error, parseFile, reset, sendFilter, onFilterDone, sendCascade, onCascadeDone } = useExcelData()
  const {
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
  } = useFilters(meta, sendFilter, onFilterDone, sendCascade, onCascadeDone)

  function handleFile(file: File) {
    setFileName(file.name)
    parseFile(file)
  }

  function handleReset() {
    reset()
    setFileName('')
  }

  if (!meta) {
    return <FileUpload onFile={handleFile} isLoading={isLoading} error={error} />
  }

  return (
    <AppLayout
      fileName={fileName}
      onReset={handleReset}
filterPanel={
        <FilterPanel
          filterOrder={filterOrder}
          distinctValues={effectiveDistinctValues}
          activeFilters={activeFilters}
          isCascading={isCascading}
          onToggleCascade={toggleCascading}
          onToggle={toggleValue}
          onClear={clearFilter}
          onClearAll={clearAll}
          onReorder={reorderFilters}
          onSave={saveParams}
          onLoad={applyParams}
        />
      }
      dataPanel={
        <DataTable
          rows={filteredRows}
          columnOrder={columnOrder}
          visibleColumns={visibleColumns}
          allColumns={meta.columns}
          isFiltering={isFiltering}
          onToggleColumn={toggleColumn}
          onReorderColumns={reorderColumns}
        />
      }
      statsPanel={
        <StatsPanel
          filteredRows={filteredRows}
          filterOrder={filterOrder}
          distinctValues={meta.distinctValues}
          activeFilters={activeFilters}
        />
      }
    />
  )
}

export default App
