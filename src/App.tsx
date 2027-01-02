import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { IconArrowDown, IconBrandGithub, IconChevronRight } from '@tabler/icons-react'
import { CatalogLinks, CatalogMenu } from '@/components/catalog/catalog-navigation'
import { ComboboxSample } from '@/components/catalog/combobox-sample'
import { PopoverSample, SliderSample, TabsSample } from '@/components/catalog/control-samples'
import { FilterComboboxSample } from '@/components/catalog/filter-combobox-sample'
import { PageExample, Preview } from '@/components/catalog/preview'
import { Library } from '@/components/catalog/library'
import { NoteSample } from '@/components/catalog/note-sample'
import { SelectSample } from '@/components/catalog/select-sample'
import { SelectionSample } from '@/components/catalog/selection-sample'
import { SelectionComparisonSample, SelectionFiltersSample } from '@/components/catalog/selection-tools-sample'
import { TryExample, CollectionDemo, FormDemo, StateDemo, ExplorerDemo, NavigationDemo } from '@/components/catalog/workshop'
import { Specimen, groups } from '@/components/catalog/specimen'
import { ActionsSample, AlertSample, CardSample, SheetSample, WritingSample } from '@/components/catalog/standard-samples'
import { TableSample } from '@/components/catalog/table-sample'
import { Button } from '@/components/ui/button'
import { registry } from '@/lib/registry'

const noteItems = [
  { item: 'button', label: 'Knapp' },
  { item: 'input', label: 'Inndatafelt' },
  { item: 'dialog', label: 'Dialog' },
  { item: 'csp-provider', label: 'CSP-leverandør' },
] as const

const themes = [
  { id: 'portfolio', label: 'Portefølje' },
  { id: 'nordoy', label: 'Nordøy' },
  { id: 'hysvaer', label: 'Hysvær' },
  { id: 'training', label: 'Trening' },
  { id: 'coast', label: 'Solkysten' },
  { id: 'film', label: 'Film' },
  { id: 'field', label: 'Feltbok' },
  { id: 'lab-paper', label: 'Laboratorium' },
  { id: 'night', label: 'Nattfelt' },
  { id: 'room', label: 'Mitt rom' },
  { id: 'room-dark', label: 'Mitt rom · mørk' },
  { id: 'consulting', label: 'Konsulent' },
] as const

type Theme = typeof themes[number]['id']

function Diagram() {
  return (
    <div className="hero-diagram" aria-hidden="true">
      <div className="diagram-top"><span>FIG. A</span><span>ASSEMBLY / 01</span></div>
      <svg viewBox="0 0 250 139" fill="none" role="presentation">
        <path className="diagram-guide" d="M15 42H235M15 70H235M15 98H235M60 15V125M125 15V125M190 15V125" />
        <path className="diagram-outline" d="M125 17l83 35-83 35-83-35 83-35ZM42 69l83 35 83-35M42 86l83 35 83-35" />
        <path className="diagram-mark" d="M125 37l36 15-36 15-36-15 36-15Z" />
        <circle className="diagram-point" cx="125" cy="52" r="3" />
        <path className="diagram-outline" d="M24 19v12m-6-6h12m196 83v12m-6-6h12" />
      </svg>
      <div className="diagram-bottom"><span>KOMPONENT</span><span>SAMMENSETNING</span></div>
    </div>
  )
}

export function App() {
  const preview = new URLSearchParams(window.location.search).get('preview')
  const match = themes.find(theme => theme.id === preview)
  if (match) return <ThemedPage theme={match.id} />
  return <Catalog />
}

function ThemedPage({ theme }: { theme: Theme }) {
  useLayoutEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  return <PageExample />
}

