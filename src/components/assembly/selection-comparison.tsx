'use client'

import { useId, useMemo, type ReactNode } from 'react'
import { tableFeatures, useTable, type ColumnDef } from '@tanstack/react-table'
import { cn } from '@/lib/utils'

export type SelectionComparisonProperty<T> = {
  key: string
  label: ReactNode
  cell: (row: T) => ReactNode
}

export type SelectionComparisonProps<T> = {
  rows: readonly T[]
  rowKey: (row: T) => string | number
  rowLabel: (row: T) => ReactNode
  properties: readonly SelectionComparisonProperty<T>[]
  caption: ReactNode
  empty: ReactNode
  unknown?: ReactNode
  className?: string
}

const features = tableFeatures({})
const propertyColumn = 'property'
const cellClass = 'border-t border-border px-0.5 py-2 align-top hyphens-auto wrap-anywhere min-[360px]:px-2 sm:px-3'
const heading = `${cellClass} text-start font-medium`

export function SelectionComparison<T>({
  rows, rowKey, rowLabel, properties, caption, empty, unknown = '—', className,
}: SelectionComparisonProps<T>) {
  const captionId = useId()
  const data = useMemo(() => Array.from(properties), [properties])
  const byId = useMemo(() => new Map<string, { row: T }>(rows.map((row) => {
    const key = rowKey(row)
    return [`${typeof key}:${key}`, { row }]
  })), [rows, rowKey])
  const columns = useMemo((): ColumnDef<typeof features, SelectionComparisonProperty<T>>[] => [
    { id: propertyColumn }, ...Array.from(byId.keys(), (id) => ({ id })),
  ], [byId])
  const table = useTable({ features, data, columns, getRowId: (property) => property.key })
  const hasComparison = rows.length > 0 && properties.length > 0
  const compact = byId.size <= 2

  return (
    <div className={cn('min-w-0 max-w-full overflow-x-auto rounded-md border border-border text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring', className)}
      data-slot="selection-comparison" role="region" aria-labelledby={captionId} tabIndex={0}>
      <table className={cn('w-full border-separate border-spacing-0 text-sm', compact && 'table-fixed')}>
        <caption id={captionId} className="px-3 py-2 text-start font-medium wrap-anywhere">{caption}</caption>
        {hasComparison && <thead className="bg-muted">
          {table.getHeaderGroups().map(({ id, headers }) => (
            <tr key={id}>
              {headers.map(({ id, column }) => column.id === propertyColumn
                ? <td key={id} className={cn(heading, compact ? 'w-1/3 min-[360px]:w-1/4' : 'min-w-28')} />
                : <th key={id} scope="col" className={cn(heading, !compact && 'min-w-28')}>{rowLabel(byId.get(column.id)!.row)}</th>)}
            </tr>
          ))}
        </thead>}
        <tbody>
          {hasComparison ? table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getAllCells().map(({ id, column }) => {
                if (column.id === propertyColumn) return <th key={id} scope="row" className={heading}>{row.original.label}</th>
                const value = row.original.cell(byId.get(column.id)!.row)
                const missing = value == null || (typeof value === 'string' && !value.trim())
                return <td key={id} className={cellClass}>{missing ? unknown : value}</td>
              })}
            </tr>
          )) : <tr><td className="border-t border-border px-3 py-3 wrap-anywhere">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
