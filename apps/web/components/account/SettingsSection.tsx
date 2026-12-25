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
      className="grid gap-4 border-t border-aib-border-strong py-8 md:grid-cols-2 md:gap-10 dark:border-aib-border-dark"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={titleId} className="text-[20px] font-bold tracking-[-0.4px]">
          {title}
        </h2>
        {hint ? (
          <p className="max-w-md text-[15px] leading-normal text-aib-muted dark:text-aib-muted-dark">
            {hint}
          </p>
        ) : null}
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {children}
        {error ? (
          <p className="aib-error" role="alert">
            {error}
          </p>
        ) : null}
        {status ? (
          <p
            role="status"
            className="text-[13px] text-aib-muted dark:text-aib-muted-dark"
          >
            {status}
          </p>
        ) : null}
      </form>
    </section>
  )
}
