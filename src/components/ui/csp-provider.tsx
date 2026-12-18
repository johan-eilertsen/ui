"use client"

import { CSPProvider as CSPProviderPrimitive } from "@base-ui/react/csp-provider"
import type { PropsWithChildren } from "react"

function CSPProvider({ children }: PropsWithChildren) {
  return <CSPProviderPrimitive disableStyleElements>{children}</CSPProviderPrimitive>
}

export { CSPProvider }
