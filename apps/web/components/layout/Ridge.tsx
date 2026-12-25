import {
  PROFILE_GROUND,
  PROFILE_RIDGE,
  PROFILE_SUMMIT,
  PROFILE_VIEW_BOX,
} from '@/lib/brand/profile'

export function Ridge() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-full -mb-px h-10 sm:h-20"
    >
      <svg
        viewBox={PROFILE_VIEW_BOX}
        preserveAspectRatio="none"
        className="size-full fill-aib-canvas-inverse"
      >
        <path d={PROFILE_GROUND} />
        <path
          d={PROFILE_RIDGE}
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-aib-border-strong-dark"
        />
      </svg>
      <svg
        viewBox="0 0 16 16"
        className="absolute bottom-full mb-1.5 size-4 -translate-x-1/2 fill-none stroke-aib-brand stroke-[1.5]"
        style={{ left: `${PROFILE_SUMMIT * 100}%` }}
      >
        <path d="M8 2L14.5 13.5H1.5Z" strokeLinejoin="round" />
        <circle
          cx={8}
          cy={9.5}
          r={1.25}
          className="fill-aib-brand stroke-none"
        />
      </svg>
    </div>
  )
}
