import { useCallback, useState, type FormEvent } from 'react'

export function useSubmit(
  action: () => Promise<void>,
  toMessage: (err: unknown) => string
) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(toMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const reset = useCallback(() => setError(null), [])

  return { busy, error, onSubmit, reset }
}
