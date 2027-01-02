import { useId, useState } from 'react'
import { IconTexture } from '@tabler/icons-react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const finishes = [
  { value: 0, label: 'Ubestrøket', note: 'Matt, naturlig overflate med litt struktur.' },
  { value: 1, label: 'Silkematt', note: 'Glatt overflate med svak glans.' },
  { value: 2, label: 'Blankt', note: 'Blank overflate med klare, mettede farger.' },
  { value: 3, label: 'Folie (utilgjengelig)', note: '', disabled: true },
] as const

export function SelectSample() {
  const id = useId()
  const [finish, setFinish] = useState<(typeof finishes)[number]['value']>(0)
  const selected = finishes.find((item) => item.value === finish)

  return (
    <div className="specimen-body finish-sample">
      <div className="finish-field">
        <label htmlFor={`${id}-finish`}>Papirfinish</label>
        <Select items={finishes} value={finish} onValueChange={(next) => { if (next !== null) setFinish(next) }}>
          <SelectTrigger id={`${id}-finish`} className="w-full" icon={<IconTexture />}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} positionerProps={{ collisionPadding: 8 }} listProps={{ id: `${id}-finishes` }}>
            <SelectGroup>
              {finishes.map((item) => (
                <SelectItem key={item.value} value={item.value} disabled={'disabled' in item}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <p role="status">{selected?.note}</p>
      </div>
      <div className="finish-field">
        <label htmlFor={`${id}-availability`}>Arkstørrelse</label>
        <Select items={[{ label: 'A3', value: 'a3' }]} defaultValue="a3" disabled>
          <SelectTrigger id={`${id}-availability`} className="w-full">
            <SelectValue />
          </SelectTrigger>
        </Select>
        <p>Fast i dette eksemplet.</p>
      </div>
    </div>
  )
}
