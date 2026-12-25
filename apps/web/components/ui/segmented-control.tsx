import { useId } from 'react'

type Props<T extends string> = {
  label: string
  value: T
  options: readonly { value: T; label: string; lang?: string }[]
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: Props<T>) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-[0.8125rem] font-medium text-aib-muted dark:text-aib-muted-dark">
        {label}
      </legend>
      <div className="flex rounded-aib-sm bg-aib-track p-1 dark:bg-aib-track-dark">
        {options.map(option => (
          <label
            key={option.value}
            lang={option.lang}
            className="flex min-h-8 flex-1 touch-manipulation items-center justify-center rounded-[0.5rem] px-3 text-[0.8125rem] font-semibold whitespace-nowrap text-aib-track-idle transition-colors hover:text-aib-fg has-checked:bg-aib-fg has-checked:text-aib-fg-inverse has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-aib-fg dark:text-aib-track-idle-dark dark:hover:text-aib-fg-inverse dark:has-checked:bg-aib-fg-inverse dark:has-checked:text-aib-fg dark:has-focus-visible:outline-aib-fg-inverse pointer-coarse:min-h-11"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
