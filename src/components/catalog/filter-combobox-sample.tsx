import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { FilterCombobox, type FilterComboboxItem } from '@/components/ui/filter-combobox'

const tabs = ['Material', 'Finish', 'Format', 'Stock'].map(label => ({ id: label, label }))
const choices: readonly FilterComboboxItem[] = [
  { id: 'cotton', category: 'Material', label: 'Cotton paper' },
  { id: 'linen', category: 'Material', label: 'Linen board' },
  { id: 'long', category: 'Material', label: 'Unbleached heavyweight cotton rag paper with deckled edges' },
  { id: 'matte', category: 'Finish', label: 'Matte finish' },
  { id: 'satin', category: 'Finish', label: 'Satin finish' },
  { id: 'small', category: 'Format', label: 'A5 sheets' },
  { id: 'large', category: 'Format', label: 'A3 sheets' },
  { id: 'ready', category: 'Stock', label: 'In stock' },
  { id: 'order', category: 'Stock', label: 'Made to order' },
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
        <label htmlFor={id}>Workshop filters</label>
        <FilterCombobox
          id={id} tabs={tabs} inputRef={input} items={items} value={value}
          inputValue={inputValue} open={open} editingId={editingId}
          onValueChange={setValue} onInputValueChange={setInputValue}
          onOpenChange={setOpen} onEditingIdChange={setEditingId}
          texts={{
            label: 'Workshop filters', tabsLabel: 'Choice groups', allLabel: 'All', placeholder: 'Search',
            triggerLabel: 'Show workshop choices', emptyText: 'No matching choices.',
            editLabel: (item) => `Edit ${item.category.toLowerCase()}: ${item.label}`,
            markedLabel: (item) => `${item.label} selected. Press Backspace again to remove.`, removeLabel: (item) => `Remove ${item.category.toLowerCase()}: ${item.label}`,
          }}
        />
        <p role="status">{value.length} {value.length === 1 ? 'filter' : 'filters'} selected</p>
        <div>
          <Button type="button" variant="outline" size="sm" disabled={!value.length && !inputValue && !open} onClick={reset}>
            Reset filters
          </Button>
        </div>
      </div>
    </div>
  )
}
