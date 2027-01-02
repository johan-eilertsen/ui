import { useState } from 'react'
import { IconPrinter } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ActionBar, AppShell, ExplorerPage, FormPage } from '@/components/assembly/pages'
import { DetailPanel, InlineFeedback } from '@/components/assembly/page-states'
import { ControlGroup } from '@/components/assembly/data-table'

export function PageExample() {
  const [view, setView] = useState<'list' | 'form'>('list')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [title, setTitle] = useState('Vårutstilling')
  function open(next: typeof view) {
    setError('')
    setMessage('')
    setView(next)
  }
  return (
    <main className="p-4">
      <AppShell navigation={
        <nav aria-label="Verksted" className="flex items-center justify-between gap-2 border-b pb-3">
          <IconPrinter aria-hidden="true" />
          <Button variant="ghost" type="button" onClick={() => open('list')}>Trykksaker</Button>
        </nav>
      }>
        {view === 'list' ? (
          <ExplorerPage title="Plakater" summary="Én jobb er klar for gjennomgang." actions={
            <ActionBar label="Plakathandlinger" more="Flere handlinger"
              primary={{ id: 'edit', label: 'Rediger', run: () => open('form') }}
              actions={[
                { id: 'review', label: 'Merk som gjennomgått', run: () => setMessage('Gjennomgått') },
                { id: 'reset', label: 'Tilbakestill', run: () => { setTitle('Vårutstilling'); setMessage('Opprinnelig tittel er tilbake.') } },
              ]} />
          }>
            <article className="grid gap-3 rounded-lg border bg-card p-4 text-card-foreground">
              <h3 className="text-xl font-medium">{title}</h3>
              <p>50 eksemplarer · A3</p>
              <DetailPanel title="Papir og trykk" openLabel="Detaljer" closeLabel="Lukk">
                <p>Matt papir · ensidig trykk</p>
              </DetailPanel>
            </article>
            <InlineFeedback message={message} />
          </ExplorerPage>
        ) : (
          <FormPage title="Rediger plakat" submit="Lagre" error={error} onSubmit={data => {
            const next = String(data.get('title')).trim()
            if (!next) { setError('Skriv en tittel.'); return }
            setTitle(next)
            open('list')
            setMessage('Tittelen er oppdatert i eksemplet.')
          }}>
            <label className="grid gap-2">Tittel<Input name="title" defaultValue={title} onChange={() => setError('')} /></label>
          </FormPage>
        )}
      </AppShell>
    </main>
  )
}

export function Preview({ themes }: { themes: readonly { id: string; label: string }[] }) {
  const [size, setSize] = useState(320)
  const [pair, setPair] = useState(['portfolio', 'training'])
  const options = themes.map(({ id, label }) => ({ value: id, label }))
  return (
    <div className="grid min-w-0 gap-4 pt-4">
      <p>Prøv den samme siden med to temaer. Dra sidelengs hvis visningen er bredere enn skjermen. Endringer gjelder bare i eksemplet.</p>
      <ControlGroup label="Skjermbredde i piksler">
        {[320, 768, 1260].map(width =>
          <Button type="button" key={width} variant={size === width ? 'default' : 'outline'} aria-pressed={size === width} onClick={() => setSize(width)}>{width}</Button>)}
      </ControlGroup>
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        {pair.map((theme, index) => (
          <div className="grid min-w-0 grid-cols-1 gap-3" key={index} data-preview-width={size}>
            <Select items={options} value={theme} onValueChange={value => {
              if (value) setPair(old => old.map((id, i) => i === index ? value : id))
            }}>
              <SelectTrigger className="w-full" aria-label={'Tema ' + (index + 1)}><SelectValue /></SelectTrigger>
              <SelectContent>{options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
            </Select>
            <div className="min-w-0 overflow-auto rounded-lg border">
              <iframe width={size} height="480" className="max-w-none" title={'Eksempel ' + (index + 1)} src={'/?preview=' + theme} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
