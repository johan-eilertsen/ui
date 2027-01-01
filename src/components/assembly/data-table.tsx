'use client'

import type { ReactNode } from 'react'
import type { FilterComboboxItem } from '@/components/ui/filter-combobox'
import { TableFilter, type SelectionFiltersProps } from './selection-filters'
import { Selection, type SelectionProps } from './selection'

export function ControlGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} data-slot="control-group"
      className="flex min-w-0 items-center gap-2 overflow-x-auto p-1 [&>*]:h-[var(--control-height)] [&>*]:shrink-0">
      {children}
    </div>
  )
}

export type DataTableProps<Row, Choice extends FilterComboboxItem> = SelectionProps<Row> & {
  filter: Omit<SelectionFiltersProps<Choice>, 'count'>
  matches: (row: Row, query: string, selected: readonly Choice[]) => boolean
  resultLabel: (filtered: number, total: number) => string
}

export function DataTable<Row, Choice extends FilterComboboxItem>({
  rows, filter, matches, resultLabel, ...table
}: DataTableProps<Row, Choice>) {
  const visible = rows.filter(row => matches(row, filter.query, filter.value))
  return (
    <div className="grid min-w-0 gap-3" data-slot="data-table">
      <TableFilter {...filter} count={resultLabel(visible.length, rows.length)} />
      <Selection {...table} rows={visible} />
    </div>
  )
}
