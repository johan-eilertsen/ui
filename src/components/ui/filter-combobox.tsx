'use client'

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type FocusEvent, type Ref } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { IconX } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import {
  Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxInputGroup,
  ComboboxItem, ComboboxList, ComboboxTrigger,
} from '@/components/ui/combobox'

export type FilterComboboxItem = {
  id: string
  category: string
  tab?: string
  label: string
}

export type FilterComboboxProps<Item extends FilterComboboxItem = FilterComboboxItem> = {
  items: readonly Item[]
  tabs?: readonly { id: string; label: string }[]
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
    tabsLabel?: string
    allLabel?: string
    emptyText: string
    triggerLabel: string
    editLabel: (item: Item) => string
    removeLabel: (item: Item) => string
    markedLabel?: (item: Item) => string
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
  items, tabs, value, inputValue, open, editingId, onValueChange, onInputValueChange,
  onOpenChange, onEditingIdChange, texts, id, inputRef, container, keepQuery = false, table = false,
}: FilterComboboxProps<Item>) {
  const input = useRef<HTMLInputElement>(null)
  const field = useRef<HTMLDivElement>(null)
  useImperativeHandle(inputRef, () => input.current!, [])

  const tabList = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState('')
  const activeTab = open && editingId === null && tabs?.some(entry => entry.id === tab) ? tab : ''
  useEffect(() => {
    if (!open || editingId !== null || !tabs?.some(entry => entry.id === tab)) setTab('')
  }, [open, editingId, tabs, tab])

  const [markedId, setMarkedId] = useState<string | null>(null)
  const last = value.at(-1)
  const marked = !inputValue && editingId === null && last?.id === markedId ? last : null
  const skipDeletion = useRef(false)
  const inputPress = useRef<{ event: Event; canceled: boolean } | null>(null)
  const lastChip = useRef<HTMLDivElement>(null)
  const editing = value.find((item) => item.id === editingId)
  const activeIds = new Set(value.map((item) => item.id))
  const options = items.filter((item) => (
    (!activeTab || item.tab === activeTab) &&
    (editingId === null || item.category === editing?.category) &&
    (!activeIds.has(item.id) || item.id === editingId)
  ))

  function unmark() {
    setMarkedId(null)
  }

  function releaseKey() {
    skipDeletion.current = false
  }

  function backspace(event: KeyboardEvent | InputEvent) {
    if (!last || editingId !== null || inputValue || input.current?.value !== '' ||
        event.defaultPrevented || event.isComposing) return
    event.preventDefault()
    if ('repeat' in event ? event.repeat : skipDeletion.current) return
    if (marked) {
      remove(marked)
    } else {
      setMarkedId(last.id)
      lastChip.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }

  useEffect(() => {
    const node = input.current
    function beforeInput(event: InputEvent) {
      if (event.inputType === 'deleteContentBackward') backspace(event)
      else unmark()
    }
    node?.addEventListener('beforeinput', beforeInput)
    return () => node?.removeEventListener('beforeinput', beforeInput)
  })

  useEffect(() => {
    if (!marked && markedId !== null) unmark()
  }, [marked, markedId])

  function changeOpen(next: boolean, committed = false) {
    unmark()
    if (!next) {
      if (!keepQuery && (committed || editingId !== null) && inputValue) onInputValueChange('')
      if (editingId !== null) onEditingIdChange(null)
    }
    onOpenChange(next)
  }

  function edit(item: Item) {
    unmark()
    if (!keepQuery && inputValue) onInputValueChange('')
    if (editingId !== item.id) onEditingIdChange(item.id)
    if (!open) onOpenChange(true)
    input.current?.focus({ preventScroll: true })
  }

  function remove(item: Item) {
    unmark()
    onValueChange(value.filter(({ id }) => id !== item.id))
    if (editingId === item.id) changeOpen(false)
    input.current?.focus({ preventScroll: true })
  }

  const results = (
    <>
      <ComboboxEmpty>{texts.emptyText}</ComboboxEmpty>
      <ComboboxList<Item>>
        {(item) => <ComboboxItem key={item.id} value={item} className="px-2 wrap-anywhere">{item.label}</ComboboxItem>}
      </ComboboxList>
    </>
  )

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
      onOpenChange={(next, details) => {
        if (next && details.reason === 'input-press' && inputPress.current?.canceled && details.event === inputPress.current.event) {
          details.cancel()
          return
        }
        changeOpen(next, details.reason === 'item-press')
      }}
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
        onMouseDownCapture={event => { inputPress.current = { event: event.nativeEvent, canceled: open } }}
        data-slot={table ? 'table-filter-combobox' : 'filter-combobox'}
        className={table
          ? '@container h-[var(--control-height,calc(var(--spacing)*11))] gap-1 px-1 py-0.5'
          : '@container h-auto min-h-[var(--control-height-default,calc(var(--spacing)*8))] gap-1 px-1 py-0.5'}
      >
        {value.length > 0 && (
          <div data-slot="filter-combobox-chips" className="flex min-w-0 items-center gap-1 overflow-x-auto overscroll-x-contain scroll-pe-px pe-px scrollbar-none">
            {value.map((item) => (
              <div
                key={item.id} ref={item === last ? lastChip : undefined} data-slot="filter-combobox-chip"
                data-marked={item === marked || undefined}
                className="flex max-w-full shrink-0 items-center rounded-md bg-secondary text-secondary-foreground data-marked:inset-ring-2 data-marked:inset-ring-ring"
              >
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
        <span className="sr-only" aria-live="polite">
          {marked && (texts.markedLabel ?? texts.removeLabel)(marked)}
        </span>
        <ComboboxInput
          onKeyDownCapture={event => {
            if (event.key === 'Escape' && !event.nativeEvent.isComposing && inputPress.current) inputPress.current.canceled = true
          }}
          onKeyDown={event => {
            if (event.key === 'Tab' && !event.shiftKey && open && !event.nativeEvent.isComposing) {
              const selected = tabList.current?.querySelector<HTMLElement>('[aria-selected="true"]')
              if (selected) {
                event.preventDefault()
                selected.focus()
                return
              }
            }
            const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
            skipDeletion.current = event.key === 'Backspace' || event.repeat || modified || event.nativeEvent.isComposing
            if (event.key === 'Backspace' && !modified) backspace(event.nativeEvent)
            else if (event.key !== 'Unidentified' || modified) unmark()
          }}
          onKeyUp={releaseKey}
          onBlur={() => {
            if (inputPress.current) inputPress.current.canceled = true
            releaseKey()
            unmark()
          }}
          onPointerDown={unmark} onCompositionStart={unmark}
          ref={input} id={id} aria-label={texts.label}
          placeholder={value.length ? '' : texts.placeholder}
          className="h-auto min-h-6 min-w-12 px-1"
        />
        <ComboboxTrigger aria-label={texts.triggerLabel} className={value.length ? '@max-2xs:hidden' : undefined} />
      </ComboboxInputGroup>
      <ComboboxContent container={container} positionerProps={{ anchor: field }}>
        {tabs?.length ? (
          <Tabs className="min-h-0 gap-0" value={activeTab} onValueChange={next => setTab(typeof next === 'string' ? next : '')}>
            {editingId === null && (
              <TabsList ref={tabList} variant="line" aria-label={texts.tabsLabel ?? texts.label}
                className="w-full shrink-0 overflow-x-auto overscroll-x-contain border-b border-border p-1 data-[orientation=horizontal]:flex-nowrap"
                onMouseDown={event => event.preventDefault()}
                onKeyDown={event => {
                  if (event.key !== 'Escape' && event.key !== 'ArrowDown' && event.key !== 'Tab') return
                  const leaving = event.key === 'Tab' && !event.shiftKey
                  if (!leaving) event.preventDefault()
                  event.stopPropagation()
                  input.current?.focus({ preventScroll: true })
                  if (leaving || event.key === 'Escape') changeOpen(false)
                }}>
                {[{ id: '', label: texts.allLabel ?? 'All' }, ...tabs].map(entry => (
                  <TabsTrigger key={entry.id} value={entry.id} className="shrink-0 whitespace-nowrap"
                    onFocus={event => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}>
                    {entry.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            )}
            <TabsContent className="flex min-h-0 flex-col" tabIndex={-1} value={activeTab}>{results}</TabsContent>
          </Tabs>
        ) : results}
      </ComboboxContent>
    </Combobox>
  )
}
