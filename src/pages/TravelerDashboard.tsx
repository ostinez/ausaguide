import { useEffect, useState, useCallback, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  Calendar,
  BookOpen,
  Compass,
  ArrowRight,
  MapPin,
  Clock,
  CheckCircle2,
  Newspaper,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { SkeletonDashboard } from "@/components/ui/Skeleton"
import { cn } from "@/lib/utils"

interface TravelerBookingRow {
  id: string
  status: string
  total_price: number | null
  booking_date?: string | null
  booking_time?: string | null
  created_at?: string | null
  tour?: {
    id?: string
    title?: string | null
    location_name?: string | null
  } | null
}

function getStatusBadge(status: string) {
  switch (status) {
    case "confirmed":
      return {
        label: "Confirmed",
        classes: "bg-[#0D6F73]/10 text-[#0D6F73]",
      }
    case "completed":
      return {
        label: "Completed",
        classes: "bg-emerald-100 text-emerald-700",
      }
    default:
      return {
        label: "Pending",
        classes: "bg-amber-100 text-amber-700",
      }
  }
}

export default function TravelerDashboard() {
  const navigate = useNavigate()
  const userId = localStorage.getItem("user_id")

  const [fullName, setFullName] = useState<string>(
    () => localStorage.getItem("user_name") || "Explorer"
  )
  const [bookings, setBookings] = useState<TravelerBookingRow[]>([])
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
          .select("full_name")
          .eq("id", userId)
          .maybeSingle(),
        supabase
          .from("bookings")
          .select("id, status, total_price, booking_date, booking_time, created_at, tour:tours(id, title, location_name)")
          .eq("guest_id", userId)
          .order("created_at", { ascending: false }),
      ])

      if (profileRes.data?.full_name) {
        setFullName(profileRes.data.full_name)
      }

      if (bookingsRes.error) throw bookingsRes.error
      setBookings((bookingsRes.data as unknown as TravelerBookingRow[]) ?? [])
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

  const upcomingTours = useMemo(
    () =>
      bookings.filter(
        (b) => b.status === "confirmed" || b.status === "pending"
      ),
    [bookings]
  )

  const recentBookings = useMemo(() => bookings.slice(0, 6), [bookings])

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
        <p className="text-lg font-bold text-slate-900">{error}</p>
        <Button
          onClick={() => navigate("/auth")}
          className="min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold"
        >
          Go to Log In
        </Button>
      </div>
    )
  }

  const firstName = fullName.split(" ")[0] || "Explorer"

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Your upcoming Kenyan tours, recent bookings, and community links.
          </p>
        </div>

        <Link to="/tours" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold">
            <Compass className="size-4 mr-2" />
            Explore Tours
          </Button>
        </Link>
      </div>

      {/* Quick Links to Feed & Journal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          to="/feed"
          className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 hover:border-[#0D6F73]/40 transition-colors flex items-center justify-between gap-4 min-h-[48px]"
        >
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center shrink-0">
              <Newspaper className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Community Feed</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Read traveler stories &amp; trip budget breakdowns
              </p>
            </div>
          </div>
          <ArrowRight className="size-5 text-slate-400 shrink-0" />
        </Link>

        <Link
          to="/journal"
          className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 hover:border-[#F4A261]/60 transition-colors flex items-center justify-between gap-4 min-h-[48px]"
        >
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-2xl bg-[#F4A261]/15 text-[#d97d34] flex items-center justify-center shrink-0">
              <BookOpen className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">My Travel Journal</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Open your saved stories &amp; chapters
              </p>
            </div>
          </div>
          <ArrowRight className="size-5 text-slate-400 shrink-0" />
        </Link>
      </div>

      {/* Upcoming Tours */}
      <section className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Upcoming Tours</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Scheduled experiences awaiting or confirmed for your trip
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] text-xs font-bold">
            {upcomingTours.length} upcoming
          </span>
        </div>

        {upcomingTours.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center mx-auto">
              <Calendar className="size-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900">No upcoming tours</p>
            <p className="text-xs text-slate-600">
              Browse local experiences to book your next adventure.
            </p>
            <Link
              to="/tours"
              className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 text-xs font-bold transition-colors"
            >
              Browse Tours
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingTours.map((b) => {
              const badge = getStatusBadge(b.status)
              return (
                <Link
                  key={b.id}
                  to={`/confirmation/${b.id}`}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl bg-[#FAF9F6] border border-slate-200/70 hover:border-[#0D6F73]/40 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {b.tour?.title || "AusaGuide Experience"}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      {b.tour?.location_name && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5 text-[#0D6F73]" />
                          {b.tour.location_name}
                        </span>
                      )}
                      {b.booking_date && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5 text-[#0D6F73]" />
                          {new Date(b.booking_date).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                          {b.booking_time ? ` @ ${b.booking_time}` : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "self-start sm:self-center px-3 py-1 rounded-full text-xs font-bold shrink-0",
                      badge.classes
                    )}
                  >
                    {badge.label}
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* Recent Bookings */}
      <section className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent Bookings</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Status history across your pending, confirmed, and completed tours
            </p>
          </div>
          <Link
            to="/my-tours"
            className="min-h-[48px] inline-flex items-center gap-1 text-xs font-bold text-[#0D6F73] hover:underline"
          >
            <span>View all</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {recentBookings.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-600">
            No bookings recorded yet.
          </div>
        ) : (
          <div className="space-y-3">
            {recentBookings.map((b) => {
              const badge = getStatusBadge(b.status)
              return (
                <Link
                  key={b.id}
                  to={`/confirmation/${b.id}`}
                  className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#FAF9F6] border border-slate-200/70 hover:border-[#0D6F73]/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-10 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {b.tour?.title || "AusaGuide Tour"}
                      </p>
                      <p className="text-xs text-slate-600">
                        KSh {(b.total_price ?? 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-3 py-1 rounded-full text-xs font-bold shrink-0",
                      badge.classes
                    )}
                  >
                    {badge.label}
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
