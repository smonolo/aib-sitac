'use client'

import { useState } from 'react'
import type { AdminUser } from '@aib-sitac/core'
import {
  AdminTable,
  type AdminBatchAction,
  type AdminColumn,
} from '@/components/admin/AdminTable'
import { AdminUserDialog } from '@/components/admin/AdminUserDialog'
import { AppIcon } from '@/components/icons/app-icon'
import { useSession } from '@/components/SessionProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { createLinkErrorMessage } from '@/lib/account-error'
import {
  createPasswordLink,
  deleteAdminUsers,
  listAdminUsers,
} from '@/lib/admin-api'
import { formatTemplate } from '@/lib/i18n'
import { useCopy } from '@/components/LocaleProvider'
import { formatTs } from '@/lib/storage'

type SharedLink = { email: string; url: string; expiresAt: string }

type Managed = { user: AdminUser; reload: () => void }

type Props = { initialSearch?: string; onChanged: () => void }

export function AdminUsers({ initialSearch, onChanged }: Props) {
  const c = useCopy()
  const deleteSelected: AdminBatchAction = {
    label: c.adminDelete,
    title: c.adminDeleteUsersTitle,
    body: c.adminDeleteUsersBody,
    run: deleteAdminUsers,
  }
  const { account, setAccount } = useSession()
  const [managed, setManaged] = useState<Managed | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [link, setLink] = useState<SharedLink | null>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createLink = async (user: AdminUser) => {
    setError(null)
    setCopied(false)
    try {
      const { token, expiresAt } = await createPasswordLink(user.id)
      setLink({
        email: user.email,
        url: `${window.location.origin}/password#${token}`,
        expiresAt,
      })
      setLinkOpen(true)
    } catch (err) {
      setError(createLinkErrorMessage(err))
    }
  }

  const copyLink = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link.url)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const columns: AdminColumn<AdminUser>[] = [
    {
      label: c.adminColEmail,
      render: (user, reload) => (
        <span className="flex min-w-0 items-center gap-2 font-semibold">
          <span className="truncate">{user.email}</span>
          {user.isAdmin ? (
            <span className="shrink-0 rounded-full bg-aib-fg px-2 py-0.5 text-aib-fg-inverse dark:bg-aib-fg-inverse dark:text-aib-fg">
              {c.adminIsAdmin}
            </span>
          ) : null}
          {user.isBanned ? (
            <span className="shrink-0 rounded-full bg-aib-track px-2 py-0.5 dark:bg-aib-track-dark">
              {c.adminIsBanned}
            </span>
          ) : null}
          <IconButton
            className="-my-2 ml-auto"
            aria-label={formatTemplate(c.accountManage, { name: user.email })}
            onClick={() => {
              setManaged({ user, reload })
              setEditOpen(true)
            }}
          >
            <AppIcon name="settings" size={16} />
          </IconButton>
        </span>
      ),
    },
    { label: c.adminColName, render: user => user.fullName ?? '—' },
    {
      label: c.adminColCreated,
      render: user => (
        <time className="font-mono tracking-tight">
          {formatTs(user.createdAt)}
        </time>
      ),
    },
    {
      label: c.adminColLastLogin,
      render: user =>
        user.lastLoginAt ? (
          <time className="font-mono tracking-tight">
            {formatTs(user.lastLoginAt)}
          </time>
        ) : (
          c.adminNever
        ),
    },
    {
      label: c.adminColIncidents,
      render: user => <span className="font-mono">{user.incidents}</span>,
    },
    {
      label: c.adminColPassword,
      render: user => (
        <button
          type="button"
          className="aib-link pointer-coarse:min-h-11 pointer-coarse:min-w-11"
          onClick={() => void createLink(user)}
        >
          {c.adminPasswordLink}
        </button>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <AdminTable
        columns={columns}
        actions={[deleteSelected]}
        initialSearch={initialSearch}
        searchLabel={c.adminSearchUsers}
        itemName={user => user.email}
        load={listAdminUsers}
        onChanged={onChanged}
      />
      {managed ? (
        <AdminUserDialog
          open={editOpen}
          user={managed.user}
          onClose={() => setEditOpen(false)}
          onSaved={({ fullName }) => {
            setEditOpen(false)
            managed.reload()
            if (fullName && account?.id === managed.user.id) {
              setAccount({ ...account, fullName })
            }
          }}
        />
      ) : null}
      <AppDialog
        open={linkOpen}
        title={c.adminPasswordLinkTitle}
        closeLabel={c.aboutClose}
        onClose={() => setLinkOpen(false)}
      >
        <p className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
          {link
            ? formatTemplate(c.adminPasswordLinkBody, {
                email: link.email,
                date: formatTs(link.expiresAt),
              })
            : null}
        </p>
        <Input
          readOnly
          value={link?.url ?? ''}
          aria-label={c.adminPasswordLinkTitle}
          onFocus={e => e.target.select()}
        />
        <Button type="button" onClick={() => void copyLink()}>
          {copied ? c.copied : c.adminCopyLink}
        </Button>
      </AppDialog>
    </div>
  )
}
