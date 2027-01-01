import { Selection, type SelectionColumn } from '@/components/assembly/selection'

type Proof = { id: string; name: string; printed: number | null; copies: number | null }

const proofs: readonly Proof[] = [
  { id: 'ridge', name: 'Fjellalfabet', printed: Date.UTC(2026, 2, 18), copies: 0 },
  { id: 'orchard', name: 'Frukthageregister', printed: Date.UTC(2026, 2, 12), copies: 6 },
  { id: 'fold', name: 'Foldede skygger, en studie i tett bokstavavstand', printed: Date.UTC(2026, 2, 9), copies: 12 },
  { id: 'moon', name: 'Månebelyst trapp', printed: null, copies: null },
  ...Array.from({ length: 42 }, (_, index) => ({
    id: `margin-${index + 1}`,
    name: `Margstudie ${index + 1}`,
    printed: Date.UTC(2026, 2, 15 + (index * 17 % 42)),
    copies: (index * 7 + 3) % 31,
  })),
]

const dateFormat = new Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const columns: readonly SelectionColumn<Proof>[] = [
  { key: 'proof', label: 'Prøvetrykk', value: (proof) => proof.name, cell: (proof) => proof.name },
  { key: 'printed', label: 'Trykkdato', value: (proof) => proof.printed, cell: (proof) => proof.printed === null ? 'Ikke trykt' : dateFormat.format(proof.printed) },
  { key: 'copies', label: 'Antall', direction: 'desc', value: (proof) => proof.copies, cell: (proof) => proof.copies ?? '—' },
]

export function SelectionSample() {
  return (
    <div className="specimen-body">
      <Selection rows={proofs} rowKey={(proof) => proof.id} caption="Prøvetrykk i verkstedet" empty="Ingen prøvetrykk." columns={columns}
        texts={{ showMore: 'Vis flere', rowCount: (shown, total) => `${shown} av ${total} prøvetrykk` }} />
    </div>
  )
}
