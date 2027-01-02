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
      <summary className="cursor-pointer font-medium">Prøv {name}</summary>
      {open && children}
    </details>
  )
}

const papers = ['Bomull', 'Lin', 'Pergament'].map(label => ({
  id: label, label, category: 'Papir', tab: label === 'Pergament' ? 'smooth' : 'textured',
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
      <Switch label="Lange etiketter" checked={long} onChange={setLong} />
      <DataTable rows={stock} rowKey={item => item.id} caption={long ? 'Papirprøver fra bokbinderverkstedet' : 'Papirprøver'}
        matches={(row, text, filters) => (row.id + ' ' + row.paper).toLowerCase().includes(text.trim().toLowerCase()) &&
          (!filters.length || filters.some(item => item.id === row.paper))}
        resultLabel={(shown, total) => long ? shown + ' av ' + total + ' tilgjengelige papirprøver' : shown + ' av ' + total}
        empty={<EmptyState message="Ingen treff. Tøm et filter eller endre søket." />}
        filter={{ query, onQueryChange: setQuery, items: papers,
          tabs: [{ id: 'textured', label: long ? 'Struktur' : 'Strukturert' }, { id: 'smooth', label: 'Glatt' }], value: choices, onValueChange: setChoices,
          onReset: () => { setQuery(''); setChoices([]) },
          actions: [{id: 'weight', label: weight ? 'Skjul vekt' : 'Vis vekt', run: () => setWeight(!weight)}],
          texts: { searchLabel: 'Søk i papirprøver', searchPlaceholder: long ? 'Søk etter papirtype eller prøvenummer' : 'Papir eller nummer',
            more: 'Visningsvalg', reset: 'Nullstill', clearText: 'Tøm søk', clearChoices: 'Fjern papirvalg',
            filter: { tabsLabel: long ? 'Papirflate' : 'Papirfinish', allLabel: 'Alle',
              label: 'Prøvefilter', emptyText: 'Ingen flere papirtyper', triggerLabel: 'Velg papir',
              editLabel: item => 'Endre ' + item.label, removeLabel: item => 'Fjern ' + item.label,
              markedLabel: item => item.label + ' er markert. Trykk på slettetasten igjen for å fjerne valget.' } } }}
        texts={{ showMore: 'Vis flere', rowCount: (n,total) => n + ' av ' + total + ' rader vises' }}
        columns={[
          {key:'id',label:'Prøvetrykk',value:item => item.id,cell:item => (
            <DetailPanel title={'Prøvetrykk ' + item.id} openLabel={'Prøvetrykk ' + item.id} closeLabel="Lukk detaljer">
              <p>{item.paper} · {item.weight} g/m²</p>
            </DetailPanel>
          )},
          {key:'paper',label:'Papir',value:item => item.paper,cell:item => item.paper},
          ...(weight ? [{key:'weight',label:'Vekt',value:(item:typeof stock[number]) => item.weight,cell:(item:typeof stock[number]) => item.weight + ' g/m²'}] : []),
          {key:'compare',label:'Sammenlign',cell:item => (
            <Checkbox label={'Sammenlign ' + item.id} checked={selection.includes(item.id)}
              disabled={selection.length >= 3 && !selection.includes(item.id)}
              onChange={next => setSelection(old => next ? [...old, item.id] : old.filter(id => id !== item.id))} />
          )},
        ]} />
      <SelectionComparison rows={selected} rowKey={item => item.id}
        rowLabel={item => <Button type="button" size="content" variant="text" onClick={() => setSelection(selection.filter(key => item.id !== key))}>Fjern {item.id}</Button>}
        caption="Sammenlign prøver" empty="Velg inntil tre prøver du vil sammenligne."
        properties={[{key:'paper', label:'Papir',cell:item => item.paper},{key:'weight', label:'Vekt',cell:item => item.weight + ' g/m²'}]} />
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
  const choices = [side === 'one' ? 'Ensidig' : 'Tosidig', checked ? 'med omslag' : 'uten omslag', proof ? 'med prøvetrykk' : 'uten prøvetrykk'].join(' · ')
  const invalid = Boolean(from && to && to < from)
  const ticket = [choices, from && 'Fra ' + from, to && 'Til ' + to].filter(Boolean).join(' · ')
  return (
    <div className="grid min-w-0 gap-3">
      {order && <PageHeader title="Utstillingsplakater" metadata="50 eksemplarer · A3" />}
      <div hidden={review}>
        <div className="grid min-w-0 gap-3">
          <RadioGroup label="Trykksider" options={[{value:'one', label:'Én side'}, {value:'both', label:'Begge sider'}]} value={side} onChange={setSide} />
          <Checkbox label="Ta med omslag" checked={checked} onChange={setChecked} />
          <Switch label="Be om prøvetrykk" checked={proof} onChange={setProof} />
          <DateRangePicker label="Produksjonsperiode" start={{label:'Fra',value:from,onChange:setFrom}}
            end={{label:'Til',value:to,onChange:setTo}} orderError="Velg en sluttdato som er lik eller senere enn startdatoen." />
        </div>
      </div>
      <InlineFeedback message={review ? 'Trykkordre · ' + ticket : choices} />
      {order && (
        <Button disabled={invalid} onClick={() => setReview(!review)}>
          {review ? 'Endre bestilling' : 'Se over ordre'}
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
    if (state === 'error') throw new Error('Frakoblet')
    if (state === 'empty') return ''
    return state === 'loading' ? 'To forsinkede prøvetrykk.' : 'Tre prøvetrykk er klare.'
  }, [state])
  const response = useResource('proofs', load)
  return (
    <div className="grid min-w-0 gap-3">
      <PageHeader title="Utskriftskø" metadata="Verksted / 02" summary="Se hvordan køen håndterer en forsinkelse eller en feil." />
      <ControlGroup label="Simuler svar">
        {Object.entries({loading: 'Laster', empty: 'Tom', error: 'Feil', ready: 'Klar'}).map(([key, label]) => (
          <Button type="button" key={key} variant="outline" aria-pressed={state === key} onClick={() => setState(key)}>{label}</Button>
        ))}
      </ControlGroup>
      <div className="min-h-32">
        {response.data && <InlineFeedback message={response.data} />}
        {response.phase === 'loading' && <LoadingState rows={3} label="Laster prøvetrykk" />}
        {response.phase === 'ready' && !response.data && <EmptyState message="Ingen prøvetrykk i kø." />}
        {response.phase === 'error' && <ErrorState message="Køen er frakoblet." retryLabel="Prøv igjen"
          retry={() => { setState('ready'); setNotice('Køen er tilkoblet igjen.') }} />}
      </div>
      <Toast message={notice} dismissLabel="Lukk melding" onDismiss={() => setNotice('')} />
    </div>
  )
}

const studios = [{id:'a',label:'Bokbinderi',point:'A'}, {id:'b',label:'Trykkeri',point:'B'}, {id:'c',label:'Lager',point:'C'}]

export function ExplorerDemo() {
  const [value, onChange] = useState('a')
  const shared = { items: studios, value, onChange, empty: 'Ingen rom.' }
  return (
    <div className="grid min-w-0 gap-4">
      <MapList {...shared} label="Romkart" details={item => item.point + ' · ' + item.label}
        map={(active, choose) => (
          <div className="grid grid-cols-3 place-items-center rounded-lg border bg-muted py-4">
            {studios.map(item => (
              <Button key={item.id} type="button" variant={active === item ? 'default' : 'outline'}
                className={item.id === 'b' ? 'mt-8' : 'mb-8'} onClick={() => choose(item.id)}
                aria-label={item.point + ' på kartet'}>{item.point}</Button>
            ))}
          </div>
        )} />
      <Gallery {...shared} label="Romgalleri" previous="Forrige" next="Neste" render={item => (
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
  const demo = navbar({ page:index ? 'home' : 'sample', mark:'AB', name:'Alex Bell', role:'Grafisk designer', label:'Verksted', lang:'nb' })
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
      <ControlGroup label="Bredde på forhåndsvisning">
        {['320','390','768','Auto'].map(width => <Button type="button" variant="outline" key={width} aria-pressed={width === size} onClick={() => setSize(width)}>{width}</Button>)}
      </ControlGroup>
      <Switch checked={index} onChange={setIndex} label="Til forsiden" />
      <div className="w-full overflow-x-auto">
        <div ref={panel} className="border" />
      </div>
    </div>
  )
}
