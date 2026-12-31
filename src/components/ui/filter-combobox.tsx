'use client'

import { useImperativeHandle, useRef, type ComponentProps, type FocusEvent, type Ref } from 'react'
import { IconX } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import {
  Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxInputGroup,
  ComboboxItem, ComboboxList, ComboboxTrigger,
} from '@/components/ui/combobox'

export type FilterComboboxItem = {
  id: string
  category: string
  label: string
}

export type FilterComboboxProps<Item extends FilterComboboxItem = FilterComboboxItem> = {
  items: readonly Item[]
  value: readonly Item[]
  inputValue: string
  open: boolean
  editingId: string | null
  onValueChange: (value: Item[]) => void
  onInputValueChange: (value: string) => void
  onOpenChange: (open: boolean) => void
  onEditingIdChange: (id: string | null) => void
  texts: {
    label: string
    placeholder?: string
    emptyText: string
    triggerLabel: string
    editLabel: (item: Item) => string
    removeLabel: (item: Item) => string
  }
  table?: boolean
  keepQuery?: boolean
  id?: string
  inputRef?: Ref<HTMLInputElement>
  container?: ComponentProps<typeof ComboboxContent>['container']
}

const chipButton = 'transition-none active:not-aria-[haspopup]:translate-none focus-visible:ring-inset'

function revealChipAction(event: FocusEvent<HTMLButtonElement>) {
  event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

export function FilterCombobox<Item extends FilterComboboxItem>({
  items, value, inputValue, open, editingId, onValueChange, onInputValueChange,
  onOpenChange, onEditingIdChange, texts, id, inputRef, container, keepQuery = false, table = false,
}: FilterComboboxProps<Item>) {
  const input = useRef<HTMLInputElement>(null)
  const field = useRef<HTMLDivElement>(null)
  useImperativeHandle(inputRef, () => input.current!, [])

  const editing = value.find((item) => item.id === editingId)
  const activeIds = new Set(value.map((item) => item.id))
  const options = items.filter((item) => (
    (editingId === null || item.category === editing?.category) &&
    (!activeIds.has(item.id) || item.id === editingId)
  ))

  function changeOpen(next: boolean, committed = false) {
    if (!next) {
      if (!keepQuery && (committed || editingId !== null) && inputValue) onInputValueChange('')
      if (editingId !== null) onEditingIdChange(null)
    }
    onOpenChange(next)
  }

  function edit(item: Item) {
    if (!keepQuery && inputValue) onInputValueChange('')
    if (editingId !== item.id) onEditingIdChange(item.id)
    if (!open) onOpenChange(true)
    input.current?.focus({ preventScroll: true })
  }

  function remove(item: Item) {
    onValueChange(value.filter(({ id }) => id !== item.id))
    if (editingId === item.id) changeOpen(false)
    input.current?.focus({ preventScroll: true })
  }

  return (
    <Combobox<Item>
      items={options}
      value={null}
      filter={null}
      inputValue={inputValue}
      open={open}
      onInputValueChange={(query, details) => {
        if (details.reason === 'input-change' || (details.reason === 'escape-key' && inputValue)) onInputValueChange(query)
      }}
      onOpenChange={(next, details) => changeOpen(next, details.reason === 'item-press')}
      onValueChange={(item) => {
        if (!item || item.id === editingId) return
        onValueChange(editing ? value.map((entry) => entry.id === editingId ? item : entry) : [...value, item])
      }}
      itemToStringLabel={(item) => item.label}
      itemToStringValue={(item) => item.id}
      autoHighlight
    >
      <ComboboxInputGroup
        ref={field}
        data-slot={table ? 'table-filter-combobox' : 'filter-combobox'}
        className={table
          ? '@container h-[var(--control-height,calc(var(--spacing)*11))] gap-1 px-1 py-0.5'
          : '@container h-auto min-h-[var(--control-height-default,calc(var(--spacing)*8))] gap-1 px-1 py-0.5'}
      >
        {value.length > 0 && (
          <div data-slot="filter-combobox-chips" className="flex min-w-0 items-center gap-1 overflow-x-auto overscroll-x-contain scrollbar-none">
            {value.map((item) => (
              <div key={item.id} data-slot="filter-combobox-chip" className="flex max-w-full shrink-0 items-center rounded-md bg-secondary text-secondary-foreground">
                <Button
                  type="button" variant="ghost" size="xs"
                  className={`${chipButton} min-w-0 shrink justify-start rounded-s-md rounded-e-none`}
                  title={item.label}
                  aria-haspopup="listbox" aria-expanded={open && editingId === item.id}
                  aria-label={texts.editLabel(item)} onFocus={revealChipAction} onClick={() => edit(item)}
                >
                  <span className="min-w-0 max-w-40 truncate">{item.label}</span>
                </Button>
                <Button
                  type="button" variant="ghost" size="icon-xs" className={`${chipButton} rounded-s-none rounded-e-md`}
                  aria-label={texts.removeLabel(item)} onFocus={revealChipAction} onClick={() => remove(item)}
                >
                  <IconX aria-hidden="true" className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
        <ComboboxInput
          ref={input} id={id} aria-label={texts.label}
          placeholder={value.length ? '' : texts.placeholder}
          className="h-auto min-h-6 min-w-8 px-1"
        />
        <ComboboxTrigger aria-label={texts.triggerLabel} className={value.length ? '@max-2xs:hidden' : undefined} />
      </ComboboxInputGroup>
      <ComboboxContent container={container} positionerProps={{ anchor: field }}>
        <ComboboxEmpty>{texts.emptyText}</ComboboxEmpty>
        <ComboboxList<Item>>
          {(item) => <ComboboxItem key={item.id} value={item} className="px-2 wrap-anywhere">{item.label}</ComboboxItem>}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
