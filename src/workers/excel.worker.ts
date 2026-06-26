import * as XLSX from 'xlsx'

type Row = Record<string, string>

type WorkerIn =
  | { type: 'PARSE'; buffer: ArrayBuffer }
  | { type: 'FILTER'; filters: Record<string, string[]> }
  | { type: 'CASCADE'; filters: Record<string, string[]>; filterOrder: string[] }

type WorkerOut =
  | { type: 'PARSE_DONE'; columns: string[]; distinctValues: Record<string, string[]>; rowCount: number }
  | { type: 'FILTER_DONE'; rows: Row[] }
  | { type: 'CASCADE_DONE'; cascadeValues: Record<string, string[]> }
  | { type: 'ERROR'; message: string }

const ctx = self as unknown as DedicatedWorkerGlobalScope

let allRows: Row[] = []

function send(msg: WorkerOut) {
  ctx.postMessage(msg)
}

function sortedDistinct(rows: Row[], col: string): string[] {
  const seen = new Set<string>()
  for (const row of rows) seen.add(row[col] ?? '')
  return [...seen].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  )
}

ctx.onmessage = (e: MessageEvent<WorkerIn>) => {
  const msg = e.data

  if (msg.type === 'PARSE') {
    try {
      const workbook = XLSX.read(msg.buffer, { type: 'array' })
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })

      if (rawRows.length === 0) {
        allRows = []
        send({ type: 'PARSE_DONE', columns: [], distinctValues: {}, rowCount: 0 })
        return
      }

      const columns = Object.keys(rawRows[0])
      allRows = rawRows.map(
        (row) => Object.fromEntries(columns.map((col) => [col, String(row[col] ?? '')])) as Row
      )

      const distinctValues: Record<string, string[]> = {}
      for (const col of columns) distinctValues[col] = sortedDistinct(allRows, col)

      send({ type: 'PARSE_DONE', columns, distinctValues, rowCount: allRows.length })
    } catch (err) {
      send({ type: 'ERROR', message: String(err) })
    }

  } else if (msg.type === 'FILTER') {
    const { filters } = msg
    const entries = Object.entries(filters).filter(([, vals]) => vals.length > 0)

    let rows: Row[]
    if (entries.length === 0) {
      rows = allRows
    } else {
      const filterSets = entries.map(([col, vals]) => ({ col, set: new Set(vals) }))
      rows = allRows.filter((row) => filterSets.every(({ col, set }) => set.has(row[col])))
    }

    send({ type: 'FILTER_DONE', rows })

  } else if (msg.type === 'CASCADE') {
    const { filters, filterOrder } = msg
    const cascadeValues: Record<string, string[]> = {}

    // Walk down filterOrder: each column sees rows filtered by all active columns above it
    let currentRows = allRows
    for (const col of filterOrder) {
      cascadeValues[col] = sortedDistinct(currentRows, col)

      const colVals = filters[col]
      if (colVals && colVals.length > 0) {
        const colSet = new Set(colVals)
        currentRows = currentRows.filter((row) => colSet.has(row[col] ?? ''))
      }
    }

    send({ type: 'CASCADE_DONE', cascadeValues })
  }
}
