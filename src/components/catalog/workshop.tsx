import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox, RadioGroup, Switch } from '@/components/ui/choice-fields'
import { ControlGroup, DataTable } from '@/components/assembly/data-table'
import { DateRangePicker } from '@/components/assembly/fields'
import { Gallery, MapList } from '@/components/assembly/explorer'
import { SelectionComparison } from '@/components/assembly/selection-comparison'
import { DetailPanel, EmptyState, ErrorState, InlineFeedback, LoadingState, PageHeader, Toast, useResource } from '@/components/assembly/page-states'
import { navbar } from '../../../standard/navbar.mjs'

export function TryExample({ name, children }: { name: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <details className="specimen-body min-w-0 wrap-anywhere" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer font-medium">Try {name}</summary>
      {open && children}
    </details>
  )
}

const papers = ['Cotton', 'Linen', 'Vellum'].map(label => ({
  id: label, label, category: 'Paper', tab: label === 'Vellum' ? 'smooth' : 'textured',
}))
const stock = Array.from({ length: 200 }, (_, i) => ({
  id: String(i + 1).padStart(3, '0'), paper: papers[i % papers.length]!.id, weight: 90 + 10 * (i % 12),
}))

export function CollectionDemo() {
  const [query, setQuery] = useState('')
  const [choices, setChoices] = useState<typeof papers>([])
  const [selection, setSelection] = useState<string[]>([])
  const [weight, setWeight] = useState(true)
  const [long, setLong] = useState(false)
  const selected = selection.flatMap(key => stock.filter(item => item.id === key))
  return (
    <div className="grid min-w-0 gap-4">
      <Switch label="Long Norwegian labels" checked={long} onChange={setLong} />
      <DataTable rows={stock} rowKey={item => item.id} caption={long ? 'Papirprøver fra bokbinderverkstedet' : 'Paper samples'}
        matches={(row, text, filters) => (row.id + ' ' + row.paper).toLowerCase().includes(text.trim().toLowerCase()) &&
          (!filters.length || filters.some(item => item.id === row.paper))}
        resultLabel={(shown, total) => long ? shown + ' av ' + total + ' tilgjengelige papirprøver' : shown + ' of ' + total}
        empty={<EmptyState message="No paper matches. Clear a filter or change the search." />}
        filter={{ query, onQueryChange: setQuery, items: papers,
          tabs: [{ id: 'textured', label: long ? 'Struktur' : 'Textured' }, { id: 'smooth', label: long ? 'Glatt' : 'Smooth' }], value: choices, onValueChange: setChoices,
          onReset: () => { setQuery(''); setChoices([]) },
          actions: [{id: 'weight', label: weight ? 'Hide weight' : 'Show weight', run: () => setWeight(!weight)}],
          texts: { searchLabel: 'Search paper samples', searchPlaceholder: long ? 'Søk etter papirtype eller prøvenummer' : 'Paper or number',
            more: 'Sample actions', reset: long ? 'Nullstill' : 'Reset', clearText: 'Clear search', clearChoices: 'Clear papers',
            filter: { tabsLabel: long ? 'Papirflate' : 'Paper finish', allLabel: long ? 'Alle' : 'All',
              label: 'Sample filters', emptyText: 'No other papers', triggerLabel: 'Choose paper',
              editLabel: item => 'Edit ' + item.label, removeLabel: item => 'Remove ' + item.label,
              markedLabel: item => item.label + ' selected. Press Backspace again to remove.' } } }}
        texts={{ showMore: 'Show more', rowCount: (n,total) => n + ' of ' + total + ' rows shown' }}
        columns={[
          {key:'id',label:'Proof',value:item => item.id,cell:item => (
            <DetailPanel title={'Proof ' + item.id} openLabel={'Proof ' + item.id} closeLabel="Close details">
              <p>{item.paper} · {item.weight} g/m²</p>
            </DetailPanel>
          )},
          {key:'paper',label:'Paper',value:item => item.paper,cell:item => item.paper},
          ...(weight ? [{key:'weight',label:'Weight',value:(item:typeof stock[number]) => item.weight,cell:(item:typeof stock[number]) => item.weight + ' g/m²'}] : []),
          {key:'compare',label:'Compare',cell:item => (
            <Checkbox label={'Compare ' + item.id} checked={selection.includes(item.id)}
              disabled={selection.length >= 3 && !selection.includes(item.id)}
              onChange={next => setSelection(old => next ? [...old, item.id] : old.filter(id => id !== item.id))} />
          )},
        ]} />
      <SelectionComparison rows={selected} rowKey={item => item.id}
        rowLabel={item => <Button type="button" size="content" variant="text" onClick={() => setSelection(selection.filter(key => item.id !== key))}>Remove {item.id}</Button>}
        caption="Compare samples" empty="Choose up to three samples to compare."
        properties={[{key:'paper', label:'Paper',cell:item => item.paper},{key:'weight', label:'Weight',cell:item => item.weight + ' g/m²'}]} />
    </div>
  )
}

