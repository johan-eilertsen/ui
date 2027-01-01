'use client'

import { Button } from '@base-ui/react/button'
import { Combobox } from '@base-ui/react/combobox'
import { IconArrowsSort, IconCheck, IconChevronDown, IconSortAscending, IconSortDescending, IconX } from '@tabler/icons-react'
import { useRef } from 'react'
import { cn } from '@/lib/utils'

type SearchFilterProps = {
  items: readonly string[]
  value: string
  onValueChange: (value: string) => void
  label: string
  emptyText: string
  triggerLabel: string
  clearLabel: string
}

const button = 'inline-flex min-h-9 items-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function SearchFilter({ items, value, onValueChange, label, emptyText, triggerLabel, clearLabel }: SearchFilterProps) {
  const display = value || triggerLabel
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <Combobox.Root items={items} value={value || null} onValueChange={(next) => onValueChange(next ?? '')} autoHighlight>
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <Combobox.Trigger
          ref={triggerRef}
          aria-label={`${label}: ${display}`}
          className={cn(button, 'justify-between border border-input bg-background px-3 hover:bg-muted data-popup-open:bg-muted')}
        >
          <span>{display}</span>
          <IconChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Combobox.Trigger>
        {value && (
          <Button type="button" aria-label={clearLabel} onClick={() => { triggerRef.current?.focus(); onValueChange('') }} className="grid size-9 shrink-0 place-items-center rounded-md outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
            <IconX className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
      <Combobox.Portal>
        <Combobox.Positioner align="start" sideOffset={4} className="z-50 max-w-(--available-width)">
          <Combobox.Popup className="w-56 max-w-full overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-md">
            <div className="flex items-center gap-1 border-b border-border p-1">
              <Combobox.Input aria-label={label} placeholder={label} className="h-8 min-w-0 flex-1 rounded-md bg-transparent px-2 text-base/5 md:not-any-pointer-coarse:text-sm outline-none placeholder:text-sm placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
            </div>
            <Combobox.Empty><span className="block px-3 py-2 text-sm text-muted-foreground">{emptyText}</span></Combobox.Empty>
            <Combobox.List className="max-h-56 overflow-y-auto p-1 empty:hidden">
              {(item: string) => (
                <Combobox.Item key={item} value={item} className="flex min-h-8 cursor-default items-center justify-between gap-2 rounded-md px-2 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground">
                  <span className="min-w-0 wrap-break-word">{item}</span>
                  <Combobox.ItemIndicator className="shrink-0"><IconCheck className="size-4" aria-hidden="true" /></Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}

type SortButtonProps = {
  label: string
  direction: false | 'asc' | 'desc'
  onClick: () => void
}

export function SortButton({ label, direction, onClick }: SortButtonProps) {
  const Icon = direction === 'asc' ? IconSortAscending : direction === 'desc' ? IconSortDescending : IconArrowsSort

  return (
    <Button
      type="button"
      onClick={onClick}
      data-direction={direction || 'none'}
      className={cn(button, 'px-2 text-start', direction
        ? 'bg-primary font-semibold text-primary-foreground hover:underline'
        : 'hover:bg-muted')}
    >
      {label}<Icon className="size-4 shrink-0" aria-hidden="true" />
    </Button>
  )
}
