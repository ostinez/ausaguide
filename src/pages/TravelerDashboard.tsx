import { useEffect, useState, useCallback, useMemo, lazy, Suspense } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  Calendar,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Wallet,
} from "lucide-react"
import { StatCard } from "@/components/dashboard/StatCard"
import { supabase } from "@/lib/supabase"
import type { Booking } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Skeleton, SkeletonDashboard } from "@/components/ui/Skeleton"

const TravelerCharts = lazy(() => import("@/components/dashboard/TravelerCharts"))

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

export default function TravelerDashboard() {
  const navigate = useNavigate()
  const userId = localStorage.getItem("user_id")

  const [fullName, setFullName] = useState<string>(
    () => localStorage.getItem("user_name") || "Explorer"
  )
  const [email, setEmail] = useState<string>("")
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!userId) {
      setError("Please log in to view your dashboard.")
      setLoading(false)
      return
    }

    try {
      const [profileRes, bookingsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name, email, avatar_url")
          .eq("id", userId)
          .maybeSingle(),
        supabase
          .from("bookings")
          .select("id, status, total_price")
          .eq("guest_id", userId),
      ])

      if (profileRes.data) {
        if (profileRes.data.full_name) setFullName(profileRes.data.full_name)
        if (profileRes.data.email) setEmail(profileRes.data.email)
        if (profileRes.data.avatar_url) setAvatarUrl(profileRes.data.avatar_url)
      }

      if (bookingsRes.error) throw bookingsRes.error
      setBookings((bookingsRes.data as unknown as Booking[]) ?? [])
    } catch (err: any) {
      console.error("[TravelerDashboard] load error:", err)
      setError(err?.message ?? "Failed to load dashboard data.")
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const upcomingTrips = useMemo(
    () => bookings.filter((b) => b.status === "confirmed" || b.status === "pending").length,
    [bookings]
  )
  const completedTours = useMemo(
    () => bookings.filter((b) => b.status === "completed").length,
    [bookings]
  )
  const totalSpent = useMemo(
    () =>
      bookings
        .filter((b) => b.status === "completed" || b.status === "confirmed")
        .reduce((sum, b) => sum + (b.total_price ?? 0), 0),
    [bookings]
  )

  if (loading) {
    return (
      <div className="p-4 sm:p-6">
        <SkeletonDashboard role="traveler" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-lg font-bold text-slate-900 dark:text-white">{error}</p>
        <Button
          onClick={() => navigate("/auth")}
          className="min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold"
        >
          Go to Log In
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-16">
      {/* ── Top Header: Profile Card ── */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="size-16 rounded-full object-cover border-2 border-[#0D6F73]/20 shrink-0"
            />
          ) : (
            <div className="size-16 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center text-lg font-black shrink-0">
              {getInitials(fullName)}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white truncate">
              {fullName}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {email || "traveler@ausaguide.com"}
            </p>
          </div>
        </div>
      </div>

      {/* ── Stats Row (3 Clickable Cards) ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/financials"
          className="block rounded-3xl cursor-pointer hover:-translate-y-0.5 transition-transform focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/40"
        >
          <StatCard
            icon={Wallet}
            label="Total Spent (KES)"
            value={`KSh ${totalSpent.toLocaleString()}`}
            subtitle="Verified bookings"
          />
        </Link>
        <Link
          to="/my-tours"
          className="block rounded-3xl cursor-pointer hover:-translate-y-0.5 transition-transform focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/40"
        >
          <StatCard
            icon={Calendar}
            label="Upcoming Trips"
            value={upcomingTrips.toString()}
            subtitle="Pending & confirmed"
          />
        </Link>
        <Link
          to="/my-tours"
          className="block rounded-3xl cursor-pointer hover:-translate-y-0.5 transition-transform focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/40"
        >
          <StatCard
            icon={CheckCircle2}
            label="Completed"
            value={completedTours.toString()}
            accent
            subtitle="Experiences finished"
          />
        </Link>
      </div>

      {/* ── Middle Row (2 Columns) ── */}
      {/* ── Charts Row (Lazy-loaded Recharts) ── */}
      <Suspense
        fallback={
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="lg:col-span-2 h-80 rounded-3xl" />
            <Skeleton className="lg:col-span-1 h-80 rounded-3xl" />
          </div>
        }
      >
        <TravelerCharts />
      </Suspense>

      {/* ── Bottom Banner: VALUE SAVED WITH AUSAGUIDE ── */}
      <div className="bg-[#0D6F73] text-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="size-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="size-6 text-[#F4A261]" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">
              VALUE SAVED WITH AUSAGUIDE
            </p>
            <p className="text-2xl sm:text-3xl font-black text-white mt-1">
              KSh 37,000
            </p>
            <p className="text-xs text-white/80 mt-0.5">
              Live destination checks prevented costly tourist traps &amp; surprises.
            </p>
          </div>
        </div>

        <Link to="/financials" className="w-full sm:w-auto shrink-0">
          <Button className="w-full sm:w-auto min-h-[48px] px-6 rounded-full bg-white text-[#0D6F73] hover:bg-slate-100 font-bold active:scale-95 transition-transform">
            <span>See Breakdown</span>
            <ArrowRight className="size-4 ml-1.5" />
          </Button>
        </Link>
      </div>
    </div>
  )
}
