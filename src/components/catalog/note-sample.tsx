import { useRef, useState } from 'react'
import { IconPin } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

const notes = [
  { title: 'Paper grain', text: 'Fold parallel to the grain for a clean crease.' },
  { title: 'Ink swatches', text: 'Let each swatch dry before comparing the tones.' },
  { title: 'Type proof', text: 'Check the small labels on a proof at full size.' },
]

export function NoteSample() {
  const [query, setQuery] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const fileField = useRef<HTMLInputElement>(null)
  const note = notes.find(({ title }) => title.toLowerCase().includes(query.trim().toLowerCase()))
  const attachment = file ? `${file.name} · ${file.size} ${file.size === 1 ? 'byte' : 'bytes'}` : 'No file selected.'

  function clearFile() {
    const field = fileField.current
    if (!field) return
    field.value = ''
    setFile(null)
    field.focus()
  }

  return (
    <div className="specimen-body">
      <div className="finish-sample grid gap-4">
        <label className="grid gap-2 text-sm font-medium">
          Search notes
          <Input type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Attach a text file
          <Input type="file" accept=".txt" ref={fileField} onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)} />
        </label>
      </div>
      <div className="library">
        <div className="library-head"><span>WORKSHOP NOTE</span></div>
        <div className="grid gap-3 pt-3">
          <div role="status" className="grid gap-1 wrap-anywhere">
            <strong className="text-sm">{note?.title ?? 'No matching notes.'}</strong>
            <span className="text-sm text-muted-foreground">{attachment}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger disabled={!note} render={<Button />}>Review note</DialogTrigger>
              <DialogContent>
                <DialogTitle>Review: {note?.title}</DialogTitle>
                <DialogDescription>{note?.text}</DialogDescription>
                <p className="wrap-anywhere text-muted-foreground">{attachment}</p>
                <DialogClose render={<Button variant="outline" className="justify-self-start" />}>Back to notes</DialogClose>
              </DialogContent>
            </Dialog>
            <Button variant="outline" disabled={!file} onClick={clearFile}>Clear file</Button>
            <Button variant="ghost" size="icon" aria-label="Pin note" aria-pressed={!!note && pinned === note.title} disabled={!note} onClick={() => setPinned(note && pinned !== note.title ? note.title : null)}>
              <IconPin aria-hidden="true" className={note && pinned === note.title ? 'fill-current' : undefined} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
