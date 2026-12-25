import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-aib-sm border border-transparent font-semibold whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:min-h-11 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default:
          'bg-aib-fg text-aib-fg-inverse hover:bg-aib-track-active dark:bg-aib-fg-inverse dark:text-aib-fg dark:hover:bg-aib-border-strong',
        secondary:
          'bg-aib-surface-muted text-aib-fg hover:bg-aib-border-strong dark:bg-aib-surface-muted-dark dark:text-aib-fg-inverse dark:hover:bg-aib-track-active',
        quiet:
          'justify-start bg-transparent text-aib-track-idle hover:bg-aib-surface-muted hover:text-aib-fg dark:text-aib-track-idle-dark dark:hover:bg-aib-surface-muted-dark dark:hover:text-aib-fg-inverse',
        destructive: 'bg-aib-brand text-aib-fg-inverse hover:bg-aib-brand/85',
      },
      size: {
        default: 'min-h-10 px-4 text-[0.875rem]',
        sm: 'min-h-9 px-3 text-[0.8125rem]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
