import { useState } from 'react'
import { IconAlertTriangle, IconCheck, IconDots, IconX } from '@tabler/icons-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardInset, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'

const wrappingButton = 'h-auto min-h-8 max-w-full whitespace-normal wrap-anywhere'

export function AlertSample() {
  const [checked, setChecked] = useState(false)
  const [retried, setRetried] = useState(false)
  return (
    <div className="specimen-body">
      <div className="grid grid-cols-[minmax(0,1fr)] justify-items-start gap-2 rounded-lg bg-muted p-4">
        <Button className={wrappingButton} variant="outline" onClick={() => setChecked((value) => !value)}>Check sample stock</Button>
        <Alert size="flush" role="status" data-example="stock" className="bg-transparent">
          <AlertDescription>{checked ? 'Twelve sample sheets are ready.' : 'No stock check has run yet.'}</AlertDescription>
        </Alert>
      </div>
      <Alert variant="success" size="compact" className="flex items-start">
        <IconCheck size={18} aria-hidden="true" className="shrink-0" />
        <AlertDescription>Proof ready to review.</AlertDescription>
      </Alert>
      <Alert variant="warning" aria-live="polite">
        <AlertDescription className="flex items-start gap-2">
          <IconAlertTriangle size={18} aria-hidden="true" className="shrink-0" />
          <span>The last sheet has an uneven edge. <a href="#material-card">Check the sample card</a> before ordering the next batch.</span>
        </AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <AlertDescription role="alert">{retried ? 'Retry failed. Reconnect the proof printer.' : 'The proof printer did not respond.'}</AlertDescription>
        <div><Button className={wrappingButton} variant="outline" onClick={() => setRetried(true)}>Retry print</Button></div>
      </Alert>
    </div>
  )
}

export function CardSample() {
  const [loading, setLoading] = useState(false)
  const [sharp, setSharp] = useState(false)
  return (
    <div className="specimen-body">
      <div className="flex flex-wrap gap-2">
        <Button className={wrappingButton} variant="outline" aria-pressed={loading} onClick={() => setLoading((value) => !value)}>Show loading</Button>
        <Button className={wrappingButton} variant="outline" aria-pressed={sharp} onClick={() => setSharp((value) => !value)}>Use sharp inset</Button>
      </div>
      <p className="sr-only" role="status">{loading ? 'Loading material details.' : 'Material details available.'}</p>
      <Card aria-busy={loading}>
        <CardHeader>
          <CardTitle as="h3">Hand-pressed cotton paper, untrimmed workshop edition</CardTitle>
          <CardDescription>A stock card with a separate inset for production notes.</CardDescription>
        </CardHeader>
        <CardContent>
          <CardInset shape={sharp ? 'sharp' : 'concentric'}>
            {loading ? <div className="grid gap-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>
              : <div className="grid gap-2"><Badge variant="secondary">Small-batch reference stock</Badge><p>310 g/m² · warm white · deckled edge</p></div>}
          </CardInset>
        </CardContent>
      </Card>
    </div>
  )
}

export function WritingSample() {
  const [saved, setSaved] = useState('')
  return (
    <div className="specimen-body">
      <form className="grid grid-cols-[minmax(0,1fr)] justify-items-start gap-2" onSubmit={(event) => {
        event.preventDefault()
        setSaved(String(new FormData(event.currentTarget).get('note') ?? ''))
      }}>
        <Label htmlFor="proof-note">Proofing note</Label>
        <Textarea id="proof-note" name="note" required rows={3} aria-describedby="proof-note-hint" placeholder="Describe the change to make." />
        <p id="proof-note-hint" className="text-sm text-muted-foreground">Use a short note for the next print pass.</p>
        <Button className={wrappingButton} type="submit">Save note</Button>
      </form>
      <p role="status" className="text-sm wrap-anywhere">{saved ? `Saved: ${saved}` : 'No note saved.'}</p>
    </div>
  )
}

export function ActionsSample() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const [discarded, setDiscarded] = useState(false)
  return (
    <div className="specimen-body">
      <div className="flex flex-wrap gap-2">
        <Menu open={menuOpen} onOpenChange={setMenuOpen}>
          <MenuTrigger render={<Button className={wrappingButton} variant="outline" />}><IconDots aria-hidden="true" /> Proof options</MenuTrigger>
          <MenuContent>
            <MenuItem onClick={() => setSaved((value) => !value)}>{saved ? 'Unpin proof' : 'Pin proof'}</MenuItem>
            <MenuItem href="#material-card" render={<a />}>View the full material description and production notes</MenuItem>
            <MenuItem disabled>Send to printer</MenuItem>
          </MenuContent>
        </Menu>
        <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <AlertDialogTrigger render={<Button className={wrappingButton} variant="outline" />}>Discard proof</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>Discard the workshop proof?</AlertDialogTitle>
            <AlertDialogDescription>The proof will be removed from this sample. This does not change a file.</AlertDialogDescription>
            <div className="flex flex-wrap gap-2">
              <AlertDialogAction render={<Button className={wrappingButton} variant="destructive" />} onClick={() => setDiscarded(true)}>Discard</AlertDialogAction>
              <AlertDialogCancel render={<Button className={wrappingButton} variant="outline" />}>Keep proof</AlertDialogCancel>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <p role="status" className="text-sm">{discarded ? 'Proof discarded.' : saved ? 'Proof pinned.' : 'Proof in progress.'}</p>
      {discarded && <div><Button className={wrappingButton} variant="ghost" onClick={() => setDiscarded(false)}>Restore proof</Button></div>}
    </div>
  )
}

const printSteps = [
  ['01', 'Choose the sheet', 'Compare the sample weights in daylight.'],
  ['02', 'Set the margins', 'Mark the trim line on an offcut first.'],
  ['03', 'Mix the ink', 'Pull a thin proof before adding more ink.'],
  ['04', 'Check registration', 'Compare the impression against the guide.'],
  ['05', 'Leave to dry', 'Lay the proof flat before checking the final edge.'],
  ['06', 'Record the result', 'Save the chosen weight and ink for the next print pass.'],
] as const

export function SheetSample() {
  const [open, setOpen] = useState(false)
  return (
    <div className="specimen-body justify-items-start">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button className={wrappingButton} variant="outline" />}>Open print checklist</SheetTrigger>
        <SheetContent side="top">
          <div className="mx-auto grid w-full max-w-3xl gap-4">
            <SheetHeader>
              <SheetTitle>Print checklist for the next workshop proof</SheetTitle>
              <SheetClose render={<Button variant="outline" size="icon" />} aria-label="Close checklist"><IconX aria-hidden="true" /></SheetClose>
            </SheetHeader>
            <ol className="divide-y border-y">
              {printSteps.map(([step, title, description]) => (
                <li key={step} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
                  <span className="text-muted-foreground" aria-hidden="true">{step}</span>
                  <div><strong>{title}</strong><p>{description}</p></div>
                </li>
              ))}
            </ol>
            <div><SheetClose render={<Button className={wrappingButton} variant="outline" />}>Done reading</SheetClose></div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