export function FormDemo({ order = false }: { order?: boolean }) {
  const [review, setReview] = useState(false)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [side, setSide] = useState('one')
  const [checked, setChecked] = useState(false)
  const [proof, setProof] = useState(true)
  const choices = [side === 'one' ? 'Single-sided' : 'Double-sided', checked ? 'with cover' : 'no cover', proof ? 'proof requested' : 'no proof'].join(' · ')
  const invalid = Boolean(from && to && to < from)
  const ticket = [choices, from && 'From ' + from, to && 'Until ' + to].filter(Boolean).join(' · ')
  return (
    <div className="grid min-w-0 gap-3">
      {order && <PageHeader title="Exhibition posters" metadata="50 copies · A3" />}
      <div hidden={review}>
        <div className="grid min-w-0 gap-3">
          <RadioGroup label="Print sides" options={[{value:'one', label:'One side'}, {value:'both', label:'Both sides'}]} value={side} onChange={setSide} />
          <Checkbox label="Include cover" checked={checked} onChange={setChecked} />
          <Switch label="Request a proof" checked={proof} onChange={setProof} />
          <DateRangePicker label="Production window" start={{label:'From',value:from,onChange:setFrom}}
            end={{label:'Until',value:to,onChange:setTo}} orderError="Choose an end date on or after the start." />
        </div>
      </div>
      <InlineFeedback message={review ? 'Job ticket · ' + ticket : choices} />
      {order && (
        <Button disabled={invalid} onClick={() => setReview(!review)}>
          {review ? 'Revise order' : 'Review ticket'}
        </Button>
      )}
    </div>
  )
}

export function StateDemo() {
  const [state, setState] = useState('ready')
  const [notice, setNotice] = useState('')
  const load = useCallback(async () => {
    if (state === 'loading') await new Promise(resolve => setTimeout(resolve, 1500))
    if (state === 'error') throw new Error('Offline')
    if (state === 'empty') return ''
    return state === 'loading' ? 'Two delayed proofs.' : 'Three proofs ready.'
  }, [state])
  const response = useResource('proofs', load)
  return (
    <div className="grid min-w-0 gap-3">
      <PageHeader title="Proof queue" metadata="Workshop / 02" summary="Preview how the queue responds to a delay or an error." />
      <ControlGroup label="Simulate response">
        {['Loading', 'Empty', 'Error', 'Ready'].map(s => (
          <Button type="button" key={s} variant="outline" aria-pressed={state === s.toLowerCase()} onClick={() => setState(s.toLowerCase())}>{s}</Button>
        ))}
      </ControlGroup>
      <div className="min-h-32">
        {response.data && <InlineFeedback message={response.data} />}
        {response.phase === 'loading' && <LoadingState rows={3} label="Loading proofs" />}
        {response.phase === 'ready' && !response.data && <EmptyState message="No pending proofs." />}
        {response.phase === 'error' && <ErrorState message="The queue is offline." retryLabel="Try again"
          retry={() => { setState('ready'); setNotice('Queue restored.') }} />}
      </div>
      <Toast message={notice} dismissLabel="Dismiss message" onDismiss={() => setNotice('')} />
    </div>
  )
}

const studios = [{id:'a',label:'Bindery',point:'A'}, {id:'b',label:'Press',point:'B'}, {id:'c',label:'Store',point:'C'}]

export function ExplorerDemo() {
  const [value, onChange] = useState('a')
  const shared = { items: studios, value, onChange, empty: 'No studios.' }
  return (
    <div className="grid min-w-0 gap-4">
      <MapList {...shared} label="Studio map" details={item => item.point + ' · ' + item.label}
        map={(active, choose) => (
          <div className="grid grid-cols-3 place-items-center rounded-lg border bg-muted py-4">
            {studios.map(item => (
              <Button key={item.id} type="button" variant={active === item ? 'default' : 'outline'}
                className={item.id === 'b' ? 'mt-8' : 'mb-8'} onClick={() => choose(item.id)}
                aria-label={item.point + ' on map'}>{item.point}</Button>
            ))}
          </div>
        )} />
      <Gallery {...shared} label="Studio gallery" previous="Previous" next="Next" render={item => (
        <svg className="w-full text-foreground" viewBox="0 0 320 100" role="img" aria-label={item.label}>
          <path d="M30 85H290M50 85V40L110 15V85M120 85V40L180 15V85M190 85V40L250 15V85" fill="none" stroke="currentColor" />
          <rect x={item.id === 'a' ? 60 : item.id === 'b' ? 130 : 200} y="48" width="40" height="37" fill="currentColor" />
        </svg>
      )} />
    </div>
  )
}

export function NavigationDemo() {
  const [size, setSize] = useState('Auto')
  const [index, setIndex] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const demo = navbar({ page:index ? 'home' : 'sample', mark:'AB', name:'Alex Bell', role:'Print designer', label:'Workshop', lang:'en' })
  useLayoutEffect(() => {
    const host = panel.current!
    const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
    const style = document.createElement('style')
    style.textContent = demo.css
    const preview = document.createElement('div')
    preview.innerHTML = demo.html
    preview.querySelector('a')?.addEventListener('click', event => {
      event.preventDefault()
      setIndex(true)
    })
    root.replaceChildren(style, preview)
    host.style.width = size === 'Auto' ? '100%' : size + 'px'
  }, [demo.html, demo.css, size])
  return (
    <div className="grid min-w-0 gap-3">
      <ControlGroup label="Preview width">
        {['320','390','768','Auto'].map(width => <Button type="button" variant="outline" key={width} aria-pressed={width === size} onClick={() => setSize(width)}>{width}</Button>)}
      </ControlGroup>
      <Switch checked={index} onChange={setIndex} label="Preview home" />
      <div className="w-full overflow-x-auto">
        <div ref={panel} className="border" />
      </div>
    </div>
  )
}
