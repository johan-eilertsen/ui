'use client'

import { useRef, useState } from 'react'
import { IconDots } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { FilterCombobox, type FilterComboboxItem, type FilterComboboxProps } from '@/components/ui/filter-combobox'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu'
import { cn } from '@/lib/utils'

export type SelectionFiltersProps<Item extends FilterComboboxItem = FilterComboboxItem> = {
  query: string
  onQueryChange: (query: string) => void
  items: readonly Item[]
  tabs?: FilterComboboxProps<Item>['tabs']
  value: readonly Item[]
  onValueChange: (value: Item[]) => void
  onReset: () => void
  count?: string
  actions?: readonly { id: string; label: string; run: () => void; disabled?: boolean }[]
  singlePerCategory?: boolean
  texts: {
    searchLabel: string
    searchPlaceholder?: string
    filter: Omit<FilterComboboxProps<Item>['texts'], 'placeholder'>
    reset: string
    more?: string
    clearText?: string
    clearChoices?: string
  }
  className?: string
}

export function SelectionFilters<Item extends FilterComboboxItem>({
  query, onQueryChange, items, tabs, value, onValueChange, onReset, singlePerCategory = false, texts, className, count, actions,
}: SelectionFiltersProps<Item>) {
  const search = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const inputValue = editing === null ? query : draft
  const needle = inputValue.trim().toLocaleLowerCase()
  const matches = items.filter(item => item.label.toLocaleLowerCase().includes(needle))
  const choices = matches.length || editing !== null ? matches : items

  function update(next: Item[]) {
    const added = next.find(item => !value.some(entry => entry.id === item.id))
    if (added && editing === null && needle && matches.length) onQueryChange('')
    onValueChange(singlePerCategory && added
      ? next.filter(entry => entry.category !== added.category || entry.id === added.id)
      : next)
  }

  function reset() {
    setEditing(null)
    setOpen(false)
    onReset()
    search.current?.focus()
  }

  return (
    <div data-slot="table-filter" role="group" aria-label={texts.filter.label}
      className={cn('grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1', className)}>
      <FilterCombobox table keepQuery tabs={tabs} items={choices} value={value} inputValue={inputValue} open={open}
        editingId={editing} onEditingIdChange={id => { setDraft(''); setEditing(id) }} inputRef={search}
        onOpenChange={setOpen} onInputValueChange={editing === null ? onQueryChange : setDraft} onValueChange={update}
        texts={{ ...texts.filter, label: texts.searchLabel, placeholder: texts.searchPlaceholder }} />
      <Menu>
        <MenuTrigger data-slot="table-filter-overflow" aria-label={texts.more ?? 'Filter actions'}
          render={<Button type="button" variant="outline" size="icon" className="size-[var(--control-height,calc(var(--spacing)*11))]" />}>
          <IconDots aria-hidden="true" />
        </MenuTrigger>
        <MenuContent positionerProps={{ align: 'end' }}>
          {actions?.map(action => (
            <MenuItem key={action.id} disabled={action.disabled} onClick={action.run}>{action.label}</MenuItem>
          ))}
          <MenuItem disabled={!query} onClick={() => onQueryChange('')}>{texts.clearText ?? 'Clear search text'}</MenuItem>
          <MenuItem disabled={!value.length} onClick={() => onValueChange([])}>{texts.clearChoices ?? 'Clear selected filters'}</MenuItem>
        </MenuContent>
      </Menu>
      {count?.trim() && <span role="status" data-slot="table-filter-count" className="min-w-0 text-sm">{count}</span>}
      <Button type="button" data-slot="table-filter-reset" variant="text" size="content"
        className="col-start-2 row-start-2 justify-self-end text-sm" onClick={reset}>{texts.reset}</Button>
    </div>
  )
}

export { SelectionFilters as TableFilter }
