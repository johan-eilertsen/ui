import { useState } from 'react'
import { IconBox, IconFileText, IconLetterT, IconLayersIntersect, IconSquareDashed } from '@tabler/icons-react'
import { ListControls } from '@/components/assembly/list-controls'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const filters = [
  { value: 'all', label: 'Alle formater' },
  { value: 'print', label: 'Trykk' },
  { value: 'digital', label: 'Digitalt' },
  { value: 'object', label: 'Gjenstand' },
  { value: 'textile', label: 'Tekstil' },
] as const

const sorts = [
  { value: 'recent', label: 'Nyeste først' },
  { value: 'oldest', label: 'Eldste først' },
  { value: 'name', label: 'Navn A–Å' },
] as const

type Filter = (typeof filters)[number]['value']
type Sort = (typeof sorts)[number]['value']

const samples = [
  { id: '05', name: 'Kartotekkort', detail: 'Linjerte kort, 3 × 5 tommer', format: 'print', icon: IconLayersIntersect, tone: 'clay' },
  { id: '04', name: 'Levende skrift', detail: 'Animerte bokstaver', format: 'digital', icon: IconLetterT, tone: 'sky' },
  { id: '03', name: 'Skrivebordsbrett', detail: 'Brett som kan stables', format: 'object', icon: IconBox, tone: 'moss' },
  { id: '02', name: 'Atelierbok', detail: 'En notatbok i A5', format: 'print', icon: IconFileText, tone: 'clay' },
  { id: '01', name: 'Rutenett', detail: 'Fire oppsett for A4-ark', format: 'digital', icon: IconSquareDashed, tone: 'sky' },
] as const

const formatLabels = { print: 'Trykk', digital: 'Digitalt', object: 'Gjenstand' } as const
const byName = new Intl.Collator('nb')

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
        sort={{ label: 'Sorter etter', options: sorts, value: sort, onValueChange: setSort }}
      />
      <div className="library">
        <div className="library-head">
          <span>VERKSTEDARKIV</span>
          <span role="status">{visible.length} av {samples.length} treff</span>
        </div>
        {visible.length > 0 ? (
          <ul aria-label="Verkstedarkiv" className="library-list">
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
            <p>Ingen treff i dette formatet.</p>
            <Button variant="outline" onClick={() => setFilter('all')}>Nullstill filter</Button>
          </div>
        )}
      </div>
    </div>
  )
}
