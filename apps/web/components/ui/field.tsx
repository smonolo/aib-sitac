import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Props = ComponentProps<typeof Input> & {
  id: string
  label: string
  hint?: string
}

export function Field({ id, label, hint, ...props }: Props) {
  const hintId = hint ? `${id}-hint` : undefined
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-describedby={hintId} {...props} />
      {hint ? (
        <p
          id={hintId}
          className="text-[13px] leading-snug text-aib-muted dark:text-aib-muted-dark"
        >
          {hint}
        </p>
      ) : null}
    </div>
  )
}
