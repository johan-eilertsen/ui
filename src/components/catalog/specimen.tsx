import { useState, type ReactNode } from 'react'
import { IconArrowUpRight, IconCheck, IconChevronDown, IconCode, IconCopy } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import manifest from '../../../registry.json'
import { registry } from '@/lib/registry'

type InstallItem = 'pages' | 'interface-standard' | 'explorer' | 'page-states' | 'data-table' | 'choice-fields' | 'fields' | 'list-controls' | 'select' | 'combobox' | 'filter-combobox' | 'table-controls' | 'selection' | 'selection-filters' | 'selection-comparison' | 'button' | 'input' | 'dialog' | 'csp-provider' | 'alert' | 'card' | 'badge' | 'skeleton' | 'label' | 'textarea' | 'menu' | 'alert-dialog' | 'sheet' | 'popover' | 'slider' | 'tabs'

function InstallCommand({ item, label, grouped }: { item: InstallItem; label: string; grouped: boolean }) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const command = `npx shadcn@${registry.cli} add ${registry.homepage}r/v${registry.version}/${item}.json`

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
  }

  return (
    <div className="grid min-w-0 gap-2">
      {grouped && <h3 className="font-semibold">{label}</h3>}
      <div className="command">
        <code>{command}</code>
        <Button variant="outline" size="icon" aria-label={`Kopier installasjonskommandoen for ${label}`} onClick={copy}>
          {copyStatus === 'copied' ? <IconCheck data-icon="inline-start" /> : <IconCopy data-icon="inline-start" />}
        </Button>
      </div>
      <p className={copyStatus === 'idle' ? 'sr-only' : 'copy-status'} role="status">
        {copyStatus === 'copied' ? 'Kommandoen er kopiert.' : copyStatus === 'failed' ? 'Kunne ikke kopiere. Marker kommandoen ovenfor.' : ''}
      </p>
      {grouped && <SourceLink item={item} label={label} />}
    </div>
  )
}

function SourceLink({ item, label }: { item: InstallItem; label?: string }) {
  return (
    <a className="text-link justify-self-start" href={`/r/v${registry.version}/${item}.json`}>
      {label ? `Vis kildekoden for ${label}` : 'Vis kildekoden'} <IconArrowUpRight size={14} stroke={1.7} aria-hidden="true" />
    </a>
  )
}

type SpecimenProps = {
  summary: string
  usage: string
  children: ReactNode
} & ({ item: InstallItem & keyof typeof rules; installItems?: never } | {
  item: 'print-order' | 'data-table' | 'fields' | 'interface-standard' | 'note-review' | 'material-card' | 'writing-fields' | 'proof-actions'
  installItems: readonly { item: InstallItem; label: string }[]
})

export function Specimen({ item, installItems, summary, usage, children }: SpecimenProps) {
  const { name: title, number } = entries.find(entry => entry.id === item)!
  return (
    <section id={item} tabIndex={-1} className="specimen" aria-labelledby={`${item}-title`}>
      <header className="specimen-title">
        <span className="specimen-index" aria-hidden="true">{number} /</span>
        <div>
          <div className="eyebrow">{rules[item][0]}</div>
          <h2 id={`${item}-title`}>{title}</h2>
          <p>{summary}</p>
        </div>
      </header>
      <div className="specimen-frame">
        <div className="specimen-bar"><span className="live-dot" aria-hidden="true" /> Prøv selv</div>
        {children}
        <details className="specimen-source">
          <summary>
            <IconCode size={17} stroke={1.6} aria-hidden="true" />
            Installasjon og kode
            <IconChevronDown className="summary-chevron" size={15} stroke={1.6} aria-hidden="true" />
          </summary>
          <div className="source-content">
            <p>Assembly {registry.version} · Base UI og Tailwind 4</p>
            <Guidance item={item} />
            <Parts items={installItems?.map(entry => entry.item) ?? [item as InstallItem]} />
            {installItems ? installItems.map(({ item: entry, label }) => (
              <InstallCommand key={entry} item={entry} label={label} grouped />
            )) : <InstallCommand item={item} label={title} grouped={false} />}
            <pre><code>{usage}</code></pre>
            {!installItems && <SourceLink item={item} />}
          </div>
        </details>
      </div>
    </section>
  )
}

