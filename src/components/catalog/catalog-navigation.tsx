import { useEffect, useId, useRef, useState } from 'react'
import { IconArrowUpRight, IconMenu2, IconX } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { groups } from './specimen'

type IndexProps = { section: string; onSelect?: (id: string) => void }

export function CatalogLinks({ section, onSelect }: IndexProps) {
  const prefix = useId()
  return (
    <>
      <nav aria-label="KATALOG">
        {groups.map(({ label, items }) => (
          <div key={label} className="index-group">
            <h3 className="eyebrow" id={`${prefix}-${label}`}>{label}</h3>
            <ul aria-labelledby={`${prefix}-${label}`}>
              {items.map(({ id, name, number }) => (
                <li key={id}>
                  <a href={`#${id}`} aria-current={section === id ? 'location' : undefined}
                    onClick={event => {
                      if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) onSelect?.(id)
                    }}>
                    <span className="index-number" aria-hidden="true">{number}</span>{name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="external-index">
        <a className="text-link" href="#verksted" onClick={event => {
          if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) onSelect?.('verksted')
        }}>Sammenlign temaer</a>
        {onSelect && (
          <>
            <a className="text-link" href="/">Assembly UI, forsiden</a>
            <a className="text-link" href="https://github.com/johan-eilertsen/ui">Assembly UI på GitHub <IconArrowUpRight size={14} stroke={1.7} aria-hidden="true" /></a>
          </>
        )}
        <a className="text-link" href="https://ui.shadcn.com/docs/components">Komponenter fra shadcn/ui <IconArrowUpRight size={14} stroke={1.7} aria-hidden="true" /></a>
      </div>
    </>
  )
}

export function CatalogMenu({ section }: { section: string }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const destination = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open || !trigger.current) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry && !entry.target.getClientRects().length) setOpen(false)
    })
    observer.observe(trigger.current)
    return () => observer.disconnect()
  }, [open])

  return (
    <Dialog open={open} onOpenChange={next => {
      if (next) destination.current = null
      setOpen(next)
    }} onOpenChangeComplete={shown => {
      if (shown) scroll.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
      const target = destination.current
      if (!shown && target) requestAnimationFrame(() => target.focus({ preventScroll: true }))
    }}>
      <DialogTrigger ref={trigger} render={<Button variant="ghost" size="icon" className="catalog-trigger" />}
        aria-label="Åpne meny">
        <IconMenu2 aria-hidden="true" />
      </DialogTrigger>
      <DialogContent frame="fullscreen" className="catalog-drawer" finalFocus={() => !destination.current}>
        <div className="drawer-header">
          <DialogClose render={<Button variant="ghost" size="icon" />} aria-label="Lukk meny">
            <IconX aria-hidden="true" />
          </DialogClose>
          <DialogTitle className="eyebrow">KATALOG</DialogTitle>
        </div>
        <div className="drawer-scroll" ref={scroll}>
          <CatalogLinks section={section} onSelect={id => {
            destination.current = document.getElementById(id)
            setOpen(false)
          }} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
