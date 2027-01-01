import { useState } from 'react'
import { createSortedRowModel, rowSortingFeature, sortFn_text, tableFeatures, useTable, type ColumnDef } from '@tanstack/react-table'
import { SearchFilter, SortButton } from '@/components/ui/table-controls'

type Stock = { material: string; sheets: number }

const stock = [
  { material: 'Lin', sheets: 18 },
  { material: 'Bristol', sheets: 32 },
  { material: 'Pergament', sheets: 12 },
  { material: 'Bomull', sheets: 24 },
]
const materials = stock.map(({ material }) => material).sort()
const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel(), sortFns: { text: sortFn_text } })
const columns: ColumnDef<typeof features, Stock>[] = [
  { accessorKey: 'material', header: 'Materiale', sortDescFirst: false, sortFn: 'text' },
  { accessorKey: 'sheets', header: 'Ark', sortDescFirst: false },
]

export function TableSample() {
  const [material, setMaterial] = useState('')
  const data = material ? stock.filter((row) => row.material === material) : stock
  const table = useTable({ features, data, columns })

  return (
    <div className="specimen-body">
      <SearchFilter items={materials} value={material} onValueChange={setMaterial} label="Søk i materialer" emptyText="Ingen materialer funnet." triggerLabel="Alle varer" clearLabel="Fjern materialfilter" />
      <div className="stock-scroll" role="region" aria-label="Lagertabell" tabIndex={0}>
        <table className="stock-table" aria-label="Verkstedlager">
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
      <p className="text-sm text-muted-foreground" role="status">{data.length} av {stock.length} materialer</p>
    </div>
  )
}
