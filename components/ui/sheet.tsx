import * as React from "react"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"

interface SheetContextValue {
  open: boolean
  setOpen: (v: boolean) => void
}
const SheetContext = React.createContext<SheetContextValue>({ open: false, setOpen: () => {} })

function Sheet({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  return (
    <SheetContext.Provider value={{ open, setOpen }}>
      {children}
    </SheetContext.Provider>
  )
}

function SheetTrigger({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { setOpen } = React.useContext(SheetContext)
  return (
    <button className={className} onClick={() => setOpen(true)} {...props}>
      {children}
    </button>
  )
}

function SheetContent({ children, className, dir }: { children: React.ReactNode; className?: string; dir?: string }) {
  const { open, setOpen } = React.useContext(SheetContext)
  const [ready, setReady] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)))
    } else {
      setReady(false)
    }
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [open, setOpen])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay */}
      <div
        className={cn(
          "fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300",
          ready ? "opacity-100" : "opacity-0"
        )}
        onClick={() => setOpen(false)}
      />
      {/* Content */}
      <div
        className={cn(
          "fixed left-1/2 top-1/2 z-50 w-full max-w-2xl -translate-x-1/2 -translate-y-1/2",
          "max-h-[85dvh] overflow-hidden rounded-xl border border-border bg-surface shadow-elevation-3",
          "transition-all duration-300",
          ready ? "opacity-100 scale-100" : "opacity-0 scale-95",
          className
        )}
        dir={dir}
      >
        <button
          onClick={() => setOpen(false)}
          className="absolute left-3 top-3 z-10 grid h-7 w-7 place-items-center rounded-lg bg-surface-2/80 text-muted hover:text-ink hover:bg-surface-2 transition-colors backdrop-blur-sm cursor-pointer"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>
  )
}

export { Sheet, SheetTrigger, SheetContent }
