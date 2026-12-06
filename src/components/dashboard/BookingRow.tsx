import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { format } from "date-fns/format"
import {
  Pencil,
  Calendar,
  Users,
  Clock,
  MessageSquare,
  Video,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { BookingStatus, Booking } from "@/lib/types"
import ReviewForm from "@/components/ui/ReviewForm"
import { createOrGetDailyRoom } from "@/lib/api/daily"
import { cn } from "@/lib/utils"
import { EditBookingModal } from "@/components/dashboard/EditBookingModal"

export function statusColorClass(status: BookingStatus) {
  const map: Record<BookingStatus, string> = {
    pending:               "bg-amber-500/20 text-amber-300 border-amber-500/40",
    awaiting_confirmation: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    confirmed:             "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    completed:             "bg-sky-500/20 text-sky-300 border-sky-500/40",
    declined:              "bg-rose-500/20 text-rose-300 border-rose-500/40",
    cancelled:             "bg-zinc-500/20 text-zinc-300 border-zinc-500/40",
    checked_in:            "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  }
  return map[status] || "bg-zinc-500/20 text-zinc-300 border-zinc-500/40"
}

export function statusLabel(status: BookingStatus) {
  const map: Record<BookingStatus, string> = {
    confirmed:             "Confirmed",
    pending:               "Pending",
    awaiting_confirmation: "Awaiting Confirmation",
    completed:             "Completed",
    cancelled:             "Cancelled",
    checked_in:            "Checked In",
    declined:              "Declined",
  }
  return map[status] || status
}

export function BookingExpandedDetails({ booking }: { booking: Booking }) {
  const history =
    Array.isArray(booking.status_history) && booking.status_history.length > 0
      ? booking.status_history
      : [
          { status: "pending", timestamp: booking.created_at || new Date().toISOString() },
          ...(booking.status !== "pending"
            ? [{ status: booking.status, timestamp: booking.updated_at || new Date().toISOString() }]
            : []),
        ]

  return (
    <div className="mt-4 border-t border-border/40 pt-4 space-y-4 text-xs text-foreground animate-in fade-in slide-in-from-top-1 duration-200">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <p className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Guest Contact Info</p>
          <p className="font-medium text-foreground mt-1">
            Name:{" "}
            {booking.guest_id ? (
              <Link
                to={`/traveler/${booking.guest_id}`}
                onClick={(e) => e.stopPropagation()}
                className="text-primary hover:underline font-bold"
              >
                {booking.guest_name}
              </Link>
            ) : (
              booking.guest_name
            )}
          </p>
          <p className="text-muted-foreground">Email: {booking.guest_email}</p>
          <p className="text-muted-foreground">
            Phone:{" "}
            {booking.guest_phone ? (
              <a
                href={`tel:${booking.guest_phone}`}
                className="text-primary hover:underline font-medium transition-colors"
              >
                {booking.guest_phone}
              </a>
            ) : (
              "Not provided"
            )}
          </p>
        </div>
        <div className="space-y-1">
          <p className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Special Requests & Notes</p>
          <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
            {booking.notes || "None"}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Status History Timeline</p>
        <div className="relative border-l border-border/85 ml-2 pl-4 py-1 space-y-3">
          {history.map((h: any, i: number) => (
            <div key={i} className="relative">
              <div className="absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-card bg-primary" />
              <div className="flex items-center gap-2">
                <span className="font-bold capitalize text-foreground">{h.status}</span>
                <span className="text-[10px] text-muted-foreground">
                  {new Date(h.timestamp).toLocaleString("en-KE")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function BookingRow({
  booking,
  showTour,
  onChat,
  onRefresh,
}: {
  booking: Booking
  showTour?: boolean
  onChat?: (booking: Booking) => void
  onRefresh?: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const dateStr = format(new Date(booking.booking_date), "MMM d, yyyy")
  const [joiningCall, setJoiningCall] = useState(false)
  const [countdown, setCountdown] = useState<string>("")

  const isFutureBooking = new Date(booking.booking_date).getTime() >= new Date().setHours(0, 0, 0, 0)
  const canEditBooking = isFutureBooking && booking.status !== "cancelled" && booking.status !== "declined"

  useEffect(() => {
    const startStr = booking.booking_time
      ? `${booking.booking_date}T${booking.booking_time.slice(0, 5)}:00`
      : `${booking.booking_date}T23:59:59`
    const startTime = new Date(startStr).getTime()

    function updateTimer() {
      const now = Date.now()
      const diff = startTime - now

      if (diff <= 0) {
        setCountdown("Started")
        return
      }

      const diffMinutes = Math.floor(diff / 60000)
      if (diffMinutes < 5) {
        setCountdown("Starting now")
        return
      }

      const hours = Math.floor(diffMinutes / 60)
      const minutes = diffMinutes % 60
      if (hours > 0) {
        setCountdown(`Starts in: ${hours}h ${minutes}m`)
      } else {
        setCountdown(`Starts in: ${minutes}m`)
      }
    }

    updateTimer()
    const timer = setInterval(updateTimer, 1000)
    return () => clearInterval(timer)
  }, [booking.booking_date, booking.booking_time, booking.status])

  async function handleJoinCall(e: React.MouseEvent) {
    e.stopPropagation()
    setJoiningCall(true)
    try {
      const url = await createOrGetDailyRoom(booking.id)
      window.open(url, "_blank", "noopener,noreferrer")
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to join call")
    } finally {
      setJoiningCall(false)
    }
  }

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      className="flex flex-col gap-3 rounded-3xl border border-slate-200/80 bg-white p-5 transition-all hover:border-[#0D6F73]/40 cursor-pointer select-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
    >
      {/* Top Header Row: Avatar, Names & Badges */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Avatar className="size-10 shrink-0 ring-1 ring-slate-200" onClick={(e) => e.stopPropagation()}>
            <AvatarFallback className="bg-[#0D6F73]/10 text-xs font-bold text-[#0D6F73]">
              {booking.guest_name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900">
              {showTour ? booking.tour?.title : booking.guest_name}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
              <span className="flex items-center gap-1 font-medium">
                <Calendar className="size-3 text-[#0D6F73]" />
                {dateStr}
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-3 text-[#0D6F73]" />
                {booking.guest_count} {booking.guest_count === 1 ? "guest" : "guests"}
              </span>
              <span className="font-bold text-slate-900">
                {booking.total_price ? `KSh ${booking.total_price.toLocaleString()}` : "KSh 0"}
              </span>
              {countdown && (booking.status === "confirmed" || booking.status === "pending") && (
                <span className="inline-flex items-center rounded-full bg-[#0D6F73]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#0D6F73]">
                  <Clock className="size-3 mr-1 inline" /> {countdown}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <Badge variant="outline" className={cn("border-transparent font-semibold text-[11px] px-2.5 py-0.5", statusColorClass(booking.status))}>
            {statusLabel(booking.status)}
          </Badge>
          {showTour && (
            <div onClick={(e) => e.stopPropagation()}>
              <ReviewForm
                bookingId={booking.id}
                bookingStatus={booking.status}
                tourId={booking.tour_id}
                hostId={booking.host_id}
                travelerId={localStorage.getItem('user_id') ?? booking.guest_id ?? undefined}
              />
            </div>
          )}
        </div>
      </div>

      {/* Action buttons row (60% white, 30% Deep Teal, 10% Warm Orange for primary action) */}
      {(onChat || canEditBooking || (booking.status as string) === "confirmed" || (((booking.status as string) === "confirmed" || (booking.status as string) === "completed") && !showTour) || (booking.status === "declined" && booking.decline_reason)) && (
        <div className="space-y-2 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {canEditBooking && (
              <Button
                size="sm"
                variant="outline"
                className="rounded-full border-[#0D6F73]/40 text-[#0D6F73] hover:bg-[#0D6F73]/10 min-h-[48px] text-xs font-semibold px-4 gap-1.5 active:scale-95 transition-transform"
                onClick={(e) => {
                  e.stopPropagation()
                  setEditModalOpen(true)
                }}
              >
                <Pencil className="size-3.5" />
                Edit Booking
              </Button>
            )}
            {onChat && (
              <Button
                size="sm"
                variant="outline"
                className="rounded-full border-[#0D6F73] text-[#0D6F73] hover:bg-[#0D6F73]/10 min-h-[48px] text-xs font-bold px-4 active:scale-95 transition-transform"
                onClick={(e) => {
                  e.stopPropagation()
                  onChat(booking)
                }}
              >
                <MessageSquare className="size-3.5 mr-1.5" />
                Chat
              </Button>
            )}
            {booking.status === "confirmed" && (
              <Button
                size="sm"
                className="rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 min-h-[48px] text-xs font-bold px-4 gap-1.5 shadow-sm active:scale-95 transition-transform"
                onClick={handleJoinCall}
                disabled={joiningCall}
              >
                {joiningCall ? (
                  <Spinner className="size-3.5 animate-spin" />
                ) : (
                  <Video className="size-3.5" />
                )}
                Join Call
              </Button>
            )}
            {booking.status === "declined" && booking.decline_reason && (
              <span className="text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-1 rounded-xl block max-w-full truncate" title={booking.decline_reason}>
                Reason: {booking.decline_reason}
              </span>
            )}
          </div>

          <p className="text-[11px] text-slate-500">
            Payout issue? Contact support at{" "}
            <a
              href="mailto:welcome@ausaguide.com,ausaguides@gmail.com"
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-[#0D6F73] hover:underline"
            >
              welcome@ausaguide.com / ausaguides@gmail.com
            </a>
          </p>
        </div>
      )}

      {expanded && <BookingExpandedDetails booking={booking} />}

      <EditBookingModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        booking={booking}
        onSuccess={() => {
          if (onRefresh) onRefresh()
        }}
      />
    </div>
  )
}
