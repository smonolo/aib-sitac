import { MARK_PATH, MARK_VIEW_BOX } from '@/lib/brand/mark'
import { cn } from '@/lib/utils'

type Props = {
  size: 'home' | 'sidebar'
}

export function BrandTitle({ size }: Props) {
  const home = size === 'home'
  return (
    <span
      className={cn(
        'flex items-center text-aib-fg dark:text-aib-fg-inverse',
        home ? 'gap-2.5' : 'gap-2'
      )}
    >
      <svg
        viewBox={MARK_VIEW_BOX}
        fill="currentColor"
        className={cn('w-auto shrink-0', home ? 'h-6' : 'h-5')}
        aria-hidden
      >
        <path fillRule="evenodd" d={MARK_PATH} />
      </svg>
      <span
        className={cn(
          'font-bold tracking-[-0.4px]',
          home ? 'text-[28px]' : 'text-[20px]'
        )}
      >
        SITAC
      </span>
    </span>
  )
}
