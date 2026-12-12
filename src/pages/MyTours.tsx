import { useEffect, useState, useCallback } from "react"
import { Link, useNavigate } from "react-router-dom"
import { format } from "date-fns/format"
import { Calendar, ArrowRight, Video, Heart } from "lucide-react"
import { supabase } from "@/lib/supabase"
import type { Booking } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { SkeletonDashboard } from "@/components/ui/Skeleton"
import { PostTourFeedbackModal } from "@/components/feedback/PostTourFeedbackModal"
import { cn } from "@/lib/utils"

type TourTab = "upcoming" | "past" | "cancelled" | "wishlist"

interface WishlistTour {
  id: string
  title: string
  price: number
  image_url: string
}

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=600&q=80"

export default function MyTours() {
  const navigate = useNavigate()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [wishlist, setWishlist] = useState<WishlistTour[]>([])
  const [activeTab, setActiveTab] = useState<TourTab>("upcoming")
  const [loading, setLoading] = useState(true)
  const [feedbackBooking, setFeedbackBooking] = useState<{
    id: string
    tourId: string
    hostId: string
    tourTitle: string
  } | null>(null)

  const loadData = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const userId = user?.id
      if (!userId) {
        setLoading(false)
        return
      }
      localStorage.setItem("user_id", userId)
      console.log("FETCHING DATA FOR USER ID:", userId)

      const [bookingsRes, wishRes] = await Promise.all([
        supabase
          .from("bookings")
          .select("*, tour:tours(id, title, images, location_name, tour_type), host:profiles!bookings_host_id_fkey(full_name)")
          .eq("guest_id", userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("wishlists")
          .select("id, tour:tours(id, title, price, images)")
          .eq("user_id", userId),
      ])

      const bookingsData = bookingsRes.data
      console.log("FETCHED BOOKINGS:", bookingsData)
      console.log("FETCHED PROFILE:", null)

      setBookings((bookingsData as unknown as Booking[]) ?? [])
      const mappedWish: WishlistTour[] = (wishRes.data ?? [])
        .filter((w: any) => w.tour)
        .map((w: any) => ({
          id: w.tour.id,
          title: w.tour.title ?? "Experience",
          price: w.tour.price ?? 0,
          image_url: w.tour.images?.[0] ?? FALLBACK_IMAGE,
        }))
      setWishlist(mappedWish)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === "upcoming") return b.status === "confirmed" || b.status === "pending"
    if (activeTab === "past") return b.status === "completed"
    if (activeTab === "cancelled") return b.status === "cancelled" || b.status === "declined"
    return false
  })

  if (loading) {
    return (
      <div className="p-6">
        <SkeletonDashboard role="traveler" />
      </div>
    )
  }

  return (
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-6 pb-16">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">My Tours</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Manage your upcoming, past, cancelled, and saved journeys.
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-1.5 shadow-sm">
          {(["upcoming", "past", "cancelled", "wishlist"] as TourTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                "px-4 min-h-[48px] rounded-full text-xs font-bold capitalize transition-all active:scale-95",
                activeTab === tab
                  ? "bg-[#0D6F73] text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-white"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Wishlist Grid */}
      {activeTab === "wishlist" ? (
        wishlist.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 flex flex-col items-center text-center gap-3">
            <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
              <Heart className="size-5" />
            </div>
            <p className="font-bold text-slate-800 dark:text-slate-100">No saved tours yet</p>
            <Link to="/tours">
              <Button className="rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold">
                Explore Tours <ArrowRight className="size-3.5 ml-1.5" />
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlist.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="relative h-44 rounded-2xl overflow-hidden">
                    <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" loading="lazy" decoding="async" />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">{item.title}</h3>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">KSh {item.price.toLocaleString()}</span>
                  <Link to={`/tours/${item.id}`}>
                    <Button className="rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold px-4">
                      View Tour
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredBookings.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl py-12 px-6 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-black/5 dark:border-white/10 flex flex-col items-center text-center gap-3">
          <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
            <Calendar className="size-5" />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
            No trips booked yet. Your next adventure is waiting!
          </p>
          <Link to="/tours">
            <Button className="min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold">
              Explore Tours <ArrowRight className="size-4 ml-1.5" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBookings.map((b) => {
            const tourTitle = b.tour?.title || "Kenya Experience"
            const tourImg = b.tour?.images?.[0] || FALLBACK_IMAGE
            const hostName = (b as any).host?.full_name || "Local Host"
            const startDate = (b.tour as any)?.start_date as string | undefined
            const endDate = (b.tour as any)?.end_date as string | undefined
            const dateStr = startDate
              ? endDate
                ? `${format(new Date(startDate), "MMM d")} - ${format(new Date(endDate), "MMM d, yyyy")}`
                : format(new Date(startDate), "MMM d, yyyy")
              : b.booking_date
              ? format(new Date(b.booking_date), "MMM d, yyyy")
              : "Upcoming"
            const isVirtual = b.tour?.tour_type === "virtual"

            return (
              <div
                key={b.id}
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="relative h-44 rounded-2xl overflow-hidden">
                    <img src={tourImg} alt={tourTitle} className="w-full h-full object-cover" loading="lazy" decoding="async" />
                    <span
                      className={cn(
                        "absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-bold shadow-sm capitalize",
                        b.status === "confirmed"
                          ? "bg-emerald-500 text-white"
                          : b.status === "completed"
                          ? "bg-[#0D6F73] text-white"
                          : "bg-[#F4A261] text-slate-950"
                      )}
                    >
                      {b.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">{tourTitle}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Host: <strong className="text-slate-700 dark:text-slate-300">{hostName}</strong>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <Calendar className="size-3.5 text-[#0D6F73]" />
                      {dateStr}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">
                    KSh {(b.total_price ?? 0).toLocaleString()}
                  </span>
                  {isVirtual && b.status === "confirmed" ? (
                    <Button
                      type="button"
                      onClick={() => navigate(`/messages?bookingId=${b.id}`)}
                      className="rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 text-xs font-bold px-5 min-h-[48px] gap-1.5"
                    >
                      <Video className="size-3.5" />
                      Join Call
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => navigate(`/confirmation/${b.id}`)}
                      className="rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold px-5 min-h-[48px]"
                    >
                      View Ticket
                    </Button>
                  )}
                </div>

                {b.status === "completed" && !(b as any).feedback_submitted && (
                  <Button
                    type="button"
                    onClick={() =>
                      setFeedbackBooking({
                        id: b.id,
                        tourId: b.tour_id,
                        hostId: b.host_id,
                        tourTitle,
                      })
                    }
                    className="w-full rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 text-xs font-bold min-h-[44px]"
                  >
                    Leave Feedback &amp; Calculate Savings
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {feedbackBooking && (
        <PostTourFeedbackModal
          bookingId={feedbackBooking.id}
          tourId={feedbackBooking.tourId}
          hostId={feedbackBooking.hostId}
          tourTitle={feedbackBooking.tourTitle}
          onClose={() => setFeedbackBooking(null)}
          onSuccess={(completedId) => {
            setBookings((prev) =>
              prev.map((item) =>
                item.id === completedId
                  ? ({ ...item, feedback_submitted: true } as any)
                  : item
              )
            )
          }}
        />
      )}
    </div>
  )
}
