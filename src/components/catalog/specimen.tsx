import { useState, type ReactNode } from 'react'
import { IconArrowUpRight, IconCheck, IconChevronDown, IconCode, IconCopy } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { registry } from '@/lib/registry'

type SpecimenProps = {
  index: string
  item: 'list-controls' | 'select' | 'table-controls'
  title: string
  summary: string
  usage: string
  children: ReactNode
}

export function Specimen({ index, item, title, summary, usage, children }: SpecimenProps) {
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
            <div className="command">
              <code>{command}</code>
              <Button variant="outline" size="icon" aria-label={`Copy ${title} install command`} onClick={copy}>
                {copyStatus === 'copied' ? <IconCheck data-icon="inline-start" /> : <IconCopy data-icon="inline-start" />}
              </Button>
            </div>
            <p className={copyStatus === 'idle' ? 'sr-only' : 'copy-status'} role="status">
              {copyStatus === 'copied' ? 'Command copied.' : copyStatus === 'failed' ? 'Copy unavailable. You can select the command above.' : ''}
            </p>
            <pre><code>{usage}</code></pre>
            <a className="text-link" href={`/r/v${registry.version}/${item}.json`}>
              View registry source <IconArrowUpRight size={14} stroke={1.7} aria-hidden="true" />
            </a>
          </div>
        </details>
      </div>
    </section>
  )
}
