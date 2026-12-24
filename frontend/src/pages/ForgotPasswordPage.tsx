import { Link } from "react-router-dom"
import { ArrowLeft, MailQuestion } from "lucide-react"

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-8">
      <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-7 text-center shadow-lg sm:p-9">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
          <MailQuestion size={22} />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-ink">Password reset isn’t available yet</h1>
        <p className="mb-6 mt-3 text-sm leading-6 text-muted">
          This application does not have a password-reset service configured. No reset email has been sent.
        </p>
        <Link to="/login" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
          <ArrowLeft size={15} /> Return to sign in
        </Link>
      </section>
    </main>
  )
}
