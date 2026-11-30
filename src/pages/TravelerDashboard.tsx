import { useEffect, useState, useCallback } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Calendar, TrendingUp, Clock, Heart, ArrowRight, MapPin } from "lucide-react"
import { StatCard } from "@/components/dashboard/StatCard"
import { BookingRow } from "@/components/dashboard/BookingRow"
import { supabase } from "@/lib/supabase"
import type { Booking } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { SkeletonDashboard } from "@/components/ui/Skeleton"

// ─── Fallback wishlist items (shown when Supabase table is empty) ──────────────
const FALLBACK_WISHLIST = [
  {
    id: "fallback-1",
    title: "Nairobi National Park Safari",
    price: 4500,
    image_url:
      "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=600&q=80",
  },
  {
    id: "fallback-2",
    title: "Maasai Mara Sunrise Walk",
    price: 7800,
    image_url:
      "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=600&q=80",
  },
  {
    id: "fallback-3",
    title: "Diani Beach Snorkelling",
    price: 3200,
    image_url:
      "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=600&q=80",
  },
]

// ─── Types ─────────────────────────────────────────────────────────────────────
interface WishlistItem {
  id: string
  title: string
  price: number
  image_url: string
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function TravelerDashboard() {
  const navigate = useNavigate()
  const userId = localStorage.getItem("user_id")
  const userName = localStorage.getItem("user_name") || "there"

  const [bookings, setBookings] = useState<Booking[]>([])
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())

