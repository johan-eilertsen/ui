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

const flexibleButton = 'h-auto min-h-8'

export function AlertSample() {
  const [checked, setChecked] = useState(false)
  const [retried, setRetried] = useState(false)
  return (
    <div className="specimen-body">
      <div className="grid grid-cols-[minmax(0,1fr)] justify-items-start gap-2 rounded-lg bg-muted p-4">
        <Button className={flexibleButton} variant="outline" onClick={() => setChecked((value) => !value)}>Sjekk lager</Button>
        <Alert size="flush" role="status" data-example="stock" className="bg-transparent">
          <AlertDescription>{checked ? 'Tolv prøveark er klare.' : 'Lageret er ikke sjekket ennå.'}</AlertDescription>
        </Alert>
      </div>
      <Alert variant="success" size="compact" className="flex items-start">
        <IconCheck size={18} aria-hidden="true" className="shrink-0" />
        <AlertDescription>Prøvetrykket er klart.</AlertDescription>
      </Alert>
      <Alert variant="warning" aria-live="polite">
        <AlertDescription className="flex items-start gap-2">
          <IconAlertTriangle size={18} aria-hidden="true" className="shrink-0" />
          <span>Det siste arket har en ujevn kant. <a href="#material-card">Sjekk prøvekortet</a> før du bestiller neste parti.</span>
        </AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <AlertDescription role="alert">{retried ? 'Nytt forsøk mislyktes. Koble til skriveren igjen.' : 'Skriveren svarte ikke.'}</AlertDescription>
        <div><Button className={flexibleButton} variant="outline" onClick={() => setRetried(true)}>Prøv igjen</Button></div>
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
        <Button className={flexibleButton} variant="outline" aria-pressed={loading} onClick={() => setLoading((value) => !value)}>Vis lasting</Button>
        <Button className={flexibleButton} variant="outline" aria-pressed={sharp} onClick={() => setSharp((value) => !value)}>Rette hjørner</Button>
      </div>
      <p className="sr-only" role="status">{loading ? 'Laster materialdetaljer.' : 'Materialdetaljene er klare.'}</p>
      <Card aria-busy={loading}>
        <CardHeader>
          <CardTitle as="h3">Håndpresset bomullspapir</CardTitle>
          <CardDescription>Skjær til kantene før trykking.</CardDescription>
        </CardHeader>
        <CardContent>
          <CardInset shape={sharp ? 'sharp' : 'concentric'}>
            {loading ? <div className="grid gap-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>
              : <div className="grid gap-2"><Badge variant="secondary">Referansepapir fra et lite opplag</Badge><p>310 g/m² · varmhvit · revet kant</p></div>}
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
        <Label htmlFor="proof-note">Merknad til prøvetrykk</Label>
        <Textarea id="proof-note" name="note" required rows={3} aria-describedby="proof-note-hint" placeholder="Beskriv endringen." />
        <p id="proof-note-hint" className="text-sm text-muted-foreground">Skriv en kort merknad til neste trykkrunde.</p>
        <Button className={flexibleButton} type="submit">Lagre</Button>
      </form>
      <p role="status" className="text-sm wrap-anywhere">{saved ? `Lagret · ${saved}` : 'Ingen merknad lagret.'}</p>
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
          <MenuTrigger render={<Button className={flexibleButton} variant="outline" />}><IconDots aria-hidden="true" /> Valg</MenuTrigger>
          <MenuContent>
            <MenuItem onClick={() => setSaved((value) => !value)}>{saved ? 'Løsne prøvetrykk' : 'Fest prøvetrykk'}</MenuItem>
            <MenuItem href="#material-card" render={<a />}>Vis hele materialbeskrivelsen og produksjonsnotatene</MenuItem>
            <MenuItem disabled>Send til skriver</MenuItem>
          </MenuContent>
        </Menu>
        <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <AlertDialogTrigger render={<Button className={flexibleButton} variant="outline" />}>Forkast nå</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>Forkaste prøvetrykket?</AlertDialogTitle>
            <AlertDialogDescription>Prøvetrykket fjernes fra eksemplet. Filen forblir uendret.</AlertDialogDescription>
            <div className="flex flex-wrap gap-2">
              <AlertDialogAction render={<Button className={flexibleButton} variant="destructive" />} onClick={() => setDiscarded(true)}>Forkast</AlertDialogAction>
              <AlertDialogCancel render={<Button className={flexibleButton} variant="outline" />}>Behold</AlertDialogCancel>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <p role="status" className="text-sm">{discarded ? 'Prøvetrykket er forkastet.' : saved ? 'Prøvetrykket er festet.' : 'Prøvetrykk pågår.'}</p>
      {discarded && <div><Button className={flexibleButton} variant="ghost" onClick={() => setDiscarded(false)}>Gjenopprett</Button></div>}
    </div>
  )
}

const printSteps = [
  ['01', 'Velg ark', 'Sammenlign papirvektene i dagslys.'],
  ['02', 'Sett marger', 'Merk skjærelinjen på en papirrest først.'],
  ['03', 'Bland farge', 'Ta et tynt prøvetrykk før du tilsetter mer farge.'],
  ['04', 'Sjekk passmerkene', 'Sammenlign avtrykket med malen.'],
  ['05', 'La tørke', 'Legg prøvetrykket flatt før du sjekker kanten.'],
  ['06', 'Noter resultatet', 'Lagre papirvekt og farge til neste trykkrunde.'],
] as const

export function SheetSample() {
  const [open, setOpen] = useState(false)
  return (
    <div className="specimen-body justify-items-start">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button className={flexibleButton} variant="outline" />}>Sjekkliste</SheetTrigger>
        <SheetContent side="top">
          <div className="mx-auto grid w-full max-w-3xl gap-4">
            <SheetHeader>
              <SheetTitle>Sjekkliste til neste prøvetrykk</SheetTitle>
              <SheetClose render={<Button variant="outline" size="icon" />} aria-label="Lukk sjekklisten"><IconX aria-hidden="true" /></SheetClose>
            </SheetHeader>
            <ol className="divide-y border-y">
              {printSteps.map(([step, title, description]) => (
                <li key={step} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
                  <span className="text-muted-foreground" aria-hidden="true">{step}</span>
                  <div><strong>{title}</strong><p>{description}</p></div>
                </li>
              ))}
            </ol>
            <div><SheetClose render={<Button className={flexibleButton} variant="outline" />}>Ferdig</SheetClose></div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
