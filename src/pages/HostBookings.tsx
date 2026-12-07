import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { format } from "date-fns"
import { Calendar, Check, Inbox, MessageSquare, Users, X } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { updateBookingStatus } from "@/lib/api/bookings"
import { findOrCreateDirectConversation } from "@/lib/api/follows"
import type { Booking } from "@/lib/types"
import { SkeletonDashboard } from "@/components/ui/Skeleton"
import { cn } from "@/lib/utils"

type BookingTab = "pending" | "upcoming"

function getInitials(name?: string | null): string {
  if (!name) return "TR"
  const parts = name.trim().split(/\s+/)
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "TR"
}

export default function HostBookings() {
  const [activeTab, setActiveTab] = useState<BookingTab>("pending")
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const loadBookings = useCallback(async () => {
    setLoading(true)
    try {
      const { data: authData } = await supabase.auth.getUser()
      const hostId = authData.user?.id || localStorage.getItem("user_id")
      if (!hostId) {
        setBookings([])
        return
      }

      const { data, error } = await supabase
        .from("bookings")
        .select("id, tour_id, host_id, guest_id, guest_name, total_price, status, booking_date, created_at, tour:tours(id, title, images, location_name, category, tour_type), guest:profiles!bookings_guest_id_fkey(full_name, avatar_url)")
        .eq("host_id", hostId)
        .order("created_at", { ascending: false })

      if (error) throw error
      setBookings((data as unknown as Booking[]) ?? [])
    } catch (err: any) {
      console.error("[HostBookings] load error:", err)
      toast.error(err?.message || "Failed to load bookings.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.status === "pending"),
    [bookings]
  )

  const upcomingBookings = useMemo(
    () => bookings.filter((b) => b.status === "confirmed"),
    [bookings]
  )

  async function handleStatusChange(bookingId: string, nextStatus: "confirmed" | "declined") {
    setUpdatingId(bookingId)
    try {
      await updateBookingStatus(bookingId, nextStatus)
      if (nextStatus === "confirmed") {
        const target = bookings.find((b) => b.id === bookingId)
        if (target?.host_id && target?.guest_id) {
          findOrCreateDirectConversation(target.host_id, target.guest_id).catch((chatErr) =>
            console.error("Failed to create chat:", chatErr)
          )
        }
      }
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: nextStatus } : b))
      )
      toast.success(
        nextStatus === "confirmed"
          ? "Booking accepted and confirmed!"
          : "Booking request declined."
      )
    } catch (err: any) {
      console.error("[HostBookings] status update error:", err)
      toast.error(err?.message || "Failed to update booking status.")
    } finally {
      setUpdatingId(null)
    }
  }

  const displayedBookings = activeTab === "pending" ? pendingBookings : upcomingBookings

  if (loading) {
    return <SkeletonDashboard />
  }

  return (
    <div className="space-y-6 pb-16 bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
          Manage Bookings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Review incoming booking requests and track your upcoming confirmed tours.
        </p>
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <button
          type="button"
          onClick={() => setActiveTab("pending")}
          className={cn(
            "px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 transition-colors cursor-pointer",
            activeTab === "pending"
              ? "font-bold bg-[#0D6F73] text-white"
              : "font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
          )}
        >
          <span>Pending Requests</span>
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-[11px] font-extrabold",
              activeTab === "pending"
                ? "bg-[#F4A261] text-slate-950"
                : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
            )}
          >
            {pendingBookings.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("upcoming")}
          className={cn(
            "px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 transition-colors cursor-pointer",
            activeTab === "upcoming"
              ? "font-bold bg-[#0D6F73] text-white"
              : "font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
          )}
        >
          <span>Upcoming</span>
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-[11px] font-bold",
              activeTab === "upcoming"
                ? "bg-white/20 text-white"
                : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
            )}
          >
            {upcomingBookings.length}
          </span>
        </button>
      </div>

      {/* Booking Cards */}
      {displayedBookings.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl py-12 px-6 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-black/5 dark:border-white/10 text-center flex flex-col items-center gap-3">
          <Inbox className="size-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {activeTab === "pending"
              ? "You're all caught up! No pending requests right now. Create a new tour to attract more travelers."
              : "No upcoming confirmed tours yet. Create a new tour to attract more travelers."}
          </p>
          <Link
            to="/host/tours/new"
            className="mt-1 min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 text-sm font-bold inline-flex items-center justify-center transition-transform duration-150 ease-out active:scale-[0.97]"
          >
            + Create Tour
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedBookings.map((booking) => {
            const raw = booking as any
            const guestName =
              raw.guest?.full_name || raw.guest_name || raw.traveler_name || raw.user_name || "Traveler"
            const tourTitle = raw.tour?.title || raw.tour_title || "Kenya Tour Experience"
            const rawDate = raw.booking_date || raw.tour_date || raw.date || raw.created_at
            let formattedDate = "TBD"
            if (rawDate) {
              try {
                formattedDate = format(new Date(rawDate), "EEE, MMM d, yyyy")
              } catch {
                formattedDate = String(rawDate)
              }
            }
            const guestsCount = Number(raw.guest_count ?? raw.guests ?? 1)
            const totalAmount = Number(raw.total_price ?? raw.total_amount ?? raw.amount ?? raw.price ?? 0)
            const isPending = booking.status === "pending"
            const isBusy = updatingId === booking.id

            return (
              <article
                key={booking.id}
                className={cn(
                  "bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5",
                  isPending
                    ? "border-2 border-[#F4A261]/60"
                    : "border border-slate-200 dark:border-slate-800"
                )}
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div
                    className={cn(
                      "size-12 rounded-2xl font-extrabold text-sm flex items-center justify-center shrink-0",
                      isPending
                        ? "bg-[#F4A261]/20 text-[#b45309] dark:text-[#F4A261]"
                        : "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    )}
                  >
                    {getInitials(guestName)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{guestName}</h2>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-bold",
                          isPending
                            ? "bg-[#F4A261]/15 text-[#b45309] dark:text-[#F4A261]"
                            : "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        )}
                      >
                        {isPending ? "Pending Approval" : "Confirmed"}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#0D6F73] dark:text-teal-400">{tourTitle}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3.5 text-slate-400 dark:text-slate-500" />
                        <strong className="text-slate-700 dark:text-slate-200">{formattedDate}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="size-3.5 text-slate-400 dark:text-slate-500" />
                        <strong className="text-slate-700 dark:text-slate-200">
                          {guestsCount} {guestsCount === 1 ? "Traveler" : "Travelers"}
                        </strong>
                      </span>
                      <span>
                        Total:{" "}
                        <strong className="text-slate-900 dark:text-white">
                          KES {totalAmount.toLocaleString()}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end lg:self-auto">
                  {isPending ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(booking.id, "declined")}
                        className="min-h-[48px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <X className="size-4" />
                        <span>Decline</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(booking.id, "confirmed")}
                        className="min-h-[48px] px-6 rounded-xl bg-[#0D6F73] hover:bg-[#095659] disabled:opacity-50 text-white text-sm font-bold shadow-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Check className="size-4" />
                        <span>Accept</span>
                      </button>
                    </>
                  ) : (
                    <Link
                      to="/messages"
                      className="min-h-[48px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <MessageSquare className="size-4" />
                      <span>Message Traveler</span>
                    </Link>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
