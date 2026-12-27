import { useState, type ReactNode } from 'react'
import { IconArrowUpRight, IconCheck, IconChevronDown, IconCode, IconCopy } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { registry } from '@/lib/registry'

type InstallItem = 'list-controls' | 'select' | 'combobox' | 'filter-combobox' | 'table-controls' | 'selection' | 'selection-filters' | 'selection-comparison' | 'button' | 'input' | 'dialog' | 'csp-provider' | 'alert' | 'card' | 'badge' | 'skeleton' | 'label' | 'textarea' | 'menu' | 'alert-dialog' | 'sheet' | 'popover' | 'slider' | 'tabs'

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
  index: string
  title: string
  summary: string
  usage: string
  children: ReactNode
} & ({ item: InstallItem; installItems?: never } | {
  item: 'note-review' | 'material-card' | 'writing-fields' | 'proof-actions'
  installItems: readonly { item: InstallItem; label: string }[]
})

export function Specimen({ index, item, installItems, title, summary, usage, children }: SpecimenProps) {
  return (
    <section id={item} className="specimen" aria-labelledby={`${item}-title`}>
      <header className="specimen-title">
        <span className="specimen-index" aria-hidden="true">{index} /</span>
        <div>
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
            <p>Run in a shadcn project configured for Base UI and Tailwind 4.</p>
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