const rules = {
  'list-controls': ['Molekyl', 'Velg kategori og sortering i en kort liste.', 'Bruk hele tabellfilteret i en søkbar tabell.', 'Bytt felt med Tab og endre sortering uten å miste kategorien.'],
  select: ['Komponent', 'Velg ett alternativ i en kort liste.', 'Bruk et kombinasjonsfelt når det er nyttig å søke.', 'Flytt med piltastene og velg med Enter. Kontroller at utilgjengelige valg hoppes over.'],
  'table-controls': ['Komponent', 'Sorter en kolonne eller velg ett alternativ i en eksisterende visning.', 'Samle alle filtre i ett felt.', 'Trykk to ganger på en kolonne og sjekk rekkefølgen og hva skjermleseren leser opp.'],
  'note-review': ['Mønster', 'Les et notat der du er.', 'Skill redigering fra forhåndsvisning.', 'Escape skal flytte fokus tilbake. Prøv et festet notat og et søk uten treff.'],
  combobox: ['Komponent', 'Søk i en liste etter navn eller kode.', 'Bruk TableFilter til flere kriterier.', 'Skriv inn en kode, tøm feltet og prøv utilgjengelige valg og søk uten treff.'],
  alert: ['Komponent', 'Forklar resultatet der det oppstår.', 'En vanlig oppdatering trenger ingen dialog.', 'Sjekk at meldingen kan forstås uten farger.'],
  'material-card': ['Molekyl', 'Sett av plass til hver verdi som lastes inn.', 'Behold bekreftede opplysninger under oppdatering.', 'Prøv treg lasting, manglende verdier og redusert bevegelse.'],
  'writing-fields': ['Molekyl', 'Knytt en synlig etikett og hjelpetekst til feltet.', 'Behold etiketten når brukeren skriver.', 'Trykk på etiketten og send inn et tomt obligatorisk felt.'],
  'proof-actions': ['Mønster', 'Samle beslektede handlinger og be om bekreftelse før sletting.', 'Hold vanlige handlinger synlige.', 'Prøv piltastene og sjekk hvor fokus havner når du avbryter.'],
  sheet: ['Komponent', 'Vis en midlertidig sjekkliste.', 'Bruk en egen side hvis listen skal ha en egen adresse.', 'Bruk Tab til siste valg og lukk med Escape.'],
  popover: ['Komponent', 'Vis forklaringen ved siden av det den gjelder.', 'Gjør viktig informasjon tilgjengelig uten musepeker.', 'Klikk utenfor og sjekk plassering og fokus.'],
  slider: ['Komponent', 'Juster en verdi mellom to grenser.', 'Bruk et tallfelt for verdier uten fast grense.', 'Prøv begge ytterpunktene, trinnene og en låst verdi.'],
  tabs: ['Komponent', 'Bytt innhold på samme sted.', 'Bruk lenker til andre sider.', 'Piltastene flytter fokus. Enter åpner fanen.'],
  'filter-combobox': ['Molekyl', 'Søk og rediger flere valg i ett felt.', 'Fanene avgrenser listen. Filteret endres først når du velger et treff.', 'Første trykk på slettetasten markerer. Det neste fjerner valget. Escape avbryter redigering.'],
  selection: ['Molekyl', 'Sorter eller vis flere rader i en liste.', 'La produktet bestemme hvilke data som vises.', 'Prøv en tom liste. Vis deretter flere rader og sjekk fokus.'],
  'selection-filters': ['Molekyl', 'Kombiner fritekst med valg som kan endres.', 'Hold visningsvalg adskilt fra filterkriteriene.', 'Rediger et valg og avbryt. Sjekk at søk og antall er bevart.'],
  'selection-comparison': ['Mønster', 'Sammenlign valgte rader side om side.', 'Behold valg som skjules av et søk.', 'Fjern en kolonne og sjekk at resten beholder rekkefølgen.'],
  'interface-standard': ['Grunnlag', 'Bruk felles tema og navigasjon som utgangspunkt.', 'Endre bare verdiene som hører til et eget tema.', 'På en smal skjerm forsvinner rollen før navnet. Returlenken skal alltid være synlig.'],
  fields: ['Mal', 'Sett sammen avkryssing, enkeltvalg og lokale datoer.', 'Bruk radioknapper når bare ett alternativ kan velges.', 'Sjekk datorekkefølge, tastaturvalg og tilhørende feilmeldinger.'],
  'page-states': ['Mønster', 'Vis status, mulighet for nytt forsøk eller en kort bekreftelse.', 'La viktige feilmeldinger bli stående.', 'Prøv lasting, tom visning, feil, nytt forsøk og bekreftet resultat.'],
  explorer: ['Mønster', 'Bruk samme ID for et sted i alle visninger.', 'Tilby også en liste ved siden av kartet.', 'Bytt visning begge veier og sjekk at samme sted er valgt.'],
  'data-table': ['Mal', 'Filtrer, sorter og sammenlign innhold.', 'Samle alle filtervalg i søkefeltet.', 'Prøv en lang etikett, et søk uten treff og et skjult valg.'],
  'print-order': ['Side', 'Velg format, antall og gjennomgang for en trykkjobb.', 'La siden eie opplysningene om jobben.', 'Endre et valg, se gjennom ordren og gå tilbake til de samme verdiene.'],
} as const

