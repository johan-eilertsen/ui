'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'

export function PageHeader({ title, summary, metadata, actions }: {
  title: string; summary?: string; metadata?: string; actions?: ReactNode
}) {
  return (
    <header className="grid min-w-0 gap-2 wrap-anywhere">
      {metadata && <p className="text-sm text-muted-foreground">{metadata}</p>}
      <h2 className="text-2xl font-medium">{title}</h2>
      {summary && <p>{summary}</p>}
      {actions}
    </header>
  )
}

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return <div className="grid gap-2"><p role="status">{message}</p>{action}</div>
}

export function LoadingState({ label, rows = 1 }: { label: string; rows?: number }) {
  return (
    <div className="grid gap-2" role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => <Skeleton className="h-6" key={index} />)}
    </div>
  )
}

export function ErrorState({ message, retry, retryLabel }: {
  message: string; retry: () => void; retryLabel: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role="alert">{message}</p>
      <Button type="button" variant="outline" onClick={retry}>{retryLabel}</Button>
    </div>
  )
}

export function InlineFeedback({ message }: { message: string }) {
  return <p role="status" aria-atomic="true" className="min-h-6 wrap-anywhere">{message}</p>
}

export function Toast({ message, dismissLabel, onDismiss }: {
  message: string; dismissLabel: string; onDismiss: () => void
}) {
  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-sm">
      <div role="status" aria-atomic="true">
        {message && <div className="rounded-lg border bg-popover p-3 text-popover-foreground shadow-md">
          <p className="wrap-anywhere">{message}</p>
          <Button type="button" variant="link" onClick={onDismiss}>{dismissLabel}</Button>
        </div>}
      </div>
    </div>
  )
}

export function DetailPanel({ title, openLabel, closeLabel, children }: {
  title: string; openLabel: string; closeLabel: string; children: ReactNode
}) {
  return (
    <Dialog>
      <DialogTrigger render={<Button type="button" variant="outline" />}>{openLabel}</DialogTrigger>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        {children}
        <DialogClose render={<Button type="button" variant="outline" />}>{closeLabel}</DialogClose>
      </DialogContent>
    </Dialog>
  )
}

type Pending<T> = { key: string; data?: T; phase: 'loading' | 'ready' | 'error' }

export function useResource<T>(key: string, load: (key: string, signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<Pending<T>>({ key, phase: 'loading' })
  const [sequence, setSequence] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setState(last => ({ key, data: last.key === key ? last.data : undefined, phase: 'loading' }))
    void Promise.resolve().then(() => load(key, signal)).then(data => {
      if (!signal.aborted) setState({ key, data, phase: 'ready' })
    }, () => {
      if (!signal.aborted) setState(last => ({ ...last, phase: 'error' }))
    })
    return () => controller.abort()
  }, [key, load, sequence])
  const current: Pending<T> = state.key === key ? state : { key, phase: 'loading' }
  return { ...current, refresh: () => setSequence(index => index + 1) }
}