  // ── Fetch data ───────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    if (!userId) {
      setError("Please log in to view your dashboard.")
      setLoading(false)
      return
    }

    try {
      // Bookings
      const { data: bookingData, error: bookingError } = await supabase
        .from("bookings")
        .select("*, tour:tours(id, title, cover_image_url, location)")
        .eq("guest_id", userId)
        .order("created_at", { ascending: false })

      if (bookingError) throw bookingError
      setBookings((bookingData as unknown as Booking[]) ?? [])

      // Wishlist — try joining the tours table for image + price
      const { data: wishData } = await supabase
        .from("wishlists")
        .select("id, tour:tours(id, title, price, cover_image_url)")
        .eq("user_id", userId)
        .limit(6)

      if (wishData && wishData.length > 0) {
        const mapped: WishlistItem[] = wishData
          .filter((w: any) => w.tour)
          .map((w: any) => ({
            id: w.tour.id,
            title: w.tour.title ?? "Experience",
            price: w.tour.price ?? 0,
            image_url:
              w.tour.cover_image_url ??
              "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=600&q=80",
          }))
        setWishlist(mapped.length > 0 ? mapped : FALLBACK_WISHLIST)
        setSavedIds(new Set(mapped.map((m) => m.id)))
      } else {
        setWishlist(FALLBACK_WISHLIST)
      }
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

  // ── Derived stats ────────────────────────────────────────────────────────────
  const upcomingTrips = bookings.filter(
    (b) => b.status === "confirmed" || b.status === "pending"
  )
  const completedTours = bookings.filter((b) => b.status === "completed")
  const totalSpent = bookings
    .filter((b) => b.status === "completed" || b.status === "confirmed")
    .reduce((sum, b) => sum + (b.total_price ?? 0), 0)

  const handleChat = (b: Booking) => navigate(`/messages?bookingId=${b.id}`)

  // ── Toggle wishlist heart ────────────────────────────────────────────────────
  const toggleSave = async (tourId: string) => {
    if (!userId) return
    if (savedIds.has(tourId)) {
      await supabase
        .from("wishlists")
        .delete()
        .eq("user_id", userId)
        .eq("tour_id", tourId)
      setSavedIds((prev) => {
        const next = new Set(prev)
        next.delete(tourId)
        return next
      })
    } else {
      await supabase.from("wishlists").insert({ user_id: userId, tour_id: tourId })
      setSavedIds((prev) => new Set(prev).add(tourId))
    }
  }

  // ── Loading / error states ───────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="animate-in fade-in duration-300 p-6">
        <SkeletonDashboard role="traveler" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-lg font-semibold text-slate-900">{error}</p>
        <Button onClick={() => navigate("/auth")} className="rounded-full bg-[#0D6F73] text-white">
          Go to Login
        </Button>
      </div>
    )
  }

  // ── UI ───────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-8 px-1 pb-16">

      {/* ── Greeting ── */}
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          Welcome back, {typeof userName === "string" ? userName.split(" ")[0] : "there"} 👋
        </h1>
        <p className="text-sm text-slate-500 mt-1">Track your upcoming adventures and saved experiences.</p>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          icon={Calendar}
          label="Upcoming Trips"
          value={upcomingTrips.length.toString()}
          subtitle={upcomingTrips.length === 1 ? "1 trip soon" : upcomingTrips.length > 1 ? "Exciting travels ahead!" : "No trips yet"}
        />
        <StatCard
          icon={Clock}
          label="Completed Tours"
          value={completedTours.length.toString()}
          accent
          subtitle={completedTours.length > 0 ? "Great memories made!" : "Complete your first tour"}
        />
        <StatCard
          icon={TrendingUp}
          label="Total Spent"
          value={`KSh ${totalSpent.toLocaleString()}`}
          subtitle="Across all paid bookings"
        />
      </div>

      {/* ── Recent Bookings ── */}
      <div className="rounded-3xl bg-[#FAF9F6] border border-[#0D6F73]/10 shadow-[0_10px_30px_-10px_rgba(13,111,115,0.10)] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#0D6F73]/10">
          <h2 className="text-lg font-bold text-slate-900">Recent Bookings</h2>
          <p className="text-sm text-slate-500 mt-0.5">Your upcoming and past experiences</p>
        </div>

        <div className="divide-y divide-[#0D6F73]/8">
          {bookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-4">
              <div className="size-14 rounded-2xl bg-[#0D6F73]/10 flex items-center justify-center">
                <MapPin className="size-6 text-[#0D6F73]" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-slate-700">No bookings yet</p>
                <p className="text-sm text-slate-400 mt-1">Discover your next adventure</p>
              </div>
              <Link to="/tours">
                <Button className="rounded-full bg-[#0D6F73] hover:bg-[#0B5F63] text-white font-semibold mt-1">
                  Browse Tours
                  <ArrowRight className="size-4 ml-1" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {bookings.slice(0, 8).map((b) => (
                <BookingRow
                  key={b.id}
                  booking={b}
                  showTour
                  onChat={handleChat}
                  onRefresh={loadData}
                />
              ))}
              {bookings.length > 8 && (
                <div className="pt-2 flex justify-center">
                  <Button variant="outline" size="sm" className="rounded-full border-[#0D6F73]/30 text-[#0D6F73]">
                    View all {bookings.length} bookings
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Saved / Wishlist ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Saved Experiences</h2>
            <p className="text-sm text-slate-500 mt-0.5">Tours you've hearted for later</p>
          </div>
          <Link to="/wishlist">
            <Button variant="ghost" size="sm" className="rounded-full text-[#0D6F73] font-semibold hover:bg-[#0D6F73]/10">
              View all
              <ArrowRight className="size-4 ml-1" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {wishlist.map((item) => (
            <div
              key={item.id}
              className="group rounded-3xl overflow-hidden bg-[#FAF9F6] border border-[#0D6F73]/10 shadow-[0_10px_30px_-10px_rgba(13,111,115,0.12)] hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-12px_rgba(13,111,115,0.18)] transition-all duration-200"
            >
              {/* Image */}
              <div className="relative h-44 overflow-hidden">
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
                {/* Heart button */}
                <button
                  onClick={() => toggleSave(item.id)}
                  className="absolute top-3 right-3 size-9 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md hover:scale-110 transition-all"
                  aria-label={savedIds.has(item.id) ? "Remove from wishlist" : "Save to wishlist"}
                >
                  <Heart
                    className={`size-4 transition-colors ${
                      savedIds.has(item.id)
                        ? "fill-[#0D6F73] text-[#0D6F73]"
                        : "text-slate-400"
                    }`}
                  />
                </button>
              </div>

              {/* Details */}
              <div className="p-4">
                <h3 className="font-semibold text-slate-900 leading-snug line-clamp-2">
                  {item.title}
                </h3>
                <p className="text-sm font-bold text-[#0D6F73] mt-1">
                  KSh {item.price.toLocaleString()}
                  <span className="font-normal text-slate-400"> / person</span>
                </p>
                <Link to={`/tours/${item.id}`}>
                  <Button
                    size="sm"
                    className="mt-3 w-full rounded-2xl bg-[#0D6F73] hover:bg-[#0B5F63] text-white text-xs font-semibold"
                  >
                    View Tour
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── CTA Footer ── */}
      <div className="flex justify-center pt-4">
        <Link to="/tours">
          <Button
            variant="outline"
            className="rounded-full border-[#0D6F73]/40 text-[#0D6F73] hover:bg-[#0D6F73]/8 font-semibold"
          >
            Discover More Tours
            <ArrowRight className="size-4 ml-1" />
          </Button>
        </Link>
      </div>
    </div>
  )
}
