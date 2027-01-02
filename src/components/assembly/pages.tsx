'use client'

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu'
import { PageHeader } from './page-states'

type Action = { id: string; label: string; run: () => void; disabled?: boolean }

export function ActionBar({ label, more, primary, actions }: {
  label: string; more: string; primary: Action; actions: readonly Action[]
}) {
  const bar = useRef<HTMLDivElement>(null)
  const measure = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(true)
  useLayoutEffect(() => {
    const row = bar.current!
    const probe = measure.current!
    const observer = new ResizeObserver(() => setCompact(probe.offsetWidth > row.clientWidth))
    observer.observe(row)
    observer.observe(probe)
    return () => observer.disconnect()
  }, [])
  const size = 'min-h-11 min-w-11'
  return (
    <div className="relative min-w-0">
      <div className="invisible absolute inset-0 overflow-hidden" aria-hidden="true" inert>
        <div className="flex w-max gap-2" ref={measure}>
          {[primary, ...actions].map(action => <Button key={action.id} type="button" className={size}>{action.label}</Button>)}
        </div>
      </div>
      <div role="group" aria-label={label} data-slot="control-group" className="flex min-w-0 gap-2" ref={bar}>
        <Button type="button" className="min-h-11 min-w-0 shrink" disabled={primary.disabled} onClick={primary.run}>
          <span className="truncate">{primary.label}</span>
        </Button>
        {actions.length > 0 && (compact ?
          <Menu>
            <MenuTrigger aria-label={more} render={<Button type="button" size="icon" className={size} variant="outline" />}>…</MenuTrigger>
            <MenuContent positionerProps={{ align: 'end' }}>
              {actions.map(item => <MenuItem key={item.id} disabled={item.disabled} onClick={item.run}>{item.label}</MenuItem>)}
            </MenuContent>
          </Menu> :
          actions.map(item => <Button key={item.id} type="button" className={size} variant="outline" onClick={item.run} disabled={item.disabled}>{item.label}</Button>))}
      </div>
    </div>
  )
}

type Page = { title: string; summary?: string; children: ReactNode }

export function AppShell({ navigation, children }: { navigation: ReactNode; children: ReactNode }) {
  return (
    <div data-slot="app-shell" className="grid min-w-0 gap-6 wrap-anywhere">
      {navigation}
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function ExplorerPage({ title, summary, actions, children }: Page & { actions?: ReactNode }) {
  return (
    <section className="grid min-w-0 gap-4" aria-label={title}>
      <PageHeader title={title} summary={summary} actions={actions} />
      {children}
    </section>
  )
}

export function FormPage({ title, summary, children, submit, pending, error, onSubmit }: Page & {
  submit: string; pending?: boolean; error?: string; onSubmit: (data: FormData) => void
}) {
  const id = useId()
  const message = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => { if (error) message.current?.focus() }, [error])
  return (
    <form className="grid min-w-0 gap-4" aria-label={title} aria-busy={pending} aria-describedby={error ? id : undefined}
      onSubmit={event => {
        event.preventDefault()
        if (!pending) onSubmit(new FormData(event.currentTarget))
      }}>
      <PageHeader title={title} summary={summary} />
      {children}
      {error && <p ref={message} tabIndex={-1} role="alert" id={id} className="wrap-anywhere text-destructive">{error}</p>}
      <Button className="min-h-11 justify-self-start" type="submit" disabled={pending}>{submit}</Button>
    </form>
  )
}
