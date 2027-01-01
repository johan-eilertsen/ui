import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { IconArrowDown, IconArrowUpRight, IconBrandGithub } from '@tabler/icons-react'
import { ComboboxSample } from '@/components/catalog/combobox-sample'
import { PopoverSample, SliderSample, TabsSample } from '@/components/catalog/control-samples'
import { FilterComboboxSample } from '@/components/catalog/filter-combobox-sample'
import { Library } from '@/components/catalog/library'
import { NoteSample } from '@/components/catalog/note-sample'
import { SelectSample } from '@/components/catalog/select-sample'
import { SelectionSample } from '@/components/catalog/selection-sample'
import { SelectionComparisonSample, SelectionFiltersSample } from '@/components/catalog/selection-tools-sample'
import { TryExample, CollectionDemo, FormDemo, StateDemo, ExplorerDemo, NavigationDemo } from '@/components/catalog/workshop'
import { Specimen } from '@/components/catalog/specimen'
import { ActionsSample, AlertSample, CardSample, SheetSample, WritingSample } from '@/components/catalog/standard-samples'
import { TableSample } from '@/components/catalog/table-sample'
import { Button } from '@/components/ui/button'
import { registry } from '@/lib/registry'

const links = [
  { id: 'list-controls', name: 'List controls', number: '01' },
  { id: 'select', name: 'Select', number: '02' },
  { id: 'table-controls', name: 'Table controls', number: '03' },
  { id: 'note-review', name: 'Note review', number: '04' },
  { id: 'combobox', name: 'Combobox', number: '05' },
  { id: 'alert', name: 'Alert', number: '06' },
  { id: 'material-card', name: 'Card, Badge & Skeleton', number: '07' },
  { id: 'writing-fields', name: 'Label & Textarea', number: '08' },
  { id: 'proof-actions', name: 'Menu & Alert dialog', number: '09' },
  { id: 'sheet', name: 'Sheet', number: '10' },
  { id: 'popover', name: 'Popover', number: '11' },
  { id: 'slider', name: 'Slider', number: '12' },
  { id: 'tabs', name: 'Tabs', number: '13' },
  { id: 'filter-combobox', name: 'Filter combobox', number: '14' },
  { id: 'selection', name: 'Selection', number: '15' },
  { id: 'selection-filters', name: 'Selection filters', number: '16' },
  { id: 'selection-comparison', name: 'Selection comparison', number: '17' },
  { id: 'interface-standard', name: 'Foundations', number: '18' },
  { id: 'fields', name: 'Form template', number: '19' },
  { id: 'page-states', name: 'Page states', number: '20' },
  { id: 'explorer', name: 'Map and gallery', number: '21' },
  { id: 'data-table', name: 'Collection template', number: '22' },
] as const

const noteItems = [
  { item: 'button', label: 'Button' },
  { item: 'input', label: 'Input' },
  { item: 'dialog', label: 'Dialog' },
  { item: 'csp-provider', label: 'CSP provider' },
] as const

const themes = [
  { id: 'portfolio', label: 'Portefølje' },
  { id: 'nordoy', label: 'Nordøy' },
  { id: 'hysvaer', label: 'Hysvær' },
  { id: 'ink', label: 'Ink' },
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
      <div className="diagram-bottom"><span>PRIMITIVE</span><span>COMPOSITION</span></div>
    </div>
  )
}

