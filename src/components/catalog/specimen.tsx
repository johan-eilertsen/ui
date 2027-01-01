import { useState, type ReactNode } from 'react'
import { IconArrowUpRight, IconCheck, IconChevronDown, IconCode, IconCopy } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { registry } from '@/lib/registry'

type InstallItem = 'interface-standard' | 'explorer' | 'page-states' | 'data-table' | 'choice-fields' | 'fields' | 'list-controls' | 'select' | 'combobox' | 'filter-combobox' | 'table-controls' | 'selection' | 'selection-filters' | 'selection-comparison' | 'button' | 'input' | 'dialog' | 'csp-provider' | 'alert' | 'card' | 'badge' | 'skeleton' | 'label' | 'textarea' | 'menu' | 'alert-dialog' | 'sheet' | 'popover' | 'slider' | 'tabs'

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
        <Button variant="outline" size="icon" aria-label={`Copy ${label} install command`} onClick={copy}>
          {copyStatus === 'copied' ? <IconCheck data-icon="inline-start" /> : <IconCopy data-icon="inline-start" />}
        </Button>
      </div>
      <p className={copyStatus === 'idle' ? 'sr-only' : 'copy-status'} role="status">
        {copyStatus === 'copied' ? 'Command copied.' : copyStatus === 'failed' ? 'Copy unavailable. You can select the command above.' : ''}
      </p>
      {grouped && <SourceLink item={item} label={label} />}
    </div>
  )
}

