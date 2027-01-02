import { useId, useRef, useState } from 'react'
import {
  Combobox, ComboboxClear, ComboboxContent, ComboboxEmpty, ComboboxInput,
  ComboboxInputGroup, ComboboxItem, ComboboxItemIndicator, ComboboxList, ComboboxTrigger,
} from '@/components/ui/combobox'

const materials = [
  { code: 'BP', name: 'Bjørkefiner', stock: '12 plater', unavailable: false },
  { code: 'CL', name: 'Bomullslerret', stock: '8 ruller', unavailable: false },
  { code: 'RP', name: 'Resirkulert papir', stock: '24 pakker', unavailable: false },
  { code: 'WB', name: 'Valnøttplate', stock: 'Utsolgt', unavailable: true },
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
        <label htmlFor={id}>Lagervare</label>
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
            <ComboboxInput id={id} placeholder="Søk på navn eller kode" />
            <ComboboxClear aria-label="Fjern materiale" />
            <ComboboxTrigger aria-label="Vis materialer" />
          </ComboboxInputGroup>
          <ComboboxContent container={container} positionerProps={{ anchor }}>
            <ComboboxEmpty>Ingen materialer funnet.</ComboboxEmpty>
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
        <p role="status">{material ? `${material.code} · ${material.stock}` : 'Velg et materiale for å se lagerbeholdningen.'}</p>
      </div>
    </div>
  )
}
