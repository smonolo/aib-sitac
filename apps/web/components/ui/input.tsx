'use client'

import { useState, type ComponentProps } from 'react'
import { Input as InputPrimitive } from '@base-ui/react/input'
import { useCopy } from '@/components/LocaleProvider'
import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        'h-10 w-full min-w-0 rounded-aib-sm border border-aib-field bg-aib-surface px-3 text-[0.875rem] text-aib-fg focus-visible:-outline-offset-1 pointer-coarse:h-11 pointer-coarse:text-[1rem]',
        'selection:bg-aib-selection/30 placeholder:text-aib-placeholder',
        'disabled:cursor-not-allowed disabled:opacity-40',
        'dark:border-aib-field-dark dark:bg-aib-surface-dark dark:text-aib-fg-inverse dark:selection:bg-aib-selection-dark/30 dark:placeholder:text-aib-placeholder-dark',
        className
      )}
      {...props}
    />
  )
}

function PasswordInput(props: Omit<ComponentProps<'input'>, 'type'>) {
  const c = useCopy()
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="pr-24"
      />
      <button
        type="button"
        aria-controls={props.id}
        onClick={() => setVisible(current => !current)}
        className="aib-quiet-btn absolute inset-y-0 right-0"
      >
        {visible ? c.hidePassword : c.showPassword}
      </button>
    </div>
  )
}

export { Input, PasswordInput }
