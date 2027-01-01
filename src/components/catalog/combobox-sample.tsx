import { useId, useRef, useState } from 'react'
import {
  Combobox, ComboboxClear, ComboboxContent, ComboboxEmpty, ComboboxInput,
  ComboboxInputGroup, ComboboxItem, ComboboxItemIndicator, ComboboxList, ComboboxTrigger,
} from '@/components/ui/combobox'

const materials = [
  { code: 'BP', name: 'Birch plywood', stock: '12 sheets', unavailable: false },
  { code: 'CL', name: 'Cotton linen', stock: '8 rolls', unavailable: false },
  { code: 'RP', name: 'Recycled paper', stock: '24 packs', unavailable: false },
  { code: 'WB', name: 'Walnut board', stock: 'Out of stock', unavailable: true },
]

type Material = (typeof materials)[number]

export function ComboboxSample() {
  const id = useId()
  const container = useRef<HTMLDivElement>(null)
  const anchor = useRef<HTMLDivElement>(null)
  const [material, setMaterial] = useState<Material | null>(null)
  const [query, setQuery] = useState('')

  return (
    <div ref={container} className="specimen-body finish-sample">
      <div className="finish-field">
        <label htmlFor={id}>Stock material</label>
        <Combobox
          items={materials}
          value={material}
          onValueChange={setMaterial}
          inputValue={query}
          onInputValueChange={setQuery}
          itemToStringLabel={(item) => item.name}
          itemToStringValue={(item) => item.code}
          filter={(item, text) => `${item.name} ${item.code}`.toLowerCase().includes(text.trim().toLowerCase())}
          autoHighlight
        >
          <ComboboxInputGroup ref={anchor}>
            <ComboboxInput id={id} placeholder="Search by name or code" />
            <ComboboxClear aria-label="Clear material" />
            <ComboboxTrigger aria-label="Show materials" />
          </ComboboxInputGroup>
          <ComboboxContent container={container} positionerProps={{ anchor }}>
            <ComboboxEmpty>No matching materials.</ComboboxEmpty>
            <ComboboxList<Material>>
              {(item) => (
                <ComboboxItem className="flex-wrap" key={item.code} value={item} disabled={item.unavailable}>
                  <span className="min-w-0 flex-auto wrap-anywhere">{item.name}</span>
                  <span className="font-mono text-xs">{item.code}</span>
                  <ComboboxItemIndicator />
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <p role="status">{material ? `${material.code} · ${material.stock}` : 'Choose a material to see what is in stock.'}</p>
      </div>
    </div>
  )
}
