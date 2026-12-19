import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Combobox, ComboboxClear, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxInputGroup,
  ComboboxItem, ComboboxItemIndicator, ComboboxList, ComboboxTrigger,
} from '@/components/ui/combobox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ListControls } from '@/components/assembly/list-controls'

const parts = [{ id: 'B2', name: 'Bracket' }, { id: 'W4', name: 'Washer' }]
const finishes = ['matte', 'satin', 'gloss'] as const
const batches = [{ value: 0, label: 'First batch' }, { value: 2, label: 'Second batch' }]
const choice = { options: [{ value: 'a', label: 'A' }], value: 'a', onValueChange: () => {} }

type Part = (typeof parts)[number]
type Finish = (typeof finishes)[number]

export function TypedChoicesFixture() {
  const panel = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [part, setPart] = useState<Part | null>(null)
  const [query, setQuery] = useState('')
  const [reason, setReason] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [finish, setFinish] = useState<Finish | null>(null)
  const [finishQuery, setFinishQuery] = useState('')
  const [batch, setBatch] = useState<number | null>(0)
  const visible = finishes.filter((value) => value.startsWith(finishQuery.toLowerCase()))

  return (
    <div ref={panel} className="grid gap-3 bg-background p-3">
      <Button onClick={() => { void panel.current?.requestFullscreen() }}>Full screen</Button>
      <Button onClick={() => field.current?.focus()}>Focus part</Button>
      <form onSubmit={(event) => {
        event.preventDefault()
        setSubmitted(String(new FormData(event.currentTarget).get('part') ?? ''))
      }}>
        <Combobox<Part> name="part" items={parts} value={part} onValueChange={setPart} autoHighlight
          inputValue={query} onInputValueChange={(value, details) => { setQuery(value); setReason(details.reason) }}
          itemToStringLabel={(value) => value.name} itemToStringValue={(value) => value.id}
          filter={(value, text) => value.id.toLowerCase().startsWith(text.toLowerCase())}>
          <ComboboxInputGroup>
            <ComboboxInput ref={field} aria-label="Part" />
            <ComboboxClear aria-label="Clear part" />
            <ComboboxTrigger aria-label="Show parts" />
          </ComboboxInputGroup>
          <ComboboxContent container={panel} positionerProps={{ align: 'start', collisionPadding: 8 }}>
            <ComboboxEmpty>No parts found.</ComboboxEmpty>
            <ComboboxList<Part>>{(item) => (
              <ComboboxItem key={item.id} value={item}>{item.name}<ComboboxItemIndicator /></ComboboxItem>
            )}</ComboboxList>
          </ComboboxContent>
        </Combobox>
        <Button type="submit">Save part</Button>
      </form>
      <output aria-label="Part value">{part?.id ?? 'None'}</output>
      <output aria-label="Text event">{reason}</output>
      <output aria-label="Submitted value">{submitted}</output>
      <Combobox<Finish> items={visible} value={finish} onValueChange={setFinish} filter={null}
        inputValue={finishQuery} onInputValueChange={setFinishQuery}>
        <ComboboxInputGroup>
          <ComboboxInput aria-label="Lacquer" />
          <ComboboxTrigger aria-label="Show lacquer options" />
        </ComboboxInputGroup>
        <ComboboxContent>
          <ComboboxEmpty>No lacquer found.</ComboboxEmpty>
          <ComboboxList>{visible.map((item) => (
            <ComboboxItem key={item} value={item} disabled={item === 'gloss'}>{item}</ComboboxItem>
          ))}</ComboboxList>
        </ComboboxContent>
      </Combobox>
      <output aria-label="Lacquer value">{finish ?? 'None'}</output>
      <Select<number> items={batches} value={batch} onValueChange={setBatch}>
        <SelectTrigger aria-label="Batch" icon={<span>§</span>}><SelectValue /></SelectTrigger>
        <SelectContent alignItemWithTrigger={false} positionerProps={{ side: 'top', collisionAvoidance: { side: 'none' } }}
          listProps={{ id: 'batch-options', className: 'px-1' }}>
          {batches.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
        </SelectContent>
      </Select>
      <output aria-label="Batch value">{typeof batch}: {batch}</output>
      <Select defaultValue="default">
        <SelectTrigger aria-label="Default batch"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="default">Default</SelectItem></SelectContent>
      </Select>
      <ListControls filter={{ ...choice, label: 'Group' }} sort={{ ...choice, label: 'Order' }} />
    </div>
  )
}
