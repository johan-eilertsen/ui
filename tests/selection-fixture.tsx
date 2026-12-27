import { useState } from 'react'
import { Selection, type SelectionColumn, type SelectionSort } from '@/components/assembly/selection'
import { Button } from '@/components/ui/button'

type Observation = { id: string | number; name: string; signal: number | null }

const nearField: readonly Observation[] = [
  { id: 'far-edge', name: 'Årglimt 1', signal: null },
  { id: 0, name: 'Æterfelt 10', signal: 0 },
  { id: '0', name: 'Æterfelt 2', signal: 0 },
  { id: 'rim', name: 'Øyrand 2', signal: 12 },
  { id: 'overload', name: 'Rimdis', signal: Infinity },
  { id: 'unnamed', name: ' ', signal: -2 },
  { id: 'bad-reading', name: 'Sigd', signal: NaN },
  { id: 'quiet', name: 'Ekstremtlangtstjerneobservasjonsnavn', signal: 1300 },
]
const sightings: readonly Observation[] = Object.freeze([
  ...nearField,
  ...Array.from({ length: 77 }, (_, index) => ({ id: `tide-${index}`, name: `Stjerneskjell ${index + 1}`, signal: index + 1 })),
  { id: 'afterglow', name: 'Etterglød', signal: -20 },
])
const numberFormat = new Intl.NumberFormat('nb')

function Marker({ name }: { name: string }) {
  const [marked, setMarked] = useState(false)
  return <Button size="sm" variant="outline" aria-pressed={marked} onClick={() => setMarked(!marked)}>Merk {name}</Button>
}

export function SelectionFixture() {
  const [rows, setRows] = useState(sightings)
  const [sort, setSort] = useState<SelectionSort | null>({ key: 'signal', direction: 'asc' })
  const [reverseSignal, setReverseSignal] = useState(false)
  const [moveSignal, setMoveSignal] = useState(false)
  const [showSignal, setShowSignal] = useState(true)
  const [sortSignal, setSortSignal] = useState(true)
  const signal: SelectionColumn<Observation> = {
    key: 'signal', label: 'Styrke', direction: 'desc',
    value: sortSignal ? ({ signal }) => reverseSignal && signal !== null ? -signal : signal : undefined,
    cell: ({ signal }) => <><span className="observation-label">Styrke: </span>{signal !== null && Number.isFinite(signal) ? numberFormat.format(signal) : '—'}</>,
  }
  const name: SelectionColumn<Observation> = { key: 'name', label: 'Navn', value: (row) => row.name, cell: (row) => row.name.trim() || 'Uten navn' }
  const mark: SelectionColumn<Observation> = { key: 'mark', label: 'Merking', cell: (row) => String(row.id) === '0' ? <Marker name={row.name} /> : '—' }
  const columns = showSignal ? moveSignal ? [signal, name, mark] : [name, signal, mark] : [name, mark]
  const visibleSort = showSignal && sortSignal && sort?.key === 'signal' ? sort.direction : null

  return (
    <main lang="nb" className="observation-list grid min-w-0 gap-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setRows(nearField)}>Velg nærfelt</Button>
        <Button onClick={() => setRows(sightings)}>Velg alle</Button>
        <Button onClick={() => setRows([{ id: 'new', name: 'Ny refleks', signal: -100 }, ...sightings])}>Legg til refleks</Button>
        <Button onClick={() => setReverseSignal(!reverseSignal)}>Bytt grunnlag</Button>
        <Button onClick={() => setMoveSignal(!moveSignal)}>Flytt kolonne</Button>
        <Button onClick={() => setShowSignal(!showSignal)}>{showSignal ? 'Skjul styrke' : 'Vis styrke'}</Button>
        <Button onClick={() => setSortSignal(!sortSignal)}>{sortSignal ? 'Lås styrke' : 'Sorter styrke'}</Button>
        <Button onClick={() => setRows([])}>Tøm listen</Button>
        <Button onClick={() => setSort({ key: 'unknown', direction: 'desc' })}>Gjenopprett visning</Button>
      </div>
      <div className="observation-sort flex flex-wrap gap-2" role="group" aria-label="Sorter etter signalstyrke">
        <Button variant="outline" aria-pressed={visibleSort === 'desc'} disabled={!showSignal || !sortSignal} onClick={() => setSort({ key: 'signal', direction: 'desc' })}>Høyest</Button>
        <Button variant="outline" aria-pressed={visibleSort === 'asc'} disabled={!showSignal || !sortSignal} onClick={() => setSort({ key: 'signal', direction: 'asc' })}>Lavest</Button>
        <Button variant="outline" aria-pressed={sort === null} onClick={() => setSort(null)}>Kilderekkefølge</Button>
      </div>
      <Selection rows={rows} rowKey={(row) => row.id} caption="Stjerneobservasjoner" empty={<span>Ingen observasjoner.</span>} columns={columns} sort={sort} onSortChange={setSort} />
    </main>
  )
}
