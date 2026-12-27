import { Selection, type SelectionColumn } from '@/components/assembly/selection'

type Proof = { id: string; name: string; printed: number | null; copies: number | null }

const proofs: readonly Proof[] = [
  { id: 'ridge', name: 'Ridgeline alphabet', printed: Date.UTC(2026, 2, 18), copies: 0 },
  { id: 'orchard', name: 'Orchard index', printed: Date.UTC(2026, 2, 12), copies: 6 },
  { id: 'fold', name: 'Folded shadows, a study in narrow letter spacing', printed: Date.UTC(2026, 2, 9), copies: 12 },
  { id: 'moon', name: 'Moonlit stairway', printed: null, copies: null },
  ...Array.from({ length: 42 }, (_, index) => ({
    id: `margin-${index + 1}`,
    name: `Margin study ${index + 1}`,
    printed: Date.UTC(2026, 2, 15 + (index * 17 % 42)),
    copies: (index * 7 + 3) % 31,
  })),
]

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const columns: readonly SelectionColumn<Proof>[] = [
  { key: 'proof', label: 'Proof', value: (proof) => proof.name, cell: (proof) => proof.name },
  { key: 'printed', label: 'Printed', value: (proof) => proof.printed, cell: (proof) => proof.printed === null ? 'Not printed' : dateFormat.format(proof.printed) },
  { key: 'copies', label: 'Copies', direction: 'desc', value: (proof) => proof.copies, cell: (proof) => proof.copies ?? '—' },
]

export function SelectionSample() {
  return (
    <div className="specimen-body">
      <Selection rows={proofs} rowKey={(proof) => proof.id} caption="Workshop proof runs" empty="No proof runs." columns={columns}
        texts={{ showMore: 'Show more', rowCount: (shown, total) => `${shown} of ${total} proof runs` }} />
    </div>
  )
}
