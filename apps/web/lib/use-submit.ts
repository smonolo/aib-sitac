import { useState, type FormEvent } from 'react'

export function useSubmit(
  action: () => Promise<void>,
  toMessage: (err: unknown) => string
) {
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setDone(false)
    setError(null)
    try {
      await action()
      setDone(true)
    } catch (err) {
      setError(toMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return { busy, done, error, onSubmit }
}
