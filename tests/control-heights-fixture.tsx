import { Button, buttonVariants } from '@/components/ui/button'
import { Combobox, ComboboxInput, ComboboxInputGroup } from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export function ControlHeightsFixture() {
  return (
    <section aria-label="Control measurements" className="grid justify-items-start gap-2">
      <Select defaultValue="paper">
        <SelectTrigger id="select-default" aria-label="Material"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="paper">Paper</SelectItem><SelectItem value="ink">Ink</SelectItem></SelectContent>
      </Select>
      <Select defaultValue="paper">
        <SelectTrigger id="select-small" size="sm" aria-label="Compact material"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="paper">Paper</SelectItem></SelectContent>
      </Select>
      <Combobox items={["Paper", "Ink"]}>
        <ComboboxInputGroup id="combobox-group"><ComboboxInput aria-label="Find stock" /></ComboboxInputGroup>
      </Combobox>
      <Input id="field-default" aria-label="Reference" />
      <Input id="field-small" aria-label="Compact field" size={12} />
      <Input id="file" aria-label="Attachment" type="file" />
      <Button id="button-default">Save</Button>
      <Button id="button-small" size="sm">Save</Button>
      <Button id="button-large" size="lg">Save</Button>
      <Button id="button-xs" size="xs">Save</Button>
      <Button id="button-auto" size="lg" className="h-auto py-4">Save proof</Button>
      <a id="link-auto" className={cn(buttonVariants({ size: 'lg' }), 'h-auto py-4')} href="#file"><span>Inspect<br />the file<br />details</span></a>
      <Button id="icon-default" aria-label="Save proof" size="icon"><span aria-hidden="true">+</span></Button>
      <Button id="icon-small" aria-label="Save sheet" size="icon-sm"><span aria-hidden="true">+</span></Button>
      <Button id="icon-large" aria-label="Save book" size="icon-lg"><span aria-hidden="true">+</span></Button>
      <Button id="icon-xs" aria-label="Save mark" size="icon-xs"><span aria-hidden="true">+</span></Button>
      <Button id="dynamic-name" aria-label={"Lagre korrektur"}><span aria-hidden="true">+</span></Button>
      <Textarea id="note" aria-label="Note" rows={1} />
      <Textarea id="note-compact" aria-label="Compact note" rows={1} className="min-h-20" />
      <Textarea id="note-tall" aria-label="Long note" rows={10} />
    </section>
  )
}
