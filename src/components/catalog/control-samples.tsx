import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function PopoverSample() {
  const [open, setOpen] = useState(false)
  const [marked, setMarked] = useState(false)
  const title = useId()
  const actionClass = 'h-auto min-h-8 py-1'

  return (
    <div className="specimen-body">
      <div className="flex flex-wrap gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger render={<Button variant="outline" className={actionClass} />}>Detaljer</PopoverTrigger>
          <PopoverContent aria-labelledby={title} positionerProps={{ side: 'bottom', align: 'start' }}>
            <h3 id={title} className="font-semibold">Prøvepapir av bomull</h3>
            <p className="mt-1">Et varmhvitt ark for å kontrollere fargemetningen før trykking.</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => setOpen(false)}>Ferdig</Button>
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger render={<Button variant="outline" className={actionClass} />}>Fiberretning</PopoverTrigger>
          <PopoverContent aria-label="Fiberretning">Brett langs fibrene for å få en penere brett.</PopoverContent>
        </Popover>
        <Button variant="ghost" className={actionClass} aria-pressed={marked} onClick={() => setMarked(!marked)}>Merk prøve</Button>
      </div>
    </div>
  )
}

export function SliderSample() {
  const [scale, setScale] = useState<number[]>([1.5])
  const label = useId()

  return (
    <div className="specimen-body">
      <div className="grid max-w-sm gap-4">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span id={label} className="font-semibold">Målestokk</span>
            <output aria-label="Valgt målestokk">{scale[0]?.toLocaleString('nb-NO')}×</output>
          </div>
          <Slider min={1} max={3} step={0.25} value={scale} onValueChange={setScale}
            aria-labelledby={label} getAriaLabel={() => 'Målestokk'} />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Trykkinnstilling (låst)</p>
          <Slider min={1} max={3} step={0.25} defaultValue={[2]} getAriaLabel={() => 'Trykkinnstilling'} disabled />
        </div>
      </div>
    </div>
  )
}

export function TabsSample() {
  const [finish, setFinish] = useState('matte')
  const [pinned, setPinned] = useState(false)

  return (
    <div className="specimen-body">
      <div className="grid grid-cols-1 gap-6">
        <Tabs defaultValue="front">
          <TabsList aria-label="Trykkside">
            <TabsTrigger value="front">Forside</TabsTrigger>
            <TabsTrigger value="reverse">Bakside</TabsTrigger>
          </TabsList>
          <TabsContent value="front">Tittelen og passmerkene står på forsiden.</TabsContent>
          <TabsContent value="reverse">Baksiden er tom, slik at du kan skrive merknader.</TabsContent>
        </Tabs>
        <Tabs value={finish} onValueChange={(value) => {
          if (value !== 'matte' && value !== 'satin') return
          setFinish(value)
          setPinned(false)
        }}>
          <TabsList variant="line" aria-label="Papirfinish">
            <TabsTrigger value="matte">Matt</TabsTrigger>
            <TabsTrigger value="satin">Silkematt</TabsTrigger>
          </TabsList>
          <TabsContent value="matte">Matt papir gir færre refleksjoner i arbeidslyset.</TabsContent>
          <TabsContent value="satin">Silkematt papir gir en svak glans uten skarpe reflekser.</TabsContent>
        </Tabs>
        <Button variant="outline" className="h-auto min-h-8 py-1 justify-self-start" aria-pressed={pinned} onClick={() => setPinned(!pinned)}>
          Fest valget
        </Button>
      </div>
    </div>
  )
}
