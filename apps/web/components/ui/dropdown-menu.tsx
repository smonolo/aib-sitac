'use client'

import { Menu } from '@base-ui/react/menu'
import { AppIcon } from '@/components/icons/app-icon'
import { cn } from '@/lib/utils'

const ITEM_CLASS =
  'relative flex min-h-11 w-full cursor-pointer touch-manipulation items-center gap-2 rounded-aib-sm px-2.5 text-left text-[0.8125rem] font-medium outline-none select-none data-highlighted:bg-aib-surface-muted data-disabled:pointer-events-none data-disabled:opacity-40 dark:data-highlighted:bg-aib-surface-muted-dark'

export const DropdownMenu = Menu.Root
export const DropdownMenuGroup = Menu.Group
export const DropdownMenuRadioGroup = Menu.RadioGroup

export function DropdownMenuTrigger({
  className,
  children,
  ...props
}: Menu.Trigger.Props) {
  return (
    <Menu.Trigger
      className={cn(
        'group/trigger inline-flex min-h-9 min-w-9 shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-aib-sm px-1.5 text-[0.875rem] font-semibold whitespace-nowrap text-aib-muted transition-colors hover:text-aib-fg data-popup-open:text-aib-fg sm:gap-1.5 sm:px-2.5 dark:text-aib-muted-dark dark:hover:text-aib-fg-inverse dark:data-popup-open:text-aib-fg-inverse pointer-coarse:min-h-11 pointer-coarse:min-w-11',
        className
      )}
      {...props}
    >
      {children}
      <AppIcon
        name="expand"
        size={14}
        strokeWidth={2}
        className="transition-transform duration-200 group-data-popup-open/trigger:rotate-180"
      />
    </Menu.Trigger>
  )
}

export function DropdownMenuContent({ className, ...props }: Menu.Popup.Props) {
  return (
    <Menu.Portal>
      <Menu.Positioner
        className="isolate z-50 outline-none"
        align="end"
        sideOffset={8}
        collisionPadding={12}
      >
        <Menu.Popup
          className={cn(
            'max-h-(--available-height) max-w-[min(calc(100vw-1.5rem),20rem)] min-w-40 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-aib border border-aib-border bg-aib-surface p-1 text-aib-fg transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 dark:border-aib-border-dark dark:bg-aib-surface-dark dark:text-aib-fg-inverse',
            className
          )}
          {...props}
        />
      </Menu.Positioner>
    </Menu.Portal>
  )
}

export function DropdownMenuLabel({
  className,
  ...props
}: Menu.GroupLabel.Props) {
  return (
    <Menu.GroupLabel
      className={cn(
        'px-2.5 py-2 text-[0.8125rem] text-aib-muted dark:text-aib-muted-dark',
        className
      )}
      {...props}
    />
  )
}

export function DropdownMenuItem({ className, ...props }: Menu.Item.Props) {
  return <Menu.Item className={cn(ITEM_CLASS, className)} {...props} />
}

export function DropdownMenuLinkItem({
  className,
  ...props
}: Menu.LinkItem.Props) {
  return (
    <Menu.LinkItem
      closeOnClick
      className={cn(ITEM_CLASS, className)}
      {...props}
    />
  )
}

export function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: Menu.RadioItem.Props) {
  return (
    <Menu.RadioItem
      closeOnClick
      className={cn(ITEM_CLASS, 'pr-8', className)}
      {...props}
    >
      {children}
      <Menu.RadioItemIndicator className="absolute right-2.5">
        <AppIcon name="check" size={16} strokeWidth={2} />
      </Menu.RadioItemIndicator>
    </Menu.RadioItem>
  )
}

export function DropdownMenuSeparator() {
  return (
    <Menu.Separator className="mx-1 my-1 h-px bg-aib-border dark:bg-aib-border-dark" />
  )
}