const levels = [
  { kind: 'Grunnlag', label: 'Grunnlag', description: 'Temaet bestemmer skrift og farger for blant annet tekst, bakgrunn og fokus. Portefølje viser standardtemaet Tusj. Bytt tema øverst på siden for å se det samme eksemplet med andre farger og skrifter.', example: 'interface-standard' },
  { kind: 'Komponent', label: 'Komponenter', description: 'En komponent løser én oppgave. En valgliste lar deg for eksempel velge overflate på papiret.', example: 'select' },
  { kind: 'Molekyl', label: 'Molekyler', description: 'Et molekyl setter flere komponenter sammen til én kontroll. Tabellfilteret kombinerer søk, visningsvalg, antall treff og nullstilling.', example: 'selection-filters' },
  { kind: 'Mønster', label: 'Mønstre', description: 'Et mønster beskriver en handlingsrekke. Åpne et notat, les det og gå tilbake til trefflisten uten å miste plassen.', example: 'note-review' },
  { kind: 'Mal', label: 'Maler', description: 'En mal setter sammen kontroller og mønstre for en oppgave som går igjen. Skjemamalen lar deg velge trykkinnstillinger og kontrollere datoer.', example: 'fields' },
  { kind: 'Side', label: 'Sider', description: 'En side fyller malen med en konkret oppgave og tilhørende data. Bestill plakater og se gjennom trykkordren.', example: 'print-order' },
] as const

const names = {
  'interface-standard': 'Tema og navigasjon',
  'select': 'Valgliste',
  'table-controls': 'Tabellkontroller',
  'combobox': 'Kombinasjonsfelt',
  'alert': 'Varsel',
  'sheet': 'Sidepanel',
  'popover': 'Infoboks',
  'slider': 'Glidebryter',
  'tabs': 'Faner',
  'list-controls': 'Listekontroller',
  'material-card': 'Kort, merke og plassholder',
  'writing-fields': 'Etikett og tekstområde',
  'filter-combobox': 'Kombinasjonsfilter',
  'selection': 'Utvalg',
  'selection-filters': 'Tabellfilter',
  'note-review': 'Les notat',
  'proof-actions': 'Meny og bekreftelse',
  'selection-comparison': 'Sammenligning',
  'page-states': 'Sidetilstander',
  'explorer': 'Kart og galleri',
  'fields': 'Skjemamal',
  'data-table': 'Tabellmal',
  'print-order': 'Trykkbestilling',
} satisfies Record<keyof typeof rules, string>

const entries = (Object.keys(names) as (keyof typeof names)[]).map((id, index) => ({
  id, name: names[id], number: String(index + 1).padStart(2, '0'),
}))

export const groups = levels.map(level => ({
  ...level, items: entries.filter(({ id }) => rules[id][0] === level.kind),
}))

function Parts({ items }: { items: readonly InstallItem[] }) {
  return (
    <div className="grid gap-2">
      <h3 className="font-semibold">Dette følger med</h3>
      {items.map(name => {
        const entry = manifest.items.find(row => row.name === name)!
        const parts = entry.files.filter(file => file.path.endsWith('.tsx') || file.path.startsWith('standard/'))
        return (
          <p key={name} className="wrap-anywhere">
            <strong>{name}</strong> · {parts.map(file => file.path.split('/').pop()!.replace('.tsx', '')).join(' · ')}
          </p>
        )
      })}
    </div>
  )
}

function Guidance({ item }: { item: keyof typeof rules }) {
  const [kind, use, avoid, test] = rules[item]
  return (
    <div className="grid gap-2 text-sm">
      <p><strong>{kind}</strong> · {use} {avoid}</p>
      <p><strong>Kontroll</strong> · {test}</p>
      <p>Prøv 320 og 390 piksler, tastatur, berøring, forstørret tekst og et annet tema. Sjekk <code>--foreground</code>, <code>--background</code> og <code>--ring</code> før du endrer lokal stil.</p>
    </div>
  )
}