export function App() {
  const [theme, setTheme] = useState<Theme>('portfolio')
  const [section, setSection] = useState(() => window.location.hash.slice(1) || 'list-controls')
  const headerRef = useRef<HTMLElement>(null)
  const themeFrame = useRef(0)

  function chooseTheme(next: Theme) {
    const root = document.documentElement
    if (root.dataset.theme === next) return
    cancelAnimationFrame(themeFrame.current)
    root.dataset.themeChanging = ''
    root.dataset.theme = next
    setTheme(next)
    themeFrame.current = requestAnimationFrame(() => {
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
    const onHashChange = () => setSection(window.location.hash.slice(1) || 'list-controls')
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <>
      <a className="skip-link" href="#catalog">Skip to catalog</a>
      <header className="site-header" ref={headerRef}>
        <div className="page-axis site-header-inner">
          <a className="wordmark" href="/" aria-label="Assembly UI home">
            <svg className="wordmark-icon" viewBox="0 0 30 30" width="30" height="30" fill="none" aria-hidden="true">
              <path d="m7 12 8-4 8 4-8 4-8-4Zm0 4 8 4 8-4m-16 4 8 4 8-4" stroke="var(--primary-foreground)" strokeWidth="1.3" strokeLinejoin="round" />
            </svg>
            <span>Assembly<span className="wordmark-ui"> / UI</span></span>
          </a>
          <div className="theme-choices" role="group" aria-label="Catalog theme">
            {themes.map(({ id, label }) => (
              <Button key={id} variant={theme === id ? 'default' : 'ghost'} aria-pressed={theme === id} onClick={() => chooseTheme(id)}>
                {label}
              </Button>
            ))}
          </div>
          <div className="header-actions">
            <span className="release-tag">v{registry.version}</span>
            <a className="repo-link" href="https://github.com/johan-eilertsen/ui" aria-label="Assembly UI on GitHub">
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
              <h1 id="workshop-title">The component <em>workshop.</em></h1>
              <p className="hero-description">I use these React components in my own projects. Switch themes to see how the same button looks in Nordøy and Hysvær.</p>
              <a className="hero-link" href="#catalog">Browse components <IconArrowDown size={16} stroke={1.8} aria-hidden="true" /></a>
            </div>
            <Diagram />
          </section>
          <div id="catalog" tabIndex={-1} className="catalog-layout">
            <aside className="catalog-index">
              <nav aria-labelledby="catalog-index-title">
                <h2 id="catalog-index-title" className="eyebrow">CATALOG INDEX</h2>
                <ul>
                  {links.map(({ id, name, number }) => (
                    <li key={id}>
                      <a href={`#${id}`} aria-current={section === id ? 'location' : undefined}>
                        <span className="index-number" aria-hidden="true">{number}</span>{name}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="external-index">
                <a className="text-link" href="https://ui.shadcn.com/docs/components">shadcn/ui components <IconArrowUpRight size={14} stroke={1.7} aria-hidden="true" /></a>
              </div>
            </aside>
            <div className="catalog-items">
              <Specimen index="01" item="list-controls" title="List controls" summary="Choose Print, then sort the results by name." usage={`<ListControls
  filter={{ label: 'Format', options: formats, value: format,
            onValueChange: setFormat }}
  sort={{ label: 'Sort by', options: orders, value: order,
          onValueChange: setOrder }}
/>`}>
                <Library />
              </Specimen>
              <Specimen index="02" item="select" title="Select" summary="Choose a paper finish. The sheet size is fixed." usage={`<Select items={finishes} value={finish} onValueChange={setFinish}>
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
              <Specimen index="03" item="table-controls" title="Table controls" summary="Sort by sheet count to see which material is running low." usage={`<SearchFilter items={materials} value={material}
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
              <Specimen index="04" item="note-review" installItems={noteItems} title="Note review" summary="Choose a text file to see its name and size next to the note. The file stays on your device." usage={`<CSPProvider>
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
              <Specimen index="05" item="combobox" title="Combobox" summary="Search for BP and select Birch plywood to see how many sheets are left." usage={`<Combobox items={materials} value={material} onValueChange={setMaterial}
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
              <Specimen index="06" item="alert" title="Alert" summary="Check the stock or retry a failed print job." usage={`<Alert role="status" size="compact">
  <AlertDescription>{stockMessage}</AlertDescription>
</Alert>
<Alert variant="destructive">
  <AlertDescription role="alert">{errorMessage}</AlertDescription>
  <Button onClick={retry}>Retry</Button>
</Alert>`}>
                <AlertSample />
              </Specimen>
              <Specimen index="07" item="material-card" title="Card, Badge & Skeleton" summary="Turn on the loading state to see which details stay visible." installItems={[{ item: 'card', label: 'Card' }, { item: 'badge', label: 'Badge' }, { item: 'skeleton', label: 'Skeleton' }]} usage={`<Card aria-busy={loading}>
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
              <Specimen index="08" item="writing-fields" title="Label & Textarea" summary="Save a note to see it below the field." installItems={[{ item: 'label', label: 'Label' }, { item: 'textarea', label: 'Textarea' }]} usage={`<Label htmlFor="proof-note">Proofing note</Label>
<Textarea id="proof-note" name="note" rows={3} required />`}>
                <WritingSample />
              </Specimen>
              <Specimen index="09" item="proof-actions" title="Menu & Alert dialog" summary="Group links and actions in a menu. Ask for confirmation before discarding work." installItems={[{ item: 'menu', label: 'Menu' }, { item: 'alert-dialog', label: 'Alert dialog' }]} usage={`<Menu>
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
              <Specimen index="10" item="sheet" title="Sheet" summary="Open the checklist and scroll to the last step." usage={`<Sheet open={open} onOpenChange={setOpen}>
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
              <Specimen index="11" item="popover" title="Popover" summary="Open Paper details, then press Escape to return to the button." usage={`<Popover open={open} onOpenChange={setOpen}>
  <PopoverTrigger render={<Button />}>Paper details</PopoverTrigger>
  <PopoverContent aria-label="Cotton proof stock"
    positionerProps={{ side: 'bottom', align: 'start' }}>
    A warm white sheet for checking ink density.
  </PopoverContent>
</Popover>`}>
                <PopoverSample />
              </Specimen>
              <Specimen index="12" item="slider" title="Slider" summary="Change the proof scale in steps of 0.25×." usage={`<span id="proof-scale">Proof scale</span>
<Slider min={1} max={3} step={0.25}
  value={scale} onValueChange={setScale}
  aria-labelledby="proof-scale" getAriaLabel={() => 'Proof scale'} />`}>
                <SliderSample />
              </Specimen>
              <Specimen index="13" item="tabs" title="Tabs" summary="Arrow keys move focus; Enter or Space selects a panel." usage={`<Tabs defaultValue="matte">
  <TabsList variant="line" aria-label="Proof finish">
    <TabsTrigger value="matte">Matte finish</TabsTrigger>
    <TabsTrigger value="satin">Satin finish</TabsTrigger>
  </TabsList>
  <TabsContent value="matte">Less reflection.</TabsContent>
  <TabsContent value="satin">A slight sheen.</TabsContent>
</Tabs>`}>
                <TabsSample />
              </Specimen>
              <Specimen index="14" item="filter-combobox" title="Filter combobox" summary="Choose a material, then select its name to change it or × to remove it." usage={`<FilterCombobox
  items={matchingChoices} value={filters} inputValue={query}
  open={open} editingId={editingId}
  onValueChange={setFilters} onInputValueChange={setQuery}
  onOpenChange={setOpen} onEditingIdChange={setEditingId}
  texts={{
    label: 'Workshop filters', placeholder: 'Search',
    triggerLabel: 'Show workshop choices', emptyText: 'No matching choices.',
    editLabel: (item) => \`Edit \${item.category}: \${item.label}\`,
    removeLabel: (item) => \`Remove \${item.category}: \${item.label}\`,
  }}
/>`}>
                <FilterComboboxSample />
              </Specimen>
              <Specimen index="15" item="selection" title="Selection" summary="Sort by Printed to find the earliest run, then show the remaining proofs." usage={`<Selection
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
              <Specimen index="16" item="selection-filters" title="Selection filters" summary="Find paper by name, add or remove a finish, or start the search again." usage={`<SelectionFilters
  query={query} onQueryChange={setQuery}
  items={finishes} value={filters} onValueChange={setFilters}
  onReset={() => { setQuery(''); setFilters([]) }}
  texts={filterTexts}
/>`}>
                <SelectionFiltersSample />
              </Specimen>
              <Specimen index="17" item="selection-comparison" title="Selection comparison" summary="Choose which proofs to compare. Each selected proof gets its own column." usage={`<SelectionComparison
  rows={selectedProofs} rowKey={(proof) => proof.id} rowLabel={(proof) => proof.name}
  properties={[
    { key: 'stock', label: 'Paper stock', cell: (proof) => proof.stock },
    { key: 'defects', label: 'Print defects', cell: (proof) => proof.defects },
  ]}
  caption="Selected proofs" empty="Choose at least one proof to compare." unknown="Unknown"
/>`}>
                <SelectionComparisonSample />
              </Specimen>
              <Specimen index="18" item="interface-standard" title="Foundations" summary="Preview the navigation at a fixed width. Return to the workshop inside the preview." installItems={[{ item: 'interface-standard', label: 'Theme and navigation' }, { item: 'data-table', label: 'Data table' }, { item: 'choice-fields', label: 'Choice controls' }]} usage={`navbar({ page, mark, name, role, label, lang, home })`}>
                <TryExample name="foundations"><NavigationDemo /></TryExample>
              </Specimen>
              <Specimen index="19" item="fields" title="Form template" summary="Choose a print run, set its options and check a date range." installItems={[{ item: 'fields', label: 'Form fields' }, { item: 'choice-fields', label: 'Choice controls' }, { item: 'page-states', label: 'States' }]} usage={`<DateRangePicker label="Schedule" start={from} end={to} orderError="Check dates" />`}>
                <TryExample name="form template"><FormDemo /></TryExample>
              </Specimen>
              <Specimen index="20" item="page-states" title="Page states" summary="Keep a place for the next response. Try the error and retry." usage={`<ErrorState message="Offline." retryLabel="Retry" retry={refresh} />`}>
                <TryExample name="page states"><StateDemo /></TryExample>
              </Specimen>
              <Specimen index="21" item="explorer" title="Map and gallery" summary="Choose a studio on the floor plan, in the list or by turning the page." usage={`<MapList {...places} map={renderMap} details={renderStudio} />`}>
                <TryExample name="map and gallery"><ExplorerDemo /></TryExample>
              </Specimen>
              <Specimen index="22" item="data-table" title="Collection template" summary="Search 200 proofs, change the columns, open a detail or compare three papers." installItems={[{ item: 'data-table', label: 'Data table' }, { item: 'selection-comparison', label: 'Comparison' }, { item: 'choice-fields', label: 'Choice controls' }, { item: 'page-states', label: 'States' }, { item: 'interface-standard', label: 'Theme and navigation' }]} usage={`<DataTable {...table} filter={filters} matches={matches} resultLabel={count} />`}>
                <TryExample name="collection template"><CollectionDemo /></TryExample>
              </Specimen>
            </div>
          </div>
        </div>
      </main>
      <footer className="site-footer">
        <div className="page-axis site-footer-inner">
          <span>Assembly / UI</span>
          <p>Built with <a href="https://ui.shadcn.com/">shadcn/ui</a> and <a href="https://base-ui.com/">Base UI</a>. <a href="/LICENSE.txt">MIT license</a> · <a href="/FONT-LICENSES.txt">Font licenses</a></p>
        </div>
      </footer>
    </>
  )
}
