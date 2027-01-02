import { useState } from 'react'
import { IconX } from '@tabler/icons-react'
import { Selection } from '@/components/assembly/selection'
import { SelectionComparison, type SelectionComparisonProperty } from '@/components/assembly/selection-comparison'
import { SelectionFilters } from '@/components/assembly/selection-filters'
import { Button } from '@/components/ui/button'
import type { FilterComboboxItem } from '@/components/ui/filter-combobox'

const papers = [
  { id: 'laid', name: 'Elfenbenshvitt', finish: 'Strukturert' },
  { id: 'cotton', name: 'Myk bomull', finish: 'Strukturert' },
  { id: 'vellum', name: 'Klart pergament', finish: 'Glatt' },
]
const finishes = ['Strukturert', 'Glatt'].map((label) => ({ id: label, category: 'Overflate', label }))

export function SelectionFiltersSample() {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<FilterComboboxItem[]>([])
  const visible = papers.filter((paper) => paper.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!filters.length || filters.some((filter) => filter.id === paper.finish)))

  return (
    <div className="specimen-body grid min-w-0 gap-4">
      <SelectionFilters count={query || filters.length ? `${visible.length} av ${papers.length}` : undefined} items={finishes} value={filters} onValueChange={setFilters} query={query} onQueryChange={setQuery}
        onReset={() => { setQuery(''); setFilters([]) }} texts={{
          searchLabel: 'Finn papir', searchPlaceholder: 'Navn', reset: 'Nullstill', more: 'Filterhandlinger', clearText: 'Tøm søket', clearChoices: 'Fjern valgte filtre',
          filter: {
            label: 'Overflatefilter', emptyText: 'Ingen flere overflater.',
            triggerLabel: 'Filtrer', editLabel: (item) => `Endre ${item.label}`,
            markedLabel: (item) => `${item.label} er markert. Trykk på slettetasten igjen for å fjerne valget.`, removeLabel: (item) => `Fjern ${item.label}`,
          },
        }} />
      <ul aria-label="Papirtreff" className="grid min-w-0 gap-2 text-sm" aria-live="polite">
        {visible.length ? visible.map(({ id, name, finish }) => <li key={id}>{name} · {finish}</li>) : <li>Ingen papirtyper funnet.</li>}
      </ul>
    </div>
  )
}

type Entry = { id: string; name: string; group: string; reading?: number | null; note?: string | null }
type Collection = { label: string; group: string; entries: Entry[]; properties: SelectionComparisonProperty<Entry>[] }

const collections: Collection[] = [
  {
    label: 'Prøvetrykk', group: 'Lager',
    entries: [
      { id: 'A1', name: 'Åsrygg', group: 'Bomull', reading: 0, note: 'Bokstavene er tydelige også i små størrelser.' },
      { id: 'A2', name: 'Åsrygg', group: 'Pergament', note: '  ' },
      { id: 'A3', name: 'Skyggeplate', group: 'Lin', reading: 2, note: 'Presisjonsjusteringavboktrykk' },
    ],
    properties: [
      { key: 'stock', label: 'Papirtype', cell: (entry) => entry.group },
      { key: 'defects', label: 'Trykkfeil', cell: (entry) => entry.reading },
      { key: 'notes', label: 'Merknader', cell: (entry) => entry.note },
    ],
  },
  {
    label: 'Stasjoner', group: 'Terreng',
    entries: [
      { id: 'A1', name: 'Nordbredden', group: 'Dal', reading: 0, note: 'Vik' },
      { id: 'A2', name: 'Nordbredden', group: 'Fjell', reading: null, note: null },
      { id: 'A3', name: 'Sørbrygga', group: 'Kyst', reading: 2.5, note: 'Levegg' },
    ],
    properties: [
      { key: 'terrain', label: 'Terreng', cell: (entry) => entry.group },
      { key: 'rain', label: 'Nedbør', cell: (entry) => entry.reading == null || entry.reading === 0 ? entry.reading : `${entry.reading.toLocaleString('nb-NO')} mm` },
      { key: 'site', label: 'Sted', cell: (entry) => entry.note },
    ],
  },
]

export function SelectionComparisonSample() {
  const [index, setIndex] = useState(0)
  return (
    <div className="specimen-body grid min-w-0 gap-4">
      <div role="group" aria-label="Samling" className="flex flex-wrap gap-2">
        {collections.map(({ label }, i) => (
          <Button key={label} variant={index === i ? 'secondary' : 'outline'} aria-pressed={index === i} onClick={() => setIndex(i)}>{label}</Button>
        ))}
      </div>
      <CollectionSample key={index} collection={collections[index]!} />
    </div>
  )
}

function CollectionSample({ collection: { label, group, entries, properties } }: { collection: Collection }) {
  const [selected, setSelected] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<FilterComboboxItem[]>([])
  const options = entries.map((entry) => ({ id: entry.group, label: entry.group, category: group }))
  const visible = entries.filter((entry) => `${entry.name} ${entry.id}`.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!filters.length || filters.some((filter) => filter.id === entry.group)))
  const rows = selected.flatMap((id) => entries.filter((entry) => entry.id === id))
  const hidden = selected.filter((id) => !visible.some((entry) => entry.id === id)).length

  function toggle(id: string) {
    setSelected((ids) => ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id])
  }

  return (
    <>
      <SelectionFilters count={`${visible.length} av ${entries.length}`} items={options} value={filters} onValueChange={setFilters} query={query} onQueryChange={setQuery}
        singlePerCategory onReset={() => { setQuery(''); setFilters([]) }} texts={{
          searchLabel: `Finn ${label.toLowerCase()}`, reset: 'Nullstill', more: 'Filterhandlinger', clearText: 'Tøm søket', clearChoices: 'Fjern valgte filtre',
          filter: { label: group, triggerLabel: 'Filtrer', emptyText: 'Ingen flere valg.', editLabel: (item) => `Endre ${item.label}`, markedLabel: (item) => `${item.label} er markert. Trykk på slettetasten igjen for å fjerne valget.`, removeLabel: (item) => `Fjern ${item.label}` },
        }} />
      <Selection rows={visible} rowKey={(entry) => entry.id} caption={label} empty="Ingen treff."
        columns={[
          { key: 'name', label: 'Navn', cell: (entry) => entry.name },
          { key: 'reference', label: 'Referanse', value: (entry) => entry.id, cell: (entry) => entry.id },
          { key: 'compare', label: 'Sammenlign', cell: (entry) => (
            <Button size="sm" variant="outline" aria-label={`Sammenlign ${entry.name} (${entry.id})`}
              aria-pressed={selected.includes(entry.id)} onClick={() => toggle(entry.id)}>Sammenlign</Button>
          ) },
        ]} texts={{ rowCount: (shown, total) => `${shown} av ${total} oppføringer` }} />
      <SelectionComparison rows={rows} rowKey={(entry) => entry.id} rowLabel={(entry) => (
        <div className="grid min-w-0 justify-items-start gap-1">
          <span>{entry.name}</span><span className="text-muted-foreground">{entry.id}</span>
          <Button size="icon-xs" variant="ghost" aria-label={`Fjern ${entry.name} (${entry.id}) fra sammenligningen`}
            onClick={(event) => {
              event.currentTarget.closest<HTMLElement>('[data-slot="selection-comparison"]')?.focus({ preventScroll: true })
              toggle(entry.id)
            }}><IconX aria-hidden="true" /></Button>
        </div>
      )} properties={properties} caption={<>Valgte oppføringer · <span>{hidden} skjult</span></>}
        empty="Velg oppføringer du vil sammenligne." unknown="Ukjent" />
    </>
  )
}