function Catalog() {
  const [theme, setTheme] = useState<Theme>('portfolio')
  const [section, setSection] = useState(() => window.location.hash.slice(1) || 'interface-standard')
  const headerRef = useRef<HTMLElement>(null)
  const themeFrame = useRef(0)
  const themeChoices = useRef<HTMLDivElement>(null)

  function nextThemes() {
    const group = themeChoices.current!
    const right = group.getBoundingClientRect().right
    const next = Array.from(group.children).find(item => item.getBoundingClientRect().right > right + 1)
    const target = next ?? group.firstElementChild
    target?.scrollIntoView({ block: 'nearest', inline: 'start' })
  }

  function chooseTheme(next: Theme) {
    const root = document.documentElement
    if (root.dataset.theme === next) return
    cancelAnimationFrame(themeFrame.current)
    root.dataset.themeChanging = ''
    root.dataset.theme = next
    setTheme(next)
    themeFrame.current = requestAnimationFrame(() => {
      void document.fonts.ready.then(() => {
        if (root.dataset.theme === next) {
          themeChoices.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }
      })
      themeFrame.current = requestAnimationFrame(() => { delete root.dataset.themeChanging })
    })
  }

  useLayoutEffect(() => {
    const header = headerRef.current
    if (!header) return
    const root = document.documentElement
    const update = () => root.style.setProperty('--header-height', `${header.offsetHeight}px`)
    const observer = new ResizeObserver(update)
    update()
    observer.observe(header)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--header-height')
    }
  }, [])

  useEffect(() => {
    const initialAnchor = window.location.hash.slice(1)
    if (initialAnchor) document.getElementById(initialAnchor)?.scrollIntoView()
    const onHashChange = () => setSection(window.location.hash.slice(1) || 'interface-standard')
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <>
      <a className="skip-link" href="#catalog">Gå til katalogen</a>
      <header className="site-header" ref={headerRef}>
        <div className="page-axis site-header-inner">
          <div className="catalog-brand">
            <CatalogMenu section={section} />
            <a className="wordmark" href="/" aria-label="Assembly UI, forsiden">
              <svg className="wordmark-icon" viewBox="0 0 30 30" width="30" height="30" fill="none" aria-hidden="true">
                <path d="m7 12 8-4 8 4-8 4-8-4Zm0 4 8 4 8-4m-16 4 8 4 8-4" stroke="var(--primary-foreground)" strokeWidth="1.3" strokeLinejoin="round" />
              </svg>
              <span>Assembly<span className="wordmark-ui"> / UI</span></span>
            </a>
          </div>
          <div className="theme-strip">
            <div className="theme-choices" ref={themeChoices} role="group" aria-label="Velg tema">
              {themes.map(({ id, label }) => (
                <Button key={id} variant={theme === id ? 'default' : 'ghost'} aria-pressed={theme === id}
                  onClick={event => {
                    chooseTheme(id)
                    event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                  }}>
                  {label}
                </Button>
              ))}
            </div>
            <Button variant="ghost" size="icon" aria-label="Vis flere temaer" onClick={nextThemes}>
              <IconChevronRight aria-hidden="true" />
            </Button>
          </div>
          <div className="header-actions">
            <span className="release-tag">v{registry.version}</span>
            <a className="repo-link" href="https://github.com/johan-eilertsen/ui" aria-label="Assembly UI på GitHub">
              <IconBrandGithub size={18} stroke={1.7} aria-hidden="true" /><span>GitHub</span>
            </a>
          </div>
        </div>
      </header>
      <main>
        <div className="page-axis catalog-page">
          <section className="hero" aria-labelledby="workshop-title">
            <div className="hero-copy">
              <p className="eyebrow">Johan Eilertsen</p>
              <h1 id="workshop-title">Fra del <em>til helhet.</em></h1>
              <p className="hero-description">Her kan du prøve komponentene jeg bruker i prosjektene mine. <a className="underline underline-offset-4" href="#verksted">Bytt tema</a> og se hvordan den samme knappen ser ut i ulike produkter.</p>
              <a className="hero-link" href="#levels">Fra komponent til side <IconArrowDown size={16} stroke={1.8} aria-hidden="true" /></a>
            </div>
            <Diagram />
          </section>
          <div id="catalog" tabIndex={-1} className="catalog-layout">
            <aside className="catalog-index">
              <h2 className="eyebrow">KATALOG</h2>
              <CatalogLinks section={section} />
            </aside>
            <div className="catalog-items">
              <section id="levels" aria-labelledby="levels-title" className="levels">
                <h2 id="levels-title">Fra komponent til side</h2>
                <dl>
                  {groups.map(({ label, description, example }) => (
                    <div key={label}>
                      <dt><a className="text-link" href={`#${example}`}>{label} <IconArrowDown size={14} aria-hidden="true" /></a></dt>
                      <dd>{description}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <Specimen item="interface-standard" summary="Menylinjen kombinerer merke, navn, rolle og returlenke. Prøv en smal bredde og se hva som blir stående." installItems={[{ item: 'interface-standard', label: 'Tema og navigasjon' }, { item: 'data-table', label: 'Datatabell' }, { item: 'choice-fields', label: 'Valgfelt' }]} usage={`navbar({ page, mark, name, role, label, lang, home })`}>
                <TryExample name="menylinjen"><NavigationDemo /></TryExample>
              </Specimen>
              <Specimen item="select" summary="Velg papirfinish. Arkstørrelsen er fast." usage={`<Select items={finishes} value={finish} onValueChange={setFinish}>
  <SelectTrigger aria-label="Paper finish" icon={<IconTexture />}>
    <SelectValue />
  </SelectTrigger>
  <SelectContent alignItemWithTrigger={false}
    positionerProps={{ collisionPadding: 8 }}>
    <SelectGroup>
      {finishes.map(({ value, label }) => (
        <SelectItem key={value} value={value}>{label}</SelectItem>
      ))}
    </SelectGroup>
  </SelectContent>
</Select>`}>
                <SelectSample />
              </Specimen>
              <Specimen item="table-controls" summary="Sorter etter antall ark for å se hva du snart går tom for." usage={`<SearchFilter items={materials} value={material}
  onValueChange={setMaterial} label="Search materials"
  emptyText="No matching materials." triggerLabel="All stock"
  clearLabel="Clear material filter" />

<th aria-sort={direction === 'asc' ? 'ascending' :
               direction === 'desc' ? 'descending' : undefined}>
  <SortButton label="Material" direction={direction}
    onClick={() => column.toggleSorting()} />
</th>`}>
                <TableSample />
              </Specimen>
              <Specimen item="combobox" summary="Søk etter BP og velg bjørkefiner for å se hvor mange plater som er igjen." usage={`<Combobox items={materials} value={material} onValueChange={setMaterial}
  itemToStringLabel={(item) => item.name}
  itemToStringValue={(item) => item.code} autoHighlight>
  <ComboboxInputGroup>
    <ComboboxInput aria-label="Stock material" />
    <ComboboxClear aria-label="Clear material" />
    <ComboboxTrigger aria-label="Show materials" />
  </ComboboxInputGroup>
  <ComboboxContent>
    <ComboboxEmpty>No matching materials.</ComboboxEmpty>
    <ComboboxList<Material>>
      {(item) => <ComboboxItem key={item.code} value={item} disabled={item.unavailable}>
        {item.name}<ComboboxItemIndicator />
      </ComboboxItem>}
    </ComboboxList>
  </ComboboxContent>
</Combobox>`}>
                <ComboboxSample />
              </Specimen>
              <Specimen item="alert" summary="Sjekk lageret eller prøv utskriften på nytt." usage={`<Alert role="status" size="compact">
  <AlertDescription>{stockMessage}</AlertDescription>
</Alert>
<Alert variant="destructive">
  <AlertDescription role="alert">{errorMessage}</AlertDescription>
  <Button onClick={retry}>Retry</Button>
</Alert>`}>
                <AlertSample />
              </Specimen>
              <Specimen item="sheet" summary="Åpne sjekklisten og rull til siste punkt." usage={`<Sheet open={open} onOpenChange={setOpen}>
  <SheetTrigger render={<Button />}>Open print checklist</SheetTrigger>
  <SheetContent side="top">
    <SheetHeader>
      <SheetTitle>Checklist</SheetTitle>
      <SheetClose render={<Button variant="outline" />}>Done</SheetClose>
    </SheetHeader>
    {checklist}
  </SheetContent>
</Sheet>`}>
                <SheetSample />
              </Specimen>
              <Specimen item="popover" summary="Åpne papirdetaljene. Trykk Escape for å gå tilbake til knappen." usage={`<Popover open={open} onOpenChange={setOpen}>
  <PopoverTrigger render={<Button />}>Paper details</PopoverTrigger>
  <PopoverContent aria-label="Cotton proof stock"
    positionerProps={{ side: 'bottom', align: 'start' }}>
    A warm white sheet for checking ink density.
  </PopoverContent>
</Popover>`}>
                <PopoverSample />
              </Specimen>
              <Specimen item="slider" summary="Juster størrelsen på prøvetrykket i trinn på 0,25×." usage={`<span id="proof-scale">Proof scale</span>
<Slider min={1} max={3} step={0.25}
  value={scale} onValueChange={setScale}
  aria-labelledby="proof-scale" getAriaLabel={() => 'Proof scale'} />`}>
                <SliderSample />
              </Specimen>
              <Specimen item="tabs" summary="Flytt fokus med piltastene. Velg fane med Enter eller mellomrom." usage={`<Tabs defaultValue="matte">
  <TabsList variant="line" aria-label="Proof finish">
    <TabsTrigger value="matte">Matte finish</TabsTrigger>
    <TabsTrigger value="satin">Satin finish</TabsTrigger>
  </TabsList>
  <TabsContent value="matte">Less reflection.</TabsContent>
  <TabsContent value="satin">A slight sheen.</TabsContent>
</Tabs>`}>
                <TabsSample />
              </Specimen>
              <Specimen item="list-controls" summary="Velg Trykk og sorter etter navn." usage={`<ListControls
  filter={{ label: 'Format', options: formats, value: format,
            onValueChange: setFormat }}
  sort={{ label: 'Sort by', options: orders, value: order,
          onValueChange: setOrder }}
/>`}>
                <Library />
              </Specimen>
              <Specimen item="material-card" summary="Slå på lasting for å se hvilke opplysninger som blir stående." installItems={[{ item: 'card', label: 'Kort' }, { item: 'badge', label: 'Merke' }, { item: 'skeleton', label: 'Plassholder' }]} usage={`<Card aria-busy={loading}>
  <CardHeader>
    <CardTitle as="h3">Cotton paper</CardTitle>
    <CardDescription>Untrimmed, warm white stock</CardDescription>
  </CardHeader>
  <CardContent>
    <CardInset shape="concentric">
      {loading ? <Skeleton className="h-4 w-3/4" /> : <Badge>In stock</Badge>}
    </CardInset>
  </CardContent>
</Card>`}>
                <CardSample />
              </Specimen>
              <Specimen item="writing-fields" summary="Lagre en merknad for å se den under feltet." installItems={[{ item: 'label', label: 'Etikett' }, { item: 'textarea', label: 'Tekstområde' }]} usage={`<Label htmlFor="proof-note">Proofing note</Label>
<Textarea id="proof-note" name="note" rows={3} required />`}>
                <WritingSample />
              </Specimen>
              <Specimen item="filter-combobox" summary="Velg et materiale. Trykk på navnet for å endre valget eller på × for å fjerne det." usage={`<FilterCombobox
  tabs={groups} items={matchingChoices} value={filters} inputValue={query}
  open={open} editingId={editingId}
  onValueChange={setFilters} onInputValueChange={setQuery}
  onOpenChange={setOpen} onEditingIdChange={setEditingId}
  texts={{
    label: 'Workshop filters', placeholder: 'Search', allLabel: 'All', tabsLabel: 'Choice groups',
    triggerLabel: 'Show workshop choices', emptyText: 'No matching choices.',
    editLabel: (item) => \`Edit \${item.category}: \${item.label}\`,
    removeLabel: (item) => \`Remove \${item.category}: \${item.label}\`,
  }}
/>`}>
                <FilterComboboxSample />
              </Specimen>
              <Specimen item="selection" summary="Sorter etter trykkdato for å finne det tidligste opplaget. Vis deretter resten." usage={`<Selection
  rows={proofs} rowKey={(proof) => proof.id}
  caption="Workshop proof runs" empty="No proof runs."
  columns={[
    { key: 'proof', label: 'Proof', cell: (proof) => proof.name },
    { key: 'printed', label: 'Printed', value: (proof) => proof.printed,
      cell: (proof) => proof.printed === null ? 'Not printed' : dateFormat.format(proof.printed) },
  ]}
  texts={{ showMore: 'Show more', rowCount: (shown, total) => \`\${shown} of \${total} proof runs\` }}
/>`}>
                <SelectionSample />
              </Specimen>
              <Specimen item="selection-filters" summary="Søk etter papir, legg til en overflate eller nullstill søket." usage={`<SelectionFilters
  query={query} onQueryChange={setQuery}
  items={finishes} value={filters} onValueChange={setFilters}
  onReset={() => { setQuery(''); setFilters([]) }}
  texts={filterTexts}
/>`}>
                <SelectionFiltersSample />
              </Specimen>
              <Specimen item="note-review" installItems={noteItems} summary="Velg en tekstfil for å se navn og størrelse ved siden av notatet. Filen blir på enheten din." usage={`<CSPProvider>
  <Input type="search" aria-label="Search notes" value={query}
    onChange={(event) => setQuery(event.currentTarget.value)} />
  <Input type="file" aria-label="Attach a text file" accept=".txt"
    ref={fileField} onChange={attachFile} />
  <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger render={<Button />}>Review note</DialogTrigger>
    <DialogContent>
      <DialogTitle>{note.title}</DialogTitle>
      <DialogDescription>{note.text}</DialogDescription>
      <DialogClose render={<Button variant="outline" />}>
        Back to notes
      </DialogClose>
    </DialogContent>
  </Dialog>
</CSPProvider>`}>
                <NoteSample />
              </Specimen>
              <Specimen item="proof-actions" summary="Samle lenker og handlinger i en meny. Be om bekreftelse før arbeid forkastes." installItems={[{ item: 'menu', label: 'Meny' }, { item: 'alert-dialog', label: 'Bekreftelse' }]} usage={`<Menu>
  <MenuTrigger render={<Button />}>Options</MenuTrigger>
  <MenuContent>
    <MenuItem onClick={pin}>Pin proof</MenuItem>
    <MenuItem href="#material-card">View material</MenuItem>
  </MenuContent>
</Menu>
<AlertDialog>
  <AlertDialogTrigger render={<Button />}>Discard proof</AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogTitle>Discard the workshop proof?</AlertDialogTitle>
    <AlertDialogDescription>The proof will be removed.</AlertDialogDescription>
    <AlertDialogCancel render={<Button variant="outline" />}>Keep proof</AlertDialogCancel>
    <AlertDialogAction render={<Button variant="destructive" />} onClick={discard}>Discard</AlertDialogAction>
  </AlertDialogContent>
</AlertDialog>`}>
                <ActionsSample />
              </Specimen>
              <Specimen item="selection-comparison" summary="Velg prøvetrykkene du vil sammenligne. Hvert trykk får en egen kolonne." usage={`<SelectionComparison
  rows={selectedProofs} rowKey={(proof) => proof.id} rowLabel={(proof) => proof.name}
  properties={[
    { key: 'stock', label: 'Paper stock', cell: (proof) => proof.stock },
    { key: 'defects', label: 'Print defects', cell: (proof) => proof.defects },
  ]}
  caption="Selected proofs" empty="Choose at least one proof to compare." unknown="Unknown"
/>`}>
                <SelectionComparisonSample />
              </Specimen>
              <Specimen item="page-states" summary="Se hvordan siden håndterer venting og feil. Prøv på nytt etter en feil." usage={`<ErrorState message="Offline." retryLabel="Retry" retry={refresh} />`}>
                <TryExample name="sidetilstander"><StateDemo /></TryExample>
              </Specimen>
              <Specimen item="explorer" summary="Velg et rom på plantegningen, i listen eller ved å bla i galleriet." usage={`<MapList {...places} map={renderMap} details={renderStudio} />`}>
                <TryExample name="kart og galleri"><ExplorerDemo /></TryExample>
              </Specimen>
              <Specimen item="fields" summary="Velg trykk, angi innstillinger og kontroller datointervallet." installItems={[{ item: 'fields', label: 'Skjemafelt' }, { item: 'choice-fields', label: 'Valgfelt' }, { item: 'page-states', label: 'Tilstander' }]} usage={`<DateRangePicker label="Schedule" start={from} end={to} orderError="Check dates" />`}>
                <TryExample name="skjemamalen"><FormDemo /></TryExample>
              </Specimen>
              <Specimen item="data-table" summary="Søk i 200 prøver, velg kolonner, åpne detaljer og sammenlign tre papirtyper." installItems={[{ item: 'data-table', label: 'Datatabell' }, { item: 'selection-comparison', label: 'Sammenligning' }, { item: 'choice-fields', label: 'Valgfelt' }, { item: 'page-states', label: 'Tilstander' }, { item: 'interface-standard', label: 'Tema og navigasjon' }]} usage={`<DataTable {...table} filter={filters} matches={matches} resultLabel={count} />`}>
                <TryExample name="tabellmalen"><CollectionDemo /></TryExample>
              </Specimen>
              <Specimen item="print-order" summary="Bestill 50 utstillingsplakater med skjemamalen. Se gjennom ordren og endre bestillingen." installItems={[{ item: 'pages', label: 'Sidemaler' }, { item: 'fields', label: 'Skjemafelt' }, { item: 'choice-fields', label: 'Valgfelt' }, { item: 'page-states', label: 'Tilstander' }, { item: 'button', label: 'Knapp' }]} usage={`<PageHeader title="Exhibition posters" metadata="50 copies · A3" />
<RadioGroup label="Print sides" options={sides} value={side} onChange={setSide} />
<Button onClick={review}>Review ticket</Button>`}>
                <TryExample name="trykkbestillingen"><FormDemo order /></TryExample>
              </Specimen>
              <section className="levels" id="verksted" tabIndex={-1} aria-labelledby="verksted-title">
                <h2 id="verksted-title">Sammenlign temaer</h2>
                <TryExample name="to temaer og tre skjermbredder"><Preview themes={themes} /></TryExample>
                <details className="specimen-body min-w-0">
                  <summary className="cursor-pointer font-medium">Hva er nytt i {registry.version}?</summary>
                  <div className="grid gap-3 pt-4">
                    <p><strong>0.18.0</strong> · Bruk AppShell til navigasjon, ExplorerPage til oversikten og FormPage til redigering. ActionBar flytter ekstra handlinger til en meny når de ikke får plass.</p>
                    <p><strong>0.17.2</strong> · Escape og flytting av fokus avbryter ventende trykk i filteret.</p>
                    <p><strong>0.17.0</strong> · Faner deler inn valgene i filteret. Aktiv sortering er synlig i tabellhodet.</p>
                    <p>Før oppgradering må du sjekke hvilke filer du bruker. Ta vare på den gamle utgaven, oppdater de berørte delene sammen og prøv tastatur, zoom og mobilvisning. Gjenopprett hele settet ved feil.</p>
                    <a className="text-link" href={`/r/v${registry.version}/pages.json`}>Hent sidemalene</a>
                  </div>
                </details>
              </section>
            </div>
          </div>
        </div>
      </main>
      <footer className="site-footer">
        <div className="page-axis site-footer-inner">
          <span>Assembly / UI</span>
          <p>Bygget med <a href="https://ui.shadcn.com/">shadcn/ui</a> og <a href="https://base-ui.com/">Base UI</a>. <a href="/LICENSE.txt">MIT-lisens</a> · <a href="/FONT-LICENSES.txt">Skriftlisenser</a></p>
        </div>
      </footer>
    </>
  )
}
