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
const stackedPart = '@max-md/comparison:block'
const stackedRow = '@max-md/comparison:relative @max-md/comparison:grid @max-md/comparison:grid-cols-2'
const stackedCell = '@max-md/comparison:min-w-0 @max-md/comparison:px-2'

export function SelectionComparison<T>({
  rows, rowKey, rowLabel, properties, caption, empty, unknown = '—', className,
}: SelectionComparisonProps<T>) {
  const captionId = useId()
  const data = useMemo(() => Array.from(properties), [properties])
  const byId = useMemo(() => new Map<string, { row: T; headerId: string }>(rows.map((row, index) => {
    const key = rowKey(row)
    return [`${typeof key}:${key}`, { row, headerId: `${captionId}-choice-${index}` }]
  })), [captionId, rows, rowKey])
  const columns = useMemo((): ColumnDef<typeof features, SelectionComparisonProperty<T>>[] => [
    { id: propertyColumn }, ...Array.from(byId.keys(), (id) => ({ id })),
  ], [byId])
  const table = useTable({ features, data, columns, getRowId: (property) => property.key })
  const hasComparison = rows.length > 0 && properties.length > 0
  const compact = byId.size <= 2
  const stacked = byId.size === 2

  return (
    <div className={cn('min-w-0 max-w-full overflow-x-auto rounded-md border border-border text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring', stacked && '@container/comparison', className)}
      data-slot="selection-comparison" role="region" aria-labelledby={captionId} tabIndex={0}>
      <table role="table" className={cn('w-full border-separate border-spacing-0 text-sm', compact && 'table-fixed', stacked && stackedPart)}>
        <caption id={captionId} className={cn('px-3 py-2 text-start font-medium wrap-anywhere', stacked && stackedPart)}>{caption}</caption>
        {hasComparison && <thead role="rowgroup" className={cn('bg-muted', stacked && stackedPart)}>
          {table.getHeaderGroups().map(({ id, headers }) => (
            <tr key={id} role="row" className={cn(stacked && stackedRow)}>
              {headers.map(({ id, column }) => {
                if (column.id === propertyColumn) return <td key={id} role="cell" className={cn(heading, compact ? 'w-1/3 min-[360px]:w-1/4' : 'min-w-28', stacked && '@max-md/comparison:sr-only')} />
                const { row, headerId } = byId.get(column.id)!
                return <th key={id} id={headerId} role="columnheader" scope="col" className={cn(heading, !compact && 'min-w-28', stacked && stackedCell)}>{rowLabel(row)}</th>
              })}
            </tr>
          ))}
        </thead>}
        <tbody role="rowgroup" className={cn(stacked && stackedPart)}>
          {hasComparison ? table.getRowModel().rows.map((row) => {
            const propertyId = `${captionId}-property-${row.index}`
            return <tr key={row.id} role="row" className={cn(stacked && stackedRow)}>
              {row.getAllCells().map(({ id, column }) => {
                if (column.id === propertyColumn) return <th key={id} id={propertyId} role="rowheader" scope="row" className={cn(heading, stacked && stackedCell, stacked && '@max-md/comparison:col-span-full @max-md/comparison:pb-0')}>{row.original.label}</th>
                const { row: choice, headerId } = byId.get(column.id)!
                const value = row.original.cell(choice)
                const missing = value == null || (typeof value === 'string' && !value.trim())
                return <td key={id} role="cell" headers={`${propertyId} ${headerId}`} className={cn(cellClass, stacked && stackedCell, stacked && '@max-md/comparison:border-t-0 @max-md/comparison:pt-1')}>{missing ? unknown : value}</td>
              })}
            </tr>
          }) : <tr role="row"><td role="cell" className="border-t border-border px-3 py-3 wrap-anywhere">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
