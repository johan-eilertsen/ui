'use client'

import { useId } from 'react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export type ListOption<Value extends string> = {
  value: Value
  label: string
}

type ListChoiceProps<Value extends string> = {
  label: string
  options: readonly ListOption<Value>[]
  value: Value
  onValueChange: (value: Value) => void
}

export function ListChoice<Value extends string>({
  label,
  options,
  value,
  onValueChange,
}: ListChoiceProps<Value>) {
  const id = useId()

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onValueChange(next)
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}

export function ListControls<Filter extends string, Sort extends string>({
  filter,
  sort,
}: {
  filter: ListChoiceProps<Filter>
  sort: ListChoiceProps<Sort>
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
      <ListChoice {...filter} />
      <ListChoice {...sort} />
    </div>
  )
}
