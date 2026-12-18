import { useId, useState } from 'react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const finishes = [
  { value: 'uncoated', label: 'Uncoated', note: 'A matte, natural surface with a soft tooth.' },
  { value: 'satin', label: 'Satin', note: 'A smooth surface with a low sheen.' },
  { value: 'gloss', label: 'Gloss', note: 'A reflective finish with crisp, saturated color.' },
  { value: 'foil', label: 'Foil (unavailable)', note: '', disabled: true },
] as const

export function SelectSample() {
  const id = useId()
  const [finish, setFinish] = useState<(typeof finishes)[number]['value']>('uncoated')
  const selected = finishes.find((item) => item.value === finish)

  return (
    <div className="specimen-body finish-sample">
      <div className="finish-field">
        <label htmlFor={`${id}-finish`}>Paper finish</label>
        <Select items={finishes} value={finish} onValueChange={(next) => next && setFinish(next)}>
          <SelectTrigger id={`${id}-finish`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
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
        <label htmlFor={`${id}-availability`}>Stock size</label>
        <Select items={[{ label: 'A3', value: 'a3' }]} defaultValue="a3" disabled>
          <SelectTrigger id={`${id}-availability`} className="w-full">
            <SelectValue />
          </SelectTrigger>
        </Select>
        <p>Fixed for this sample.</p>
      </div>
    </div>
  )
}
