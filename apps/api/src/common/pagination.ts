import type { Page } from '@aib-sitac/core'

export function pageWindow(
  total: number,
  requested: { page?: number; pageSize?: number }
): Omit<Page<never>, 'items'> & { offset: number } {
  const pageSize = requested.pageSize ?? 10
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(requested.page ?? 1, totalPages)
  return { page, pageSize, total, totalPages, offset: (page - 1) * pageSize }
}

export function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, '\\$&')}%`
}
