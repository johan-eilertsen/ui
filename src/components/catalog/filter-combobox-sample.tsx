import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { FilterCombobox, type FilterComboboxItem } from '@/components/ui/filter-combobox'

const tabs = ['Materiale', 'Overflate', 'Format', 'Lager'].map(label => ({ id: label, label }))
const choices: readonly FilterComboboxItem[] = [
  { id: 'cotton', category: 'Materiale', label: 'Bomullspapir' },
  { id: 'linen', category: 'Materiale', label: 'Linpapp' },
  { id: 'long', category: 'Materiale', label: 'Ubleket, kraftig bomullspapir med håndrevet kant' },
  { id: 'matte', category: 'Overflate', label: 'Matt' },
  { id: 'satin', category: 'Overflate', label: 'Silkematt' },
  { id: 'small', category: 'Format', label: 'A5-ark' },
  { id: 'large', category: 'Format', label: 'A3-ark' },
  { id: 'ready', category: 'Lager', label: 'På lager' },
  { id: 'order', category: 'Lager', label: 'Bestillingsvare' },
].map(item => ({ ...item, tab: item.category }))

export function FilterComboboxSample() {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState<FilterComboboxItem[]>([])
  const [inputValue, setInputValue] = useState('')
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const query = inputValue.trim().toLowerCase()
  const items = choices.filter(({ label, category }) => `${label} ${category}`.toLowerCase().includes(query))

  function reset() {
    setValue([])
    setInputValue('')
    setOpen(false)
    setEditingId(null)
    input.current?.focus({ preventScroll: true })
  }

  return (
    <div className="specimen-body">
      <div className="finish-field">
        <label htmlFor={id}>Verkstedfiltre</label>
        <FilterCombobox
          id={id} tabs={tabs} inputRef={input} items={items} value={value}
          inputValue={inputValue} open={open} editingId={editingId}
          onValueChange={setValue} onInputValueChange={setInputValue}
          onOpenChange={setOpen} onEditingIdChange={setEditingId}
          texts={{
            label: 'Verkstedfiltre', tabsLabel: 'Filtergrupper', allLabel: 'Alle', placeholder: 'Søk',
            triggerLabel: 'Vis filtervalg', emptyText: 'Ingen treff.',
            editLabel: (item) => `Endre ${item.category.toLowerCase()} for ${item.label}`,
            markedLabel: (item) => `${item.label} er markert. Trykk på slettetasten igjen for å fjerne valget.`, removeLabel: (item) => `Fjern ${item.category.toLowerCase()} for ${item.label}`,
          }}
        />
        <p role="status">{value.length} {value.length === 1 ? 'filter valgt' : 'filtre valgt'}</p>
        <div>
          <Button type="button" variant="outline" size="sm" disabled={!value.length && !inputValue && !open} onClick={reset}>
            Nullstill
          </Button>
        </div>
      </div>
    </div>
  )
}
