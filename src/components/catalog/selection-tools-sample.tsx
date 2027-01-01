import { useState } from 'react'
import { IconX } from '@tabler/icons-react'
import { Selection } from '@/components/assembly/selection'
import { SelectionComparison, type SelectionComparisonProperty } from '@/components/assembly/selection-comparison'
import { SelectionFilters } from '@/components/assembly/selection-filters'
import { Button } from '@/components/ui/button'
import type { FilterComboboxItem } from '@/components/ui/filter-combobox'

const papers = [
  { id: 'laid', name: 'Ivory Laid', finish: 'Textured' },
  { id: 'cotton', name: 'Soft Cotton', finish: 'Textured' },
  { id: 'vellum', name: 'Clear Vellum', finish: 'Smooth' },
]
const finishes = ['Textured', 'Smooth'].map((label) => ({ id: label, category: 'Finish', label }))

export function SelectionFiltersSample() {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<FilterComboboxItem[]>([])
  const visible = papers.filter((paper) => paper.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!filters.length || filters.some((filter) => filter.id === paper.finish)))

  return (
    <div className="specimen-body grid min-w-0 gap-4">
      <SelectionFilters count={query || filters.length ? `${visible.length} of ${papers.length}` : undefined} items={finishes} value={filters} onValueChange={setFilters} query={query} onQueryChange={setQuery}
        onReset={() => { setQuery(''); setFilters([]) }} texts={{
          searchLabel: 'Find paper', searchPlaceholder: 'Name', reset: 'Reset',
          filter: {
            label: 'Finish filters', emptyText: 'No other finishes.',
            triggerLabel: 'Filter', editLabel: (item) => `Edit ${item.label}`,
            markedLabel: (item) => `${item.label} selected. Press Backspace again to remove.`, removeLabel: (item) => `Remove ${item.label}`,
          },
        }} />
      <ul aria-label="Matching papers" className="grid min-w-0 gap-2 text-sm" aria-live="polite">
        {visible.length ? visible.map(({ id, name, finish }) => <li key={id}>{name} · {finish}</li>) : <li>No matching papers.</li>}
      </ul>
    </div>
  )
}

type Entry = { id: string; name: string; group: string; reading?: number | null; note?: string | null }
type Collection = { label: string; group: string; entries: Entry[]; properties: SelectionComparisonProperty<Entry>[] }

const collections: Collection[] = [
  {
    label: 'Print proofs', group: 'Stock',
    entries: [
      { id: 'A1', name: 'Ridge', group: 'Cotton', reading: 0, note: 'Letter edges hold at small sizes.' },
      { id: 'A2', name: 'Ridge', group: 'Vellum', note: '  ' },
      { id: 'A3', name: 'Shadow plate', group: 'Linen', reading: 2, note: 'Ultrafineletterpressregistration' },
    ],
    properties: [
      { key: 'stock', label: 'Paper stock', cell: (entry) => entry.group },
      { key: 'defects', label: 'Print defects', cell: (entry) => entry.reading },
      { key: 'notes', label: 'Notes', cell: (entry) => entry.note },
    ],
  },
  {
    label: 'Stations', group: 'Terrain',
    entries: [
      { id: 'A1', name: 'North bank', group: 'Valley', reading: 0, note: 'Cove' },
      { id: 'A2', name: 'North bank', group: 'Highland', reading: null, note: null },
      { id: 'A3', name: 'South pier', group: 'Coast', reading: 2.5, note: 'Windbreak' },
    ],
    properties: [
      { key: 'terrain', label: 'Terrain', cell: (entry) => entry.group },
      { key: 'rain', label: 'Rainfall', cell: (entry) => entry.reading == null || entry.reading === 0 ? entry.reading : `${entry.reading} mm` },
      { key: 'site', label: 'Site', cell: (entry) => entry.note },
    ],
  },
]

export function SelectionComparisonSample() {
  const [index, setIndex] = useState(0)
  return (
    <div className="specimen-body grid min-w-0 gap-4">
      <div role="group" aria-label="Collection" className="flex flex-wrap gap-2">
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
      <SelectionFilters count={`${visible.length} of ${entries.length}`} items={options} value={filters} onValueChange={setFilters} query={query} onQueryChange={setQuery}
        singlePerCategory onReset={() => { setQuery(''); setFilters([]) }} texts={{
          searchLabel: `Find ${label.toLowerCase()}`, reset: 'Reset',
          filter: { label: group, triggerLabel: 'Filter', emptyText: 'No other choices.', editLabel: (item) => `Edit ${item.label}`, markedLabel: (item) => `${item.label} selected. Press Backspace again to remove.`, removeLabel: (item) => `Remove ${item.label}` },
        }} />
      <Selection rows={visible} rowKey={(entry) => entry.id} caption={label} empty="No matching entries."
        columns={[
          { key: 'name', label: 'Name', cell: (entry) => entry.name },
          { key: 'reference', label: 'Reference', value: (entry) => entry.id, cell: (entry) => entry.id },
          { key: 'compare', label: 'Compare', cell: (entry) => (
            <Button size="sm" variant="outline" aria-label={`Compare ${entry.name} (${entry.id})`}
              aria-pressed={selected.includes(entry.id)} onClick={() => toggle(entry.id)}>Compare</Button>
          ) },
        ]} texts={{ rowCount: (shown, total) => `${shown} of ${total} entries` }} />
      <SelectionComparison rows={rows} rowKey={(entry) => entry.id} rowLabel={(entry) => (
        <div className="grid min-w-0 justify-items-start gap-1">
          <span>{entry.name}</span><span className="text-muted-foreground">{entry.id}</span>
          <Button size="icon-xs" variant="ghost" aria-label={`Remove ${entry.name} (${entry.id}) from comparison`}
            onClick={(event) => {
              event.currentTarget.closest<HTMLElement>('[data-slot="selection-comparison"]')?.focus({ preventScroll: true })
              toggle(entry.id)
            }}><IconX aria-hidden="true" /></Button>
        </div>
      )} properties={properties} caption={<>Selected entries · <span>{hidden} hidden</span></>}
        empty="Choose entries to compare." unknown="Unknown" />
    </>
  )
}
