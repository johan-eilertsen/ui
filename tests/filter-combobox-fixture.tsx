import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { FilterCombobox, type FilterComboboxItem } from '@/components/ui/filter-combobox'

type StockFilter = FilterComboboxItem & { stockCode: number }

const choices: StockFilter[] = [
  { id: 'paper', category: 'stock', label: 'Papir', stockCode: 11 },
  { id: 'board', category: 'stock', label: 'Kartong', stockCode: 12 },
  { id: 'linen', category: 'stock', label: 'Lin', stockCode: 13 },
  { id: 'satin', category: 'finish', tab: 'finish', label: 'Silkematt', stockCode: 21 },
]

export function FilterComboboxFixture() {
  const input = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState<StockFilter[]>([])
  const [inputValue, setInputValue] = useState('')
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const items = choices.filter(({ label }) => label.toLowerCase().includes(inputValue.toLowerCase())).reverse()

  function preset() {
    setValue([choices[0]!, choices[3]!].map((item) => ({ ...item })))
    setInputValue('a')
    setEditingId('paper')
    setOpen(true)
    input.current?.focus()
  }

  return (
    <section aria-label="Lagerfiltre" className="grid gap-4">
      <Button onClick={preset}>Bruk lagret filter</Button>
      <FilterCombobox
        tabs={[{ id: 'finish', label: 'Overflate' }]} items={items} value={value} inputValue={inputValue} open={open} editingId={editingId}
        onValueChange={setValue} onInputValueChange={setInputValue}
        onOpenChange={setOpen} onEditingIdChange={setEditingId}
        inputRef={input} texts={{
          label: 'Filtrer lager', tabsLabel: 'Grupper', allLabel: 'Alle', placeholder: 'Søk etter lagervarer',
          triggerLabel: 'Vis lagervarer', emptyText: 'Fant ingen lagervarer.',
          editLabel: ({ label }) => `Endre ${label}`,
          removeLabel: ({ label }) => `Fjern ${label}`,
        }}
      />
      <p role="status">{value.map((item) => item.stockCode).join(', ') || 'Ingen filtre'}</p>
    </section>
  )
}
