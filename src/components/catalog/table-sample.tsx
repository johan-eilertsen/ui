import { useState } from 'react'
import { createSortedRowModel, rowSortingFeature, sortFn_text, tableFeatures, useTable, type ColumnDef } from '@tanstack/react-table'
import { SearchFilter, SortButton } from '@/components/ui/table-controls'

type Stock = { material: string; sheets: number }

const stock = [
  { material: 'Linen', sheets: 18 },
  { material: 'Bristol', sheets: 32 },
  { material: 'Vellum', sheets: 12 },
  { material: 'Cotton', sheets: 24 },
]
const materials = stock.map(({ material }) => material).sort()
const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel(), sortFns: { text: sortFn_text } })
const columns: ColumnDef<typeof features, Stock>[] = [
  { accessorKey: 'material', header: 'Material', sortDescFirst: false, sortFn: 'text' },
  { accessorKey: 'sheets', header: 'Sheets', sortDescFirst: false },
]

export function TableSample() {
  const [material, setMaterial] = useState('')
  const data = material ? stock.filter((row) => row.material === material) : stock
  const table = useTable({ features, data, columns })

  return (
    <div className="specimen-body">
      <SearchFilter items={materials} value={material} onValueChange={setMaterial} label="Search materials" emptyText="No matching materials." triggerLabel="All materials" clearLabel="Clear material filter" />
      <div className="stock-scroll" role="region" aria-label="Stock table" tabIndex={0}>
        <table className="stock-table" aria-label="Workshop stock">
          <thead>
            {table.getHeaderGroups().map(({ id, headers }) => (
              <tr key={id}>
                {headers.map(({ id, column }) => {
                  const direction = column.getIsSorted()
                  return (
                    <th key={id} scope="col" aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : undefined}>
                      <SortButton label={String(column.columnDef.header)} direction={direction} onClick={() => column.toggleSorting()} />
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getAllCells().map((cell) => <td key={cell.id}>{String(cell.getValue())}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted-foreground" role="status">{data.length} of {stock.length} materials</p>
    </div>
  )
}
