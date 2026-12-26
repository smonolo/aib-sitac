export function visiblePages(page: number, total: number): (number | null)[] {
  const pages = [...new Set([1, page - 1, page, page + 1, total])]
    .filter(value => value >= 1 && value <= total)
    .sort((a, b) => a - b)
  return pages.flatMap((value, index) => {
    const gap = value - (pages[index - 1] ?? 0)
    if (gap === 1) return [value]
    return gap === 2 ? [value - 1, value] : [null, value]
  })
}
