'use client'

import { useId, type ReactNode, type ComponentProps } from 'react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'

type Field = { label: string; hint?: string; error?: string }
type Association = { id: string; 'aria-describedby': string; 'aria-invalid': boolean }

export function FormField({ label, hint, error, children }: Field & {
  children: (association: Association) => ReactNode
}) {
  const id = useId()
  return (
    <div className="grid min-w-0 gap-1">
      <Label htmlFor={id}>{label}</Label>
      {children({ id, 'aria-describedby': id + '-message', 'aria-invalid': !!error })}
      <div className="min-h-5 text-sm wrap-anywhere" id={id + '-message'} aria-live="polite">
        {error ? <span className="text-destructive">{error}</span> : hint}
      </div>
    </div>
  )
}

type DateProps = Field & Pick<ComponentProps<'input'>, 'disabled' | 'required' | 'name' | 'min' | 'max'> & {
  value: string
  onChange: (date: string) => void
}

export function DatePicker({ label, hint, error, onChange, ...props }: DateProps) {
  return (
    <FormField label={label} hint={hint} error={error}>
      {field => <Input type="date" {...field} {...props} onChange={event => onChange(event.target.value)} />}
    </FormField>
  )
}

export function DateRangePicker({ label, start, end, orderError }: {
  label: string; start: DateProps; end: DateProps; orderError: string
}) {
  const inverted = !!end.value && !!start.value && end.value < start.value
  return (
    <fieldset className="min-w-0">
      <legend className="font-medium">{label}</legend>
      <div className="grid min-w-0 gap-2 sm:grid-cols-2">
        <DatePicker {...start} />
        <DatePicker {...end} min={typeof end.min === 'string' && end.min > start.value ? end.min : start.value || end.min}
          error={inverted ? orderError : end.error} />
      </div>
    </fieldset>
  )
}
