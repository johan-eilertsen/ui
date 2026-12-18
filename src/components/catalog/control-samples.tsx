import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function PopoverSample() {
  const [open, setOpen] = useState(false)
  const [marked, setMarked] = useState(false)
  const title = useId()
  const actionClass = 'h-auto min-h-8 max-w-full py-1 whitespace-normal wrap-anywhere'

  return (
    <div className="specimen-body">
      <div className="flex flex-wrap gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger render={<Button variant="outline" className={actionClass} />}>Paper details</PopoverTrigger>
          <PopoverContent aria-labelledby={title} positionerProps={{ side: 'bottom', align: 'start' }}>
            <h3 id={title} className="font-semibold">Cotton proof stock</h3>
            <p className="mt-1">A warm white sheet for checking ink density before a print run.</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => setOpen(false)}>Done</Button>
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger render={<Button variant="outline" className={actionClass} />}>Grain direction</PopoverTrigger>
          <PopoverContent aria-label="Grain direction">Fold parallel to the grain for a cleaner crease.</PopoverContent>
        </Popover>
        <Button variant="ghost" className={actionClass} aria-pressed={marked} onClick={() => setMarked(!marked)}>Mark proof</Button>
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
            <span id={label} className="font-semibold">Proof scale</span>
            <output aria-label="Current scale">{scale[0]}×</output>
          </div>
          <Slider min={1} max={3} step={0.25} value={scale} onValueChange={setScale}
            aria-labelledby={label} getAriaLabel={() => 'Proof scale'} />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Press preset (locked)</p>
          <Slider min={1} max={3} step={0.25} defaultValue={[2]} getAriaLabel={() => 'Press preset'} disabled />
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
          <TabsList aria-label="Proof side">
            <TabsTrigger value="front">Front</TabsTrigger>
            <TabsTrigger value="reverse">Reverse</TabsTrigger>
          </TabsList>
          <TabsContent value="front">The front carries the title and the registration marks.</TabsContent>
          <TabsContent value="reverse">The reverse stays blank for annotation.</TabsContent>
        </Tabs>
        <Tabs value={finish} onValueChange={(value) => {
          if (value !== 'matte' && value !== 'satin') return
          setFinish(value)
          setPinned(false)
        }}>
          <TabsList variant="line" aria-label="Proof finish">
            <TabsTrigger value="matte">Matte finish</TabsTrigger>
            <TabsTrigger value="satin">Satin finish</TabsTrigger>
          </TabsList>
          <TabsContent value="matte">Matte reduces reflections under the inspection lamp.</TabsContent>
          <TabsContent value="satin">Satin adds a slight sheen without a glossy reflection.</TabsContent>
        </Tabs>
        <Button variant="outline" className="h-auto min-h-8 max-w-full py-1 whitespace-normal wrap-anywhere justify-self-start" aria-pressed={pinned} onClick={() => setPinned(!pinned)}>
          Pin current finish
        </Button>
      </div>
    </div>
  )
}
