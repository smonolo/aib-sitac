import { MARK_VIEW_BOX, OPENAIB_MARK_PATH } from '@/lib/brand/mark'

export function OpenAibLogo() {
  return (
    <span className="inline-flex items-center gap-[0.36em] text-[1.75rem] leading-none tracking-[-0.04em]">
      <svg
        viewBox={MARK_VIEW_BOX}
        fill="currentColor"
        className="h-[1.05em] w-auto shrink-0"
        aria-hidden
      >
        <path d={OPENAIB_MARK_PATH} />
      </svg>
      <span>
        Open<span className="font-bold">AIB</span>
      </span>
    </span>
  )
}
