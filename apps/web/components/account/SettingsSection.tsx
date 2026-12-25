import { useId, type FormEvent, type ReactNode } from 'react'

type Props = {
  title: string
  hint?: string
  error?: string | null
  status?: string | null
  onSubmit: (e: FormEvent) => void
  children: ReactNode
}

export function SettingsSection({
  title,
  hint,
  error,
  status,
  onSubmit,
  children,
}: Props) {
  const titleId = useId()
  return (
    <section
      aria-labelledby={titleId}
      className="grid gap-4 border-t border-aib-border-strong py-6 md:grid-cols-2 md:gap-10 dark:border-aib-border-dark"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id={titleId}
          className="text-[1.0625rem] font-semibold tracking-[-0.02em]"
        >
          {title}
        </h2>
        {hint ? (
          <p className="max-w-md text-[0.875rem] leading-normal text-aib-muted dark:text-aib-muted-dark">
            {hint}
          </p>
        ) : null}
      </div>
      <form
        onSubmit={onSubmit}
        className="flex max-w-sm flex-col gap-4 md:w-full"
      >
        {children}
        {error ? (
          <p className="aib-error" role="alert">
            {error}
          </p>
        ) : null}
        {status ? (
          <p
            role="status"
            className="text-[0.8125rem] text-aib-muted dark:text-aib-muted-dark"
          >
            {status}
          </p>
        ) : null}
      </form>
    </section>
  )
}