function SourceLink({ item, label }: { item: InstallItem; label?: string }) {
  return (
    <a className="text-link justify-self-start" href={`/r/v${registry.version}/${item}.json`}>
      {label ? `View ${label} registry source` : 'View registry source'} <IconArrowUpRight size={14} stroke={1.7} aria-hidden="true" />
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
    <section id={item} className="specimen" aria-labelledby={`${item}-title`}>
      <header className="specimen-title">
        <span className="specimen-index" aria-hidden="true">{number} /</span>
        <div>
          <div className="eyebrow">{rules[item][0]}</div>
          <h2 id={`${item}-title`}>{title}</h2>
          <p>{summary}</p>
        </div>
      </header>
      <div className="specimen-frame">
        <div className="specimen-bar"><span className="live-dot" aria-hidden="true" /> Live preview</div>
        {children}
        <details className="specimen-source">
          <summary>
            <IconCode size={17} stroke={1.6} aria-hidden="true" />
            Install &amp; code
            <IconChevronDown className="summary-chevron" size={15} stroke={1.6} aria-hidden="true" />
          </summary>
          <div className="source-content">
            <p>Assembly {registry.version} · Base UI and Tailwind 4</p>
            <Guidance item={item} />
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
  'list-controls': ['Molecule', 'Choose one category and a sort order in a small list.', 'Use the complete filter for a searchable table.', 'Tab between controls and change sort without losing the category.'],
  select: ['Primitive', 'Choose one option from a short fixed list.', 'Use a combobox when typing helps.', 'Move with arrows, commit with Enter and skip disabled choices.'],
  'table-controls': ['Primitive', 'Sort columns or pick one option in an existing view.', 'Do not assemble a second filter dialog.', 'Activate a column twice and verify the order and sort announcement.'],
  'note-review': ['Pattern', 'Inspect a note in place.', 'Keep persistent edits separate from a preview.', 'Escape restores trigger focus. Check the empty and pinned states.'],
  combobox: ['Primitive', 'Search a single set of choices by name or code.', 'Use TableFilter for several criteria.', 'Type a code, clear it and check unavailable options and no matches.'],
  alert: ['Primitive', 'Explain a result beside its cause.', 'Avoid an interrupting dialog for a routine update.', 'Read the message without relying on its color.'],
  'material-card': ['Molecule', 'Reserve a stable space for each pending value.', 'Do not replace confirmed data on refresh.', 'Check late data, missing values and reduced motion.'],
  'writing-fields': ['Molecule', 'Connect a visible label and hint to an editable field.', 'Do not rely on placeholders for labels.', 'Activate the label and submit an empty required value.'],
  'proof-actions': ['Pattern', 'Group related commands and confirm a destructive action.', 'Keep frequent actions visible.', 'Try arrows, cancellation and focus return.'],
  sheet: ['Primitive', 'Show a temporary checklist.', 'Use a page for independent navigation.', 'Tab through the last option, then close with Escape.'],
  popover: ['Primitive', 'Show context next to its source.', 'Avoid hiding essential information behind hover.', 'Click outside and check anchor and focus recovery.'],
  slider: ['Primitive', 'Adjust a numeric value within bounds.', 'Use a field for a precise unbounded value.', 'Test both limits, step size and the disabled state.'],
  tabs: ['Primitive', 'Switch related panels in place.', 'Use links for separate destinations.', 'Arrow keys move focus. Enter opens a panel.'],
  'filter-combobox': ['Molecule', 'Search and edit several chips in one field.', 'Optional tabs narrow the choices. Only selecting an option adds a filter.', 'Backspace marks, then removes. Escape cancels editing.'],
  selection: ['Molecule', 'Sort or reveal an existing list of rows.', 'Keep business rules outside the table.', 'Try an empty list, then reveal more rows and check focus.'],
  'selection-filters': ['Molecule', 'Combine text and editable choices.', 'Keep view actions separate from criteria.', 'Edit a chip, cancel and check that text and count survive.'],
  'selection-comparison': ['Pattern', 'Compare selected rows side by side.', 'Do not discard choices hidden by a search.', 'Remove a column and keep the order of remaining choices.'],
  'interface-standard': ['Foundation', 'Start with the distributed theme and navigation.', 'Override roles only for an explicit theme.', 'At narrow widths the role disappears before the name. Keep the return link visible.'],
  fields: ['Template', 'Compose independent choices, exclusive options and local dates.', 'Use radios for mutually exclusive choices.', 'Check date order, keyboard toggles and associated error text.'],
  'page-states': ['Pattern', 'Show a local status, recovery or a transient result.', 'Do not hide a critical error in a toast.', 'Check pending, empty, failure, retry and confirmed data.'],
  explorer: ['Pattern', 'Share a stable ID between several views.', 'Do not use the map as the only way to select.', 'Navigate in both directions and verify the same selected place.'],
  'data-table': ['Template', 'Filter, sort and compare a collection.', 'Avoid additional filter controls beside the search.', 'Try a long label, an empty result and a hidden selection.'],
  'print-order': ['Page', 'Give a print job its own format, quantity and review step.', 'Keep job data in the page.', 'Change a choice, review the ticket and return to the same values.'],
} as const

const levels = [
  { kind: 'Foundation', label: 'Foundations', description: 'A theme assigns values to shared roles such as text, surface and focus. Switch themes to see the same controls in different type and color.', example: 'interface-standard' },
  { kind: 'Primitive', label: 'Components', description: 'A primitive handles one interaction. Select lets you pick a paper finish from a short list.', example: 'select' },
  { kind: 'Molecule', label: 'Molecules', description: 'A molecule combines components into one control. A table filter pairs a search field with view actions, a count and a reset.', example: 'selection-filters' },
  { kind: 'Pattern', label: 'Patterns', description: 'A pattern describes a sequence. In note review, open a note, read it and return to the search results without losing your place.', example: 'note-review' },
  { kind: 'Template', label: 'Templates', description: 'A template arranges controls and patterns for a recurring task. A form can collect print options and check a date range for any job.', example: 'fields' },
  { kind: 'Page', label: 'Pages', description: 'A page fills a template with a specific task and data. Set up a poster run and review the resulting job ticket.', example: 'print-order' },
] as const

const names = {
  'interface-standard': 'Theme & navigation',
  'select': 'Select',
  'table-controls': 'Table controls',
  'combobox': 'Combobox',
  'alert': 'Alert',
  'sheet': 'Sheet',
  'popover': 'Popover',
  'slider': 'Slider',
  'tabs': 'Tabs',
  'list-controls': 'List controls',
  'material-card': 'Card, Badge & Skeleton',
  'writing-fields': 'Label & Textarea',
  'filter-combobox': 'Filter combobox',
  'selection': 'Selection',
  'selection-filters': 'Selection filters',
  'note-review': 'Note review',
  'proof-actions': 'Menu & Alert dialog',
  'selection-comparison': 'Selection comparison',
  'page-states': 'Page states',
  'explorer': 'Map and gallery',
  'fields': 'Form template',
  'data-table': 'Collection template',
  'print-order': 'Print order',
} satisfies Record<keyof typeof rules, string>

const entries = (Object.keys(names) as (keyof typeof names)[]).map((id, index) => ({
  id, name: names[id], number: String(index + 1).padStart(2, '0'),
}))

export const groups = levels.map(level => ({
  ...level, items: entries.filter(({ id }) => rules[id][0] === level.kind),
}))

function Guidance({ item }: { item: keyof typeof rules }) {
  const [kind, use, avoid, test] = rules[item]
  return (
    <div className="grid gap-2 text-sm">
      <p><strong>{kind}</strong> · {use} {avoid}</p>
      <p><strong>Check</strong> · {test}</p>
      <p>Try 320 and 390 px, keyboard focus, touch, enlarged text and a second theme.
        Inspect <code>--foreground</code>, <code>--background</code> and <code>--ring</code> before changing a local style.</p>
    </div>
  )
}
