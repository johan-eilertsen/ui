'use client'

import { useId, useRef } from 'react'
import { IconX } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import type { FilterComboboxItem, FilterComboboxProps } from '@/components/ui/filter-combobox'
import { Input } from '@/components/ui/input'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu'
import { cn } from '@/lib/utils'

export type SelectionFiltersProps<Item extends FilterComboboxItem = FilterComboboxItem> = {
  query: string
  onQueryChange: (query: string) => void
  items: readonly Item[]
  value: readonly Item[]
  onValueChange: (value: Item[]) => void
  onReset: () => void
  singlePerCategory?: boolean
  texts: {
    searchLabel: string
    searchPlaceholder?: string
    filter: Omit<FilterComboboxProps<Item>['texts'], 'placeholder'>
    reset: string
  }
  className?: string
}

const action = 'h-auto min-h-[var(--control-height-default,calc(var(--spacing)*8))] max-w-full whitespace-normal wrap-anywhere py-1'

export function SelectionFilters<Item extends FilterComboboxItem>({
  query, onQueryChange, items, value, onValueChange, onReset, singlePerCategory = false, texts, className,
}: SelectionFiltersProps<Item>) {
  const id = useId()
  const search = useRef<HTMLInputElement>(null)
  const activeIds = new Set(value.map((item) => item.id))
  const choices = items.filter((item) => !activeIds.has(item.id))

  function choose(item: Item, editing?: Item) {
    const replaced = editing ?? (singlePerCategory ? value.find((entry) => entry.category === item.category) : undefined)
    if (!replaced) return onValueChange([...value, item])
    onValueChange(value.flatMap((entry) => entry.id === replaced.id ? [item]
      : singlePerCategory && entry.category === item.category ? [] : [entry]))
  }

  const menuItems = (options: readonly Item[], editing?: Item) => options.length
    ? options.map((item) => <MenuItem key={item.id} onClick={() => choose(item, editing)}>{item.label}</MenuItem>)
    : <MenuItem disabled>{texts.filter.emptyText}</MenuItem>

  return (
    <div className={cn('grid min-w-0 gap-3', className)} data-slot="selection-filters">
      <div className="flex min-w-0 flex-wrap items-end gap-2">
        <div className="flex min-w-0 flex-1 basis-48 flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground wrap-anywhere" htmlFor={id}>{texts.searchLabel}</label>
          <Input id={id} ref={search} type="search" value={query} placeholder={texts.searchPlaceholder} onChange={(event) => onQueryChange(event.currentTarget.value)} />
        </div>
        <Menu>
          <MenuTrigger render={<Button variant="outline" className={action} />}>{texts.filter.triggerLabel}</MenuTrigger>
          <MenuContent aria-label={texts.filter.label}>{menuItems(choices)}</MenuContent>
        </Menu>
        <Button type="button" variant="ghost" className={action} onClick={() => { onReset(); search.current?.focus() }}>{texts.reset}</Button>
      </div>
      {value.length > 0 && (
        <div role="group" aria-label={texts.filter.label} className="flex min-w-0 flex-wrap gap-2">
          {value.map((item) => (
            <div key={item.id} className="flex max-w-full min-w-0 items-center rounded-md bg-secondary text-secondary-foreground">
              <Menu>
                <MenuTrigger aria-label={texts.filter.editLabel(item)}
                  render={<Button variant="ghost" size="xs" className="h-auto min-h-6 min-w-0 shrink rounded-e-none whitespace-normal wrap-anywhere focus-visible:ring-inset" />}>
                  {item.label}
                </MenuTrigger>
                <MenuContent aria-label={texts.filter.editLabel(item)} finalFocus={search}>
                  {menuItems(choices.filter((option) => option.category === item.category), item)}
                </MenuContent>
              </Menu>
              <Button type="button" variant="ghost" size="icon-xs" aria-label={texts.filter.removeLabel(item)}
                className="rounded-s-none focus-visible:ring-inset" onClick={() => {
                  onValueChange(value.filter((entry) => entry.id !== item.id))
                  search.current?.focus()
                }}><IconX aria-hidden="true" /></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
