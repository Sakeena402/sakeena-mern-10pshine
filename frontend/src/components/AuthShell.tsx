import type { ReactNode } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { FileText } from "lucide-react"

interface AuthShellProps {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
  footer: ReactNode
}

export default function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  const reducedMotion = useReducedMotion()

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-8 sm:px-6">
      <motion.section
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="grid w-full max-w-[1040px] overflow-hidden rounded-[26px] border border-line bg-surface shadow-[0_24px_80px_rgba(27,30,45,0.08)] md:min-h-[620px] md:grid-cols-[0.88fr_1.12fr]"
      >
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-accent p-10 text-white md:flex lg:p-12">
          <div className="absolute -right-20 -top-20 size-72 rounded-full border border-white/15" />
          <div className="absolute -bottom-28 -left-20 size-80 rounded-full border border-white/10" />
          <div className="relative z-10 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-white/15">
              <FileText size={20} />
            </span>
            <span className="text-sm font-semibold tracking-wide">Notepad</span>
          </div>
          <div className="relative z-10 max-w-sm py-12">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
              A calmer workspace
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight">
              Make room for your best thinking.
            </h1>
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/75">
              Keep your notes, plans, and half-formed ideas close at hand.
            </p>
          </div>
          <p className="relative z-10 text-xs text-white/60">A thoughtful place to capture what matters.</p>
        </aside>

        <div className="flex flex-col justify-center px-6 py-10 sm:px-10 md:px-12 lg:px-16">
          <div className="mb-8 md:hidden">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <span className="grid size-8 place-items-center rounded-lg bg-accent text-white">
                <FileText size={16} />
              </span>
              Notepad
            </div>
          </div>
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-accent">{eyebrow}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
          </div>
          {children}
          <div className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">{footer}</div>
        </div>
      </motion.section>
    </main>
  )
}
