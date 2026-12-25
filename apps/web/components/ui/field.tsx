import type { ComponentProps } from 'react'
import { Input, PasswordInput } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Props = ComponentProps<typeof Input> & {
  id: string
  label: string
  hint?: string
}

export function Field({ id, label, hint, type, ...props }: Props) {
  const hintId = hint ? `${id}-hint` : undefined
  const control = { id, 'aria-describedby': hintId, ...props }
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {type === 'password' ? (
        <PasswordInput {...control} />
      ) : (
        <Input type={type} {...control} />
      )}
      {hint ? (
        <p
          id={hintId}
          className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark"
        >
          {hint}
        </p>
      ) : null}
    </div>
  )
}
