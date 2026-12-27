'use client'

import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { tableFeatures, useTable, type ColumnDef } from '@tanstack/react-table'
import { Button } from '@/components/ui/button'
import { SortButton } from '@/components/ui/table-controls'
import { cn } from '@/lib/utils'

type Value = number | string | null
type Direction = 'asc' | 'desc'
type TableRow<T> = { row: T }

export type SelectionColumn<T> = {
  key: string
  label: string
  direction?: Direction
  value?: (row: T) => Value
  cell: (row: T) => ReactNode
}

export type SelectionSort = { key: string; direction: Direction }

export type SelectionProps<T> = {
  rows: readonly T[]
  rowKey: (row: T) => string | number
  caption: ReactNode
  empty: ReactNode
  columns: readonly SelectionColumn<T>[]
  sort?: SelectionSort | null
  onSortChange?: (sort: SelectionSort | null) => void
  className?: string
  texts?: {
    showMore?: string
    rowCount?: (shown: number, total: number) => string
  }
}

const collator = new Intl.Collator('nb', { numeric: true })
const numberFormat = new Intl.NumberFormat('nb')
const features = tableFeatures({})
const pageSize = 40
const normalize = (value: Value) => typeof value === 'number'
  ? Number.isFinite(value) ? value : null
  : value?.trim() ? value : null

export function compare(a: Value, b: Value, ascending: boolean): number {
  const left = normalize(a)
  const right = normalize(b)
  if (left === null) return right === null ? 0 : 1
  if (right === null) return -1

  const order = typeof left === 'number'
    ? typeof right === 'number' ? (left < right ? -1 : left > right ? 1 : 0) : -1
    : typeof right === 'number' ? 1 : collator.compare(left, right)

  return order === 0 || ascending ? order : -order
}

export function Selection<T>({ rows, rowKey, caption, empty, columns, sort: controlledSort, onSortChange, className, texts }: SelectionProps<T>) {
  const captionId = useId()
  const [localSort, setLocalSort] = useState<SelectionSort | null>(null)
  const [limit, setLimit] = useState(pageSize)
  const firstNewRow = useRef<HTMLTableRowElement>(null)
  const sort = controlledSort === undefined ? localSort : controlledSort
  const sortValue = sort ? columns.find(({ key }) => key === sort.key)?.value : undefined
  if (controlledSort === undefined && localSort && !sortValue) setLocalSort(null)

  const ascending = sort?.direction !== 'desc'
  const data = useMemo(() => {
    const items = rows.map((row) => ({ row, value: sortValue?.(row) ?? null }))
    return sortValue ? items.sort((a, b) => compare(a.value, b.value, ascending)) : items
  }, [rows, sortValue, ascending])
  const columnById = useMemo(() => new Map(columns.map((column) => [`column:${column.key}`, column])), [columns])
  const tableColumns = useMemo((): ColumnDef<typeof features, TableRow<T>>[] =>
    Array.from(columnById.keys(), (id) => ({ id })), [columnById])
  const table = useTable({ features, data, columns: tableColumns, getRowId: ({ row }) => {
    const key = rowKey(row)
    return `${typeof key}:${key}`
  } })
  const visible = table.getRowModel().rows.slice(0, limit)

  useLayoutEffect(() => {
    if (limit > pageSize) firstNewRow.current?.focus()
  }, [limit])

  function toggle(column: SelectionColumn<T>) {
    const initial = column.direction ?? 'asc'
    const other = initial === 'asc' ? 'desc' : 'asc'
    const next: SelectionSort | null = sort?.key !== column.key ? { key: column.key, direction: initial }
      : sort.direction === initial ? { key: column.key, direction: other } : null
    if (controlledSort === undefined) setLocalSort(next)
    onSortChange?.(next)
  }

  if (columns.length === 0) return <div className={className} data-slot="selection">{empty}</div>

  return (
    <div className={cn('min-w-0 max-w-full text-foreground', className)} data-slot="selection">
      <div className="overflow-x-auto rounded-md border border-border focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring" data-slot="selection-scroll" role="region" aria-labelledby={captionId} tabIndex={0}>
        <table className="w-full border-separate border-spacing-0 text-sm" data-slot="selection-table">
          <caption id={captionId} className="px-3 py-2 text-start font-medium wrap-anywhere">{caption}</caption>
          <thead className="bg-muted">
            {table.getHeaderGroups().map(({ id, headers }) => (
              <tr key={id}>
                {headers.map(({ id, column }) => {
                  const definition = columnById.get(column.id)!
                  const direction = sortValue && sort?.key === definition.key ? sort.direction : false
                  return (
                    <th key={id} scope="col" data-column={definition.key} className="min-w-28 border-t border-border px-3 py-2 text-start font-medium wrap-anywhere" aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : undefined}>
                      {definition.value ? <SortButton label={definition.label} direction={direction} onClick={() => toggle(definition)} /> : definition.label}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr><td colSpan={columns.length} className="border-t border-border px-3 py-3 wrap-anywhere" data-slot="selection-empty">{empty}</td></tr>
            ) : visible.map((row, index) => (
              <tr key={row.id} ref={index === limit - pageSize ? firstNewRow : undefined} tabIndex={-1} className="focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                {row.getAllCells().map((cell) => {
                  const definition = columnById.get(cell.column.id)!
                  return <td key={cell.id} data-column={definition.key} className="border-t border-border px-3 py-2 align-top wrap-anywhere">{definition.cell(row.original.row)}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-3 text-sm" data-slot="selection-footer">
        <span role="status" className="text-muted-foreground wrap-anywhere">{texts?.rowCount?.(visible.length, rows.length) ?? `${numberFormat.format(visible.length)} av ${numberFormat.format(rows.length)} rader`}</span>
        {visible.length < rows.length && <Button type="button" variant="outline" onClick={() => setLimit(limit + pageSize)}>{texts?.showMore ?? 'Vis flere'}</Button>}
      </div>
    </div>
  )
}
