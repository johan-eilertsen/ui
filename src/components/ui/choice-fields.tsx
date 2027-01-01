'use client'

import { Checkbox as Check } from '@base-ui/react/checkbox'
import { Radio } from '@base-ui/react/radio'
import { RadioGroup as Group } from '@base-ui/react/radio-group'
import { Switch as Toggle } from '@base-ui/react/switch'
import { IconCheck } from '@tabler/icons-react'
import { useId } from 'react'
import { Label } from '@/components/ui/label'

type Choice = { label: string; name?: string; disabled?: boolean }
type Binary = Choice & { checked: boolean; onChange: (checked: boolean) => void }

export function Switch({ label, onChange, ...props }: Binary) {
  const id = useId()
  return (
    <Label htmlFor={id} className="flex min-h-11 items-center gap-2">
      <Toggle.Root id={id} {...props} onCheckedChange={onChange}
        className="flex h-6 w-11 shrink-0 items-center rounded-full border border-input bg-muted p-0.5 focus-visible:outline-2 focus-visible:outline-ring data-checked:justify-end data-checked:bg-primary data-disabled:opacity-50">
        <Toggle.Thumb className="size-4 rounded-full bg-foreground data-checked:bg-primary-foreground" />
      </Toggle.Root>
      {label}
    </Label>
  )
}

export function Checkbox({ label, onChange, ...props }: Binary) {
  const id = useId()
  return (
    <Label htmlFor={id} className="flex min-h-11 items-center gap-2">
      <Check.Root id={id} {...props} onCheckedChange={onChange}
        className="grid size-5 shrink-0 place-items-center rounded-sm border border-input focus-visible:outline-2 focus-visible:outline-ring data-checked:bg-primary data-checked:text-primary-foreground data-disabled:opacity-50">
        <Check.Indicator><IconCheck className="size-4" aria-hidden /></Check.Indicator>
      </Check.Root>
      {label}
    </Label>
  )
}

export function RadioGroup({ label, options, value, onChange, ...props }: Choice & {
  options: readonly { value: string; label: string; disabled?: boolean }[]
  value: string
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div>
      <span id={id} className="text-sm font-medium">{label}</span>
      <Group {...props} value={value} onValueChange={onChange} aria-labelledby={id} className="flex flex-wrap gap-x-4">
        {options.map(option => (
          <Label key={option.value} className="flex min-h-11 items-center gap-2">
            <Radio.Root value={option.value} disabled={option.disabled} aria-label={option.label}
              className="grid size-5 shrink-0 place-items-center rounded-full border border-input focus-visible:outline-2 focus-visible:outline-ring data-disabled:opacity-50">
              <Radio.Indicator className="size-3 rounded-full bg-primary" />
            </Radio.Root>
            {option.label}
          </Label>
        ))}
      </Group>
    </div>
  )
}
