import { useEffect, useState, useCallback } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Calendar, ArrowRight } from "lucide-react"
import { supabase } from "@/lib/supabase"
import type { Booking } from "@/lib/types"
import { BookingRow } from "@/components/dashboard/BookingRow"
import { Button } from "@/components/ui/button"
import { SkeletonDashboard } from "@/components/ui/Skeleton"
import { cn } from "@/lib/utils"

type TourTab = "upcoming" | "past" | "cancelled"

export default function MyTours() {
  const navigate = useNavigate()
  const userId = localStorage.getItem("user_id")
  const [bookings, setBookings] = useState<Booking[]>([])
  const [activeTab, setActiveTab] = useState<TourTab>("upcoming")
  const [loading, setLoading] = useState(true)

  const loadBookings = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    try {
      const { data } = await supabase
        .from("bookings")
        .select("*, tour:tours(id, title, images, location_name)")
        .eq("guest_id", userId)
        .order("created_at", { ascending: false })
      setBookings((data as unknown as Booking[]) ?? [])
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

  const filtered = bookings.filter((b) => {
    if (activeTab === "upcoming") return b.status === "confirmed" || b.status === "pending"
    if (activeTab === "past") return b.status === "completed"
    return b.status === "cancelled" || b.status === "declined"
  })

  if (loading) {
    return (
      <div className="p-6">
        <SkeletonDashboard role="traveler" />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">My Tours</h1>
          <p className="text-sm text-slate-500 mt-1">Manage your upcoming, past, and cancelled trips.</p>
        </div>

        <div className="inline-flex gap-1.5 rounded-full bg-white border border-slate-200 p-1.5 shadow-xs">
          {(["upcoming", "past", "cancelled"] as TourTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-all",
                activeTab === tab
                  ? "bg-[#0D6F73] text-white"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
            <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
              <Calendar className="size-5" />
            </div>
            <p className="font-semibold text-slate-700">No {activeTab} tours</p>
            <Link to="/tours">
              <Button className="rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold">
                Explore Tours
                <ArrowRight className="size-3.5 ml-1.5" />
              </Button>
            </Link>
          </div>
        ) : (
          filtered.map((b) => (
            <BookingRow
              key={b.id}
              booking={b}
              showTour
              onChat={(booking) => navigate(`/messages?bookingId=${booking.id}`)}
              onRefresh={loadBookings}
            />
          ))
        )}
      </div>
    </div>
  )
}
