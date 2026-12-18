"use client"

import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { cn } from "@/lib/utils"

const Menu = MenuPrimitive.Root

function MenuTrigger(props: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="menu-trigger" {...props} />
}

function MenuContent({ className, positionerProps, ...props }: MenuPrimitive.Popup.Props & { positionerProps?: MenuPrimitive.Positioner.Props }) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner align="start" sideOffset={4} collisionPadding={8} {...positionerProps} className={cn("isolate z-50", positionerProps?.className)}>
        <MenuPrimitive.Popup
          data-slot="menu-content"
          className={cn("max-h-(--available-height) min-w-32 max-w-(--available-width) overflow-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none", className)}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

const itemClass = "flex min-w-0 cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm whitespace-normal wrap-anywhere outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0"

type MenuItemProps = (MenuPrimitive.Item.Props & { href?: never }) | (MenuPrimitive.LinkItem.Props & { href: string })

function MenuItem(props: MenuItemProps) {
  if (props.href !== undefined) {
    const { className, ...link } = props
    return <MenuPrimitive.LinkItem data-slot="menu-item" closeOnClick className={cn(itemClass, className)} {...link} />
  }
  const { className, ...item } = props
  return <MenuPrimitive.Item data-slot="menu-item" className={cn(itemClass, "data-disabled:pointer-events-none data-disabled:opacity-50", className)} {...item} />
}

export { Menu, MenuTrigger, MenuContent, MenuItem }
