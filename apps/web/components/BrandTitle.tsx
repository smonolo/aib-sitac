import { MARK_PATH, MARK_VIEW_BOX } from '@/lib/brand/mark'

export function BrandTitle() {
  return (
    <span className="flex items-center gap-2 text-aib-fg dark:text-aib-fg-inverse">
      <svg
        viewBox={MARK_VIEW_BOX}
        fill="currentColor"
        className="h-4.5 w-auto shrink-0"
        aria-hidden
      >
        <path d={MARK_PATH} />
      </svg>
      <span className="text-[1.25rem] font-bold tracking-[-0.02em]">SITAC</span>
    </span>
  )
}
