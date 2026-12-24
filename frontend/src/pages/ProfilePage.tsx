import { useQuery } from "@tanstack/react-query"
import { CalendarDays, Mail, ShieldCheck, UserRound } from "lucide-react"
import { useNavigate } from "react-router-dom"
import AppShell from "../components/AppShell"
import { useApi } from "../hooks/useApi"
import { useAuth } from "../hooks/useAuth"

export default function ProfilePage() {
  const { user } = useAuth()
  const { request } = useApi()
  const navigate = useNavigate()
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const response = await request("/users/me")
      if (!response.user) throw new Error("Profile response was not in the expected format.")
      return response.user
    },
  })

  const account = profile ?? user
  const joined = account?.createdAt ? new Date(account.createdAt) : null
  const readableJoinDate =
    joined && !Number.isNaN(joined.valueOf())
      ? joined.toLocaleDateString(undefined, { month: "long", year: "numeric" })
      : "Not available"

  return (
    <AppShell
      activeSection="profile"
      onSectionChange={(section) => navigate(`/notes?section=${encodeURIComponent(section)}`)}
      searchTerm=""
      onSearchChange={() => undefined}
      tags={[]}
      onCreateNote={() => navigate("/notes/new")}
      showSearch={false}
    >
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <header className="mb-8">
          <p className="text-sm font-medium text-accent">Account</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">Profile</h1>
          <p className="mt-2 text-sm text-muted">Your account information and workspace preferences.</p>
        </header>

        {error && (
          <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Could not refresh your profile. Showing saved account details where available.
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
          <div className="flex flex-col gap-5 border-b border-line bg-surface-muted/60 p-5 sm:flex-row sm:items-center sm:p-7">
            {account?.profileImage ? (
              <img src={account.profileImage} alt="" className="size-16 rounded-2xl object-cover" />
            ) : (
              <div className="grid size-16 place-items-center rounded-2xl bg-accent-soft text-accent">
                <UserRound size={28} />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold text-ink">{account?.username || "Your account"}</h2>
              <p className="mt-1 truncate text-sm text-muted">{account?.email || "Email unavailable"}</p>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted sm:ml-auto">
              <ShieldCheck size={14} />
              Protected account
            </span>
          </div>

          <div className="grid gap-px bg-line sm:grid-cols-2">
            <div className="flex items-start gap-3 bg-surface p-5 sm:p-6">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <UserRound size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">Username</p>
                <p className="mt-1 truncate text-sm font-medium text-ink">{account?.username || "Not available"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-surface p-5 sm:p-6">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <Mail size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">Email address</p>
                <p className="mt-1 truncate text-sm font-medium text-ink">{account?.email || "Not available"}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-surface p-5 sm:p-6">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <CalendarDays size={17} />
              </span>
              <div>
                <p className="text-xs font-medium text-muted">Member since</p>
                <p className="mt-1 text-sm font-medium text-ink">{isLoading ? "Loading…" : readableJoinDate}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-surface p-5 sm:p-6">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <ShieldCheck size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">Account ID</p>
                <p className="mt-1 truncate font-mono text-xs text-ink">{account?._id || "Not available"}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink">Appearance</h2>
          <p className="mt-1 text-sm text-muted">
            Choose light or dark mode from the sidebar. Your preference syncs with your account.
          </p>
        </section>
      </div>
    </AppShell>
  )
}
