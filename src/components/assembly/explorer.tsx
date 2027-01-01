'use client'

import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

type Entry = { id: string; label: string }
type Shared<T extends Entry> = {
  label: string
  items: readonly T[]
  value: string
  onChange: (id: string) => void
  empty: string
}

export function MapList<T extends Entry>({ label, items, value, onChange, empty, map, details }: Shared<T> & {
  map: (active: T, choose: (id: string) => void) => ReactNode
  details: (item: T) => ReactNode
}) {
  const active = items.find(item => item.id === value)
  if (!active) return <p role="status">{empty}</p>
  return (
    <section aria-label={label} className="grid min-w-0 gap-3">
      {map(active, id => { if (items.some(item => item.id === id)) onChange(id) })}
      <ul className="flex flex-wrap gap-2">
        {items.map(item => (
          <li key={item.id}>
            <Button type="button" variant="outline" aria-pressed={active.id === item.id}
              onClick={() => onChange(item.id)}>{item.label}</Button>
          </li>
        ))}
      </ul>
      <div aria-live="polite">{details(active)}</div>
    </section>
  )
}

export function Gallery<T extends Entry>({ label, items, value, onChange, empty, previous, next, render }: Shared<T> & {
  previous: string; next: string; render: (item: T) => ReactNode
}) {
  const index = items.findIndex(item => item.id === value)
  const active = items[index]
  if (!active) return <p role="status">{empty}</p>
  return (
    <section aria-label={label} className="grid min-w-0 gap-2">
      <figure>
        {render(active)}
        <figcaption aria-live="polite">{index + 1} / {items.length} · {active.label}</figcaption>
      </figure>
      <div data-slot="control-group" className="@container flex min-w-0 items-center gap-2">
        <Button type="button" variant="outline" disabled={index === 0} onClick={() => onChange(items[index - 1]!.id)} aria-label={previous}>
          <span aria-hidden="true">←</span>
          <span className="hidden @sm:inline">{previous}</span>
        </Button>
        <Button type="button" variant="outline" disabled={index + 1 === items.length} onClick={() => onChange(items[index + 1]!.id)} aria-label={next}>
          <span aria-hidden="true">→</span>
          <span className="hidden @sm:inline">{next}</span>
        </Button>
      </div>
    </section>
  )
}
