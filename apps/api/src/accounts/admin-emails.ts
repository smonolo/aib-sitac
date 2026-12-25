import type { UserRow } from '../db/index'

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map(normalizeEmail)
    .filter(Boolean)
}

export function isAdmin(
  user: Pick<UserRow, 'email' | 'emailVerifiedAt'>
): boolean {
  return user.emailVerifiedAt !== null && adminEmails().includes(user.email)
}
