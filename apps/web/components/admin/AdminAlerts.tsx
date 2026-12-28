'use client'

import { useState } from 'react'
import { ALERT_KINDS, type AlertKind } from '@aib-sitac/core'
import { useCopy } from '@/components/LocaleProvider'
import { Button } from '@/components/ui/button'
import { testAlertErrorMessage } from '@/lib/account-error'
import { sendTestAlert } from '@/lib/admin-api'
import { formatTemplate } from '@/lib/i18n'

type Outcome = { kind: AlertKind; sent: boolean; message: string }

export function AdminAlerts() {
  const c = useCopy()
  const [sending, setSending] = useState<AlertKind | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  const send = async (kind: AlertKind) => {
    setSending(kind)
    setOutcome(null)
    try {
      const { result } = await sendTestAlert(kind)
      setOutcome({
        kind,
        sent: result === 'sent',
        message: c.adminAlertResults[result],
      })
    } catch (err) {
      setOutcome({ kind, sent: false, message: testAlertErrorMessage(err) })
    } finally {
      setSending(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-2xl text-[0.9375rem] leading-normal text-aib-muted dark:text-aib-muted-dark">
        {c.adminAlertsLead}
      </p>
      <ul className="border-b border-aib-border-strong dark:border-aib-border-dark">
        {ALERT_KINDS.map(kind => {
          const { name, when } = c.adminAlertKinds[kind]
          return (
            <li
              key={kind}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-aib-border-strong py-3 dark:border-aib-border-dark"
            >
              <div className="min-w-0 flex-[1_1_16rem]">
                <h2 className="text-[0.9375rem] font-semibold">{name}</h2>
                <p className="mt-0.5 text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
                  {when}
                </p>
                <div role="status">
                  {outcome?.kind === kind ? (
                    <p
                      className={
                        outcome.sent
                          ? 'mt-2 text-[0.8125rem] font-medium'
                          : 'aib-error mt-2'
                      }
                    >
                      {outcome.message}
                    </p>
                  ) : null}
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={sending !== null}
                aria-label={formatTemplate(c.adminAlertSendNamed, { name })}
                onClick={() => void send(kind)}
              >
                {sending === kind ? c.loading : c.adminAlertSend}
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
