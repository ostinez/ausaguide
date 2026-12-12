import { useEffect, useState, useCallback, useMemo, lazy, Suspense } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  ChevronDown,
  ChevronUp,
  MapPin,
  Sparkles,
  Wallet,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import type { Booking } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Skeleton, SkeletonDashboard } from "@/components/ui/Skeleton"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const TravelerCharts = lazy(() => import("@/components/dashboard/TravelerCharts"))

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

const QUICK_ACTIONS = [
  { label: "My Tours", icon: Briefcase, to: "/my-tours" },
  { label: "Financials", icon: Wallet, to: "/financials" },
  { label: "Feed", icon: Sparkles, to: "/feed" },
  { label: "Journal", icon: BookOpen, to: "/journal" },
] as const

const CACHE_BOOKINGS_KEY = "ausaguide_cached_bookings"
const CACHE_SPENT_KEY = "ausaguide_cached_total_spent"

function readCachedBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(CACHE_BOOKINGS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readCachedTotalSpent(): number | null {
  try {
    const raw = localStorage.getItem(CACHE_SPENT_KEY)
    if (raw === null) return null
    const num = Number(raw)
    return Number.isFinite(num) ? num : null
  } catch {
    return null
  }
}

export default function TravelerDashboard() {
  const navigate = useNavigate()

  const [fullName, setFullName] = useState<string>(
    () => localStorage.getItem("user_name") || "Explorer"
  )
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [bookings, setBookings] = useState<Booking[]>(readCachedBookings)
  const [cachedSpent, setCachedSpent] = useState<number | null>(readCachedTotalSpent)
  const [wishlistCount, setWishlistCount] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(() => {
    const hasBookings = localStorage.getItem(CACHE_BOOKINGS_KEY) !== null
    const hasSpent = localStorage.getItem(CACHE_SPENT_KEY) !== null
    return !(hasBookings || hasSpent)
  })
  const [error, setError] = useState<string | null>(null)
  const [analyticsOpen, setAnalyticsOpen] = useState(false)
  const [pendingBookingId, setPendingBookingId] = useState<string | null>(() =>
    localStorage.getItem("pending_booking_id")
  )
  const [checkingPayment, setCheckingPayment] = useState(false)

  const handleCheckPendingPayment = async () => {
    if (!pendingBookingId || checkingPayment) return
    setCheckingPayment(true)
    try {
      const { data, error: queryErr } = await supabase
        .from("bookings")
        .select("status, payment_status")
        .eq("id", pendingBookingId)
        .maybeSingle()

      if (queryErr) throw queryErr

      if (data?.payment_status === "paid" || data?.status === "confirmed") {
        localStorage.removeItem("pending_booking_id")
        setPendingBookingId(null)
        toast.success("Payment confirmed! Redirecting to your tours.")
        navigate("/my-tours")
      } else if (!data || data.status === "failed" || data.status === "cancelled") {
        localStorage.removeItem("pending_booking_id")
        setPendingBookingId(null)
        toast.error("This M-Pesa payment did not complete. Please try booking again.")
      } else {
        toast.info("Payment still pending. Please enter your M-Pesa PIN.")
      }
    } catch (err: any) {
      console.error("[TravelerDashboard] Pending payment check error:", err)
      toast.error(err?.message || "Could not check payment status.")
    } finally {
      setCheckingPayment(false)
    }
  }

  const loadData = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const activeUserId = user?.id
      if (!activeUserId) {
        setError("Please log in to view your dashboard.")
        setLoading(false)
        return
      }
      localStorage.setItem("user_id", activeUserId)
      console.log("FETCHING DATA FOR USER ID:", activeUserId)

      const [profileRes, bookingsRes, wishlistsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name, avatar_url")
          .eq("id", activeUserId)
          .maybeSingle(),
        supabase
          .from("bookings")
          .select("id, status, total_price, booking_date, created_at, tour:tours(id, title, images)")
          .eq("guest_id", activeUserId)
          .order("created_at", { ascending: false }),
        supabase
          .from("wishlists")
          .select("id")
          .eq("user_id", activeUserId),
      ])

      const profileData = profileRes.data
      const bookingsData = bookingsRes.data
      console.log("FETCHED BOOKINGS:", bookingsData)
      console.log("FETCHED PROFILE:", profileData)

      if (profileData) {
        if (profileData.full_name) {
          setFullName(profileData.full_name)
          try {
            localStorage.setItem("user_name", profileData.full_name)
          } catch {}
        }
        if (profileData.avatar_url) setAvatarUrl(profileData.avatar_url)
      }

      if (bookingsRes.error) throw bookingsRes.error
      const freshBookings = (bookingsData as unknown as Booking[]) ?? []
      setBookings(freshBookings)

      const freshSpent = freshBookings
        .filter((b) => b.status === "completed" || b.status === "confirmed")
        .reduce((sum, b) => sum + (b.total_price ?? 0), 0)
      setCachedSpent(freshSpent)

      try {
        localStorage.setItem(CACHE_BOOKINGS_KEY, JSON.stringify(freshBookings.slice(0, 10)))
        localStorage.setItem(CACHE_SPENT_KEY, String(freshSpent))
      } catch {}

      if (!wishlistsRes.error && wishlistsRes.data) {
        setWishlistCount(wishlistsRes.data.length)
      }
    } catch (err: any) {
      console.error("[TravelerDashboard] load error:", err)
      setError(err?.message ?? "Failed to load dashboard data.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const firstName = useMemo(
    () => fullName.trim().split(/\s+/)[0] || "Explorer",
    [fullName]
  )

  const totalSpent = useMemo(() => {
    if (bookings.length > 0) {
      return bookings
        .filter((b) => b.status === "completed" || b.status === "confirmed")
        .reduce((sum, b) => sum + (b.total_price ?? 0), 0)
    }
    return cachedSpent ?? 0
  }, [bookings, cachedSpent])

  const recentBookings = useMemo(() => bookings.slice(0, 3), [bookings])

  if (loading) {
    return (
      <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 p-4 sm:p-6">
        <SkeletonDashboard role="traveler" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 flex flex-col items-center justify-center py-24 gap-4">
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
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-6 pb-20">
      {/* ── Pending M-Pesa Payment Recovery Banner ── */}
      {pendingBookingId && (
        <button
          type="button"
          onClick={handleCheckPendingPayment}
          disabled={checkingPayment}
          className="w-full text-left rounded-3xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-amber-100/80 dark:hover:bg-amber-950/60 transition-colors min-h-[48px]"
        >
          <span className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200">
            You have a pending M-Pesa payment. Click here to check status.
          </span>
          <span className="text-xs font-extrabold text-[#0D6F73] dark:text-teal-400 shrink-0">
            {checkingPayment ? "Checking..." : "Check Status →"}
          </span>
        </button>
      )}

      {/* ── Top Header: Greeting & Avatar ── */}
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            AusaGuide Wallet
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white truncate mt-0.5">
            Good morning, {firstName} 👋
          </h1>
        </div>

        <Link
          to="/settings"
          aria-label="Account settings"
          className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full shrink-0"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="size-12 rounded-full object-cover border-2 border-[#0D6F73]/25"
            />
          ) : (
            <div className="size-12 rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/20 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center text-sm font-black border border-[#0D6F73]/20">
              {getInitials(fullName)}
            </div>
          )}
        </Link>
      </header>

      {/* ── Hero Card: Total Spent (Deep Teal #0D6F73) ── */}
      <section className="bg-[#0D6F73] text-white rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">
              Total Spent
            </p>
            <p className="text-3xl sm:text-4xl font-black tabular-nums tracking-tight mt-2">
              KES {totalSpent.toLocaleString()}
            </p>
            <p className="text-xs font-medium text-white/80 mt-1">This Year</p>
          </div>
          <div className="size-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <Wallet className="size-6 text-[#F4A261]" />
          </div>
        </div>

        <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-3">
          <span className="text-xs text-white/80 font-medium">
            {bookings.length} booking{bookings.length === 1 ? "" : "s"}
            {wishlistCount > 0 ? ` · ${wishlistCount} saved` : ""}
          </span>
          <Link
            to="/financials"
            className="min-h-[48px] px-5 rounded-full bg-white text-[#0D6F73] hover:bg-slate-100 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-transform duration-200 active:scale-95 shrink-0"
          >
            <span>View Financials</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* ── Quick Actions Row (4 Circular Buttons) ── */}
      <section aria-label="Quick Actions" className="grid grid-cols-4 gap-3 sm:gap-4">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.to}
              to={action.to}
              className="flex flex-col items-center gap-2 group min-h-[48px] py-1 focus:outline-none"
            >
              <span className="size-14 min-h-[48px] min-w-[48px] rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-center text-[#0D6F73] dark:text-teal-400 group-hover:border-[#0D6F73]/50 group-hover:bg-[#0D6F73]/5 transition-all duration-200 group-active:scale-95">
                <Icon className="size-5" />
              </span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 text-center truncate max-w-full">
                {action.label}
              </span>
            </Link>
          )
        })}
      </section>

      {/* ── Recent Bookings List (3 Most Recent) ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
            Recent Bookings
          </h2>
          <Link
            to="/my-tours"
            className="min-h-[48px] inline-flex items-center text-xs font-bold text-[#0D6F73] dark:text-teal-400 hover:underline"
          >
            See all
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              No trips booked yet. Your next adventure is waiting!
            </p>
            <Link
              to="/tours"
              className="min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold inline-flex items-center justify-center transition-transform duration-200 active:scale-95"
            >
              Explore Tours
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentBookings.map((booking) => {
              const tourTitle = booking.tour?.title || "AusaGuide Experience"
              const tourImage = booking.tour?.images?.[0] || null
              const dateLabel = new Date(
                booking.booking_date || booking.created_at
              ).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
              const status = (booking.status || "pending").toLowerCase()
              const statusLabel =
                status === "confirmed"
                  ? "Confirmed"
                  : status === "completed"
                  ? "Completed"
                  : status === "cancelled" || status === "declined"
                  ? "Cancelled"
                  : "Pending"

              return (
                <Link
                  key={booking.id}
                  to={`/confirmation/${booking.id}`}
                  className="w-full text-left bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 min-h-[72px] flex items-center justify-between gap-3.5 hover:border-[#0D6F73]/40 transition-all duration-200 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {tourImage ? (
                      <img
                        src={tourImage}
                        alt={tourTitle}
                        className="size-12 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                      />
                    ) : (
                      <div className="size-12 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center shrink-0">
                        <MapPin className="size-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {tourTitle}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {dateLabel}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-1">
                    <p className="text-sm font-black tabular-nums text-slate-900 dark:text-white">
                      KES {(booking.total_price ?? 0).toLocaleString()}
                    </p>
                    <span
                      className={cn(
                        "inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                        status === "confirmed" || status === "completed"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : status === "cancelled"
                          ? "bg-rose-500/10 text-rose-700 dark:text-rose-400"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                      )}
                    >
                      {statusLabel}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* ── Collapsible View Analytics Section (Hidden by Default) ── */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setAnalyticsOpen((prev) => !prev)}
          className="w-full min-h-[56px] px-6 py-4 flex items-center justify-between text-left cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
        >
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              View Analytics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Trip trends &amp; spending breakdown charts
            </p>
          </div>
          {analyticsOpen ? (
            <ChevronUp className="size-5 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="size-5 text-slate-500 shrink-0" />
          )}
        </button>

        {analyticsOpen && (
          <div className="px-4 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800">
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
          </div>
        )}
      </section>
    </div>
  )
}
