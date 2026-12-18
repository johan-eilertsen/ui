import { useState } from 'react'
import { IconBox, IconFileText, IconLetterT, IconLayersIntersect, IconSquareDashed } from '@tabler/icons-react'
import { ListControls } from '@/components/assembly/list-controls'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const filters = [
  { value: 'all', label: 'All formats' },
  { value: 'print', label: 'Print' },
  { value: 'digital', label: 'Digital' },
  { value: 'object', label: 'Object' },
  { value: 'textile', label: 'Textile' },
] as const

const sorts = [
  { value: 'recent', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Name A–Z' },
] as const

type Filter = (typeof filters)[number]['value']
type Sort = (typeof sorts)[number]['value']

const samples = [
  { id: '05', name: 'Index Cards', detail: 'A set of reference cards', format: 'print', icon: IconLayersIntersect, tone: 'clay' },
  { id: '04', name: 'Kinetic Type', detail: 'A study in letter motion', format: 'digital', icon: IconLetterT, tone: 'sky' },
  { id: '03', name: 'Studio Tray', detail: 'Stackable desk storage', format: 'object', icon: IconBox, tone: 'moss' },
  { id: '02', name: 'Atelier Journal', detail: 'An A5 field notebook', format: 'print', icon: IconFileText, tone: 'clay' },
  { id: '01', name: 'Grid Studies', detail: 'A modular grid collection', format: 'digital', icon: IconSquareDashed, tone: 'sky' },
] as const

const formatLabels = { print: 'Print', digital: 'Digital', object: 'Object' } as const
const byName = new Intl.Collator('en')

export function Library() {
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('recent')
  const visible = samples.filter((sample) => filter === 'all' || sample.format === filter)
  if (sort === 'oldest') visible.reverse()
  if (sort === 'name') visible.sort((a, b) => byName.compare(a.name, b.name))

  return (
    <div className="specimen-body">
      <ListControls
        filter={{ label: 'Format', options: filters, value: filter, onValueChange: setFilter }}
        sort={{ label: 'Sort by', options: sorts, value: sort, onValueChange: setSort }}
      />
      <div className="library">
        <div className="library-head">
          <span>STUDIO LIBRARY</span>
          <span role="status">{visible.length} of {samples.length} items</span>
        </div>
        {visible.length > 0 ? (
          <ul aria-label="Studio library" className="library-list">
            {visible.map(({ id, name, detail, format, icon: Icon, tone }) => (
              <li className="library-row" key={id}>
                <span className="sample-icon" data-tone={tone} aria-hidden="true"><Icon size={20} stroke={1.5} /></span>
                <span className="sample-name"><strong>{name}</strong><span>{detail}</span></span>
                <Badge variant="outline">{formatLabels[format]}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <p>No items in this format.</p>
            <Button variant="outline" onClick={() => setFilter('all')}>Clear filter</Button>
          </div>
        )}
      </div>
    </div>
  )
}
