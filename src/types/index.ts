export type Row = Record<string, string>

export interface ExcelMeta {
  columns: string[]
  distinctValues: Record<string, string[]>
  rowCount: number
}
