import { useCallback, useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Plus, MapPin, Clock, Users, Pencil, Compass, Inbox, Calendar } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { updateBookingStatus } from "@/lib/api/bookings"
import type { Booking, BookingStatus } from "@/lib/types"
import { PendingBookingRow } from "@/components/dashboard/PendingBookingRow"
import { BookingRow } from "@/components/dashboard/BookingRow"
import { Skeleton } from "@/components/ui/Skeleton"

interface HostTourRow {
  id: string
  title: string
  location_name: string | null
  price: number | null
  currency: string | null
  duration_hours: number | null
  tour_type: string | null
  status: string | null
  images: string[] | null
  bookings_count: number
}

export default function HostTours() {
  const navigate = useNavigate()
  const [tours, setTours] = useState<HostTourRow[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)

  const loadHostData = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const uid = user?.id || localStorage.getItem("user_id")
      if (!uid) {
        setLoading(false)
        return
      }

      const [toursRes, bookingsRes] = await Promise.all([
        supabase
          .from("tours")
          .select("id, title, location_name, price, currency, duration_hours, tour_type, is_published, images")
          .eq("host_id", uid)
          .order("created_at", { ascending: false }),
        supabase
          .from("bookings")
          .select(
            "id, tour_id, status, total_price, booking_date, created_at, guest_name, guest_count, stripe_payment_intent_id, tour:tours(id, title, images, location_name, category, tour_type)"
          )
          .eq("host_id", uid)
          .order("created_at", { ascending: false }),
      ])

      if (toursRes.error) throw toursRes.error
      if (bookingsRes.error) throw bookingsRes.error

      const bookingList = (bookingsRes.data as unknown as Booking[]) ?? []
      setBookings(bookingList)

      const countMap = new Map<string, number>()
      for (const b of bookingList) {
        if (b.tour_id) {
          countMap.set(b.tour_id, (countMap.get(b.tour_id) ?? 0) + 1)
        }
      }

      const rows: HostTourRow[] = (toursRes.data ?? []).map((t: any) => ({
        ...t,
        status: t.is_published ? "published" : "draft",
        bookings_count: countMap.get(t.id) ?? 0,
      }))

      setTours(rows)
    } catch (err: any) {
      console.error("Failed to load host tours:", err)
      toast.error(err?.message || "Failed to load your tours.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadHostData()
  }, [loadHostData])

  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.status === "pending"),
    [bookings]
  )
  const upcomingBookings = useMemo(
    () => bookings.filter((b) => b.status === "confirmed"),
    [bookings]
  )

  const handleUpdateStatus = async (
    bookingId: string,
    status: BookingStatus,
    reason?: string
  ) => {
    try {
      const updated = await updateBookingStatus(bookingId, status, reason)
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: updated.status,
                decline_reason: updated.decline_reason,
              }
            : b
        )
      )
      toast.success(
        `Booking ${status === "confirmed" ? "confirmed" : status === "declined" ? "declined" : "updated"} successfully!`
      )
    } catch (err: any) {
      toast.error(err?.message || "Failed to update booking status.")
    }
    loadHostData()
  }

  const handleChat = (b: Booking) => navigate(`/messages?bookingId=${b.id}`)

  return (
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Manage Tours
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Confirm booking requests, manage upcoming guests, and update your tour listings.
          </p>
        </div>

        <Link
          to="/host/tours/new"
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold text-sm shadow-sm transition-colors shrink-0"
        >
          <Plus className="size-4" />
          <span>Create Tour</span>
        </Link>
      </div>

      {/* 1. Pending Requests Section */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Pending Requests
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Booking requests awaiting your confirmation
            </p>
          </div>
          {pendingBookings.length > 0 && (
            <span className="px-3 py-1 rounded-full bg-[#F4A261]/20 text-[#b8621d] dark:text-[#F4A261] text-xs font-bold">
              {pendingBookings.length} pending
            </span>
          )}
        </div>

        <div className="space-y-4">
          {pendingBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
              <div className="size-12 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 flex items-center justify-center">
                <Inbox className="size-5 text-[#0D6F73] dark:text-teal-400" />
              </div>
              <p className="font-semibold text-slate-700 dark:text-slate-200">
                No pending requests
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                New traveler booking requests will appear here.
              </p>
            </div>
          ) : (
            pendingBookings.map((b) => (
              <PendingBookingRow
                key={b.id}
                booking={b}
                onUpdateStatus={handleUpdateStatus}
                onChat={handleChat}
              />
            ))
          )}
        </div>
      </section>

      {/* 2. Upcoming Tours Section */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Upcoming Tours
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Confirmed guests scheduled for your experiences
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 text-xs font-bold">
            {upcomingBookings.length} confirmed
          </span>
        </div>

        <div className="space-y-4">
          {upcomingBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
              <div className="size-12 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 flex items-center justify-center">
                <Calendar className="size-5 text-[#0D6F73] dark:text-teal-400" />
              </div>
              <p className="font-semibold text-slate-700 dark:text-slate-200">
                No upcoming tours yet
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Confirmed bookings will show up here.
              </p>
            </div>
          ) : (
            upcomingBookings.map((b) => (
              <BookingRow
                key={b.id}
                booking={b}
                onChat={handleChat}
                onRefresh={loadHostData}
              />
            ))
          )}
        </div>
      </section>

      {/* 3. Tour Inventory Grid */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Your Tour Listings
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full rounded-3xl" />
            ))}
          </div>
        ) : tours.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl py-12 px-6 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-black/5 dark:border-white/10 text-center flex flex-col items-center gap-3">
            <div className="size-14 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center">
              <Compass className="size-7" />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
              You haven&apos;t created any tours yet. Share your local knowledge and start earning.
            </p>
            <Link
              to="/host/tours/new"
              className="mt-2 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold text-sm transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              <Plus className="size-4" />
              <span>+ Create Tour</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tours.map((tour) => {
              const cover = tour.images?.[0]
              return (
                <div
                  key={tour.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {cover ? (
                      <img
                        src={cover}
                        alt={tour.title}
                        className="h-44 w-full object-cover"
                      />
                    ) : (
                      <div className="h-44 w-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 text-xs font-medium">
                        No Cover Photo
                      </div>
                    )}

                    <div className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2">
                          {tour.title}
                        </h3>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 text-xs font-bold shrink-0">
                          <Users className="size-3" />
                          {tour.bookings_count}{" "}
                          {tour.bookings_count === 1 ? "booking" : "bookings"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        {tour.location_name && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5 text-[#0D6F73] dark:text-teal-400" />
                            {tour.location_name}
                          </span>
                        )}
                        {tour.duration_hours != null && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3.5 text-[#0D6F73] dark:text-teal-400" />
                            {tour.duration_hours}h
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-black text-slate-900 dark:text-white">
                        {tour.currency || "KES"} {(tour.price ?? 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                        {tour.tour_type === "virtual" ? "Virtual Live" : "Physical Tour"}
                      </p>
                    </div>

                    <Link
                      to={`/host/tours/${tour.id}/edit`}
                      className="inline-flex items-center gap-1.5 min-h-[48px] px-4 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold transition-colors"
                    >
                      <Pencil className="size-3.5" />
                      <span>Edit</span>
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
