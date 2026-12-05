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
  BadgeCheck,
  CheckCircle2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { BookingStatus, Booking } from "@/lib/types"
import ReviewForm from "@/components/ui/ReviewForm"
import { createOrGetDailyRoom } from "@/lib/api/daily"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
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
  const [payingOut, setPayingOut] = useState(false)
  const [payoutDone, setPayoutDone] = useState(booking.host_paid === true)
  const [canConfirmCompletion, setCanConfirmCompletion] = useState(false)

  const isFutureBooking = new Date(booking.booking_date).getTime() >= new Date().setHours(0, 0, 0, 0)
  const canEditBooking = isFutureBooking && booking.status !== "cancelled" && booking.status !== "declined"

  async function handleConfirmCompletion(e: React.MouseEvent) {
    e.stopPropagation()
    if (payoutDone) return
    setPayingOut(true)
    try {
      // Retrieve host payout account information from profiles
      const { data: hostProfile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, mpesa_phone, phone")
        .eq("id", booking.host_id)
        .single()

      if (profileError) {
        console.error("[BookingRow] Failed to fetch host profile:", profileError)
      }

      const hostPhone = (hostProfile as any)?.mpesa_phone || hostProfile?.phone
      if (!hostPhone) {
        toast.error("Please add your M-Pesa phone number in Settings before confirming payout.")
        return
      }
      const formattedPhone = String(hostPhone).replace(/[\s-]/g, "").replace(/^\+?254|^0/, "254")
      const targetName = hostProfile?.full_name || "Ausaguide Host"

      const totalBookingAmount = Number(booking.payment_amount || booking.total_price || 0)
      const hostCutAmount = Math.round(totalBookingAmount * 0.80)

      console.log("Sending to Edge Function. Host Phone:", formattedPhone)
      const { data, error: fnErr } = await supabase.functions.invoke("mpesa-b2c-payout", {
        body: {
          booking_id: booking.id,
          host_id: booking.host_id,
          amount: hostCutAmount,
          host_name: targetName,
          phone: formattedPhone,
        },
      })
      if (fnErr) {
        let detail = fnErr.message || "Payout failed"
        try {
          const ctx = (fnErr as any)?.context
          if (ctx && typeof ctx.json === "function") {
            const parsed = await ctx.json()
            if (parsed?.error || parsed?.errorMessage) {
              detail = parsed.error || parsed.errorMessage
            }
          }
        } catch {
          // ignore body parse failure
        }
        throw new Error(detail)
      }
      if (data?.error || data?.errorMessage) throw new Error(data.error || data.errorMessage)
      setPayoutDone(true)
      toast.success("Tour marked complete and M-Pesa payout initiated!")
      onRefresh?.()
    } catch (err: any) {
      console.error("Payout Error:", err)
      toast.error(err?.message || "Failed to initiate host payout")
    } finally {
      setPayingOut(false)
    }
  }

  useEffect(() => {
    const startStr = booking.booking_time
      ? `${booking.booking_date}T${booking.booking_time.slice(0, 5)}:00`
      : `${booking.booking_date}T23:59:59`
    const startTime = new Date(startStr).getTime()
    const durationHours = Number((booking.tour as any)?.duration_hours || 1)
    const scheduledEndTime = booking.booking_time
      ? startTime + durationHours * 60 * 60 * 1000
      : startTime

    function updateTimer() {
      const now = Date.now()
      const hasEnded = !Number.isNaN(scheduledEndTime) && now >= scheduledEndTime
      setCanConfirmCompletion(
        (booking.status === "completed" && !payoutDone) ||
          (booking.status === "confirmed" && hasEnded)
      )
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
  }, [booking.booking_date, booking.booking_time, booking.status, booking.tour, payoutDone])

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
      className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 transition-all hover:bg-accent/40 hover:border-primary/30 cursor-pointer select-none shadow-sm"
    >
      {/* Top Header Row: Avatar, Names & Badges */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Avatar className="size-10 shrink-0 ring-1 ring-border/60" onClick={(e) => e.stopPropagation()}>
            <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
              {booking.guest_name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-foreground">
              {showTour ? booking.tour?.title : booking.guest_name}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1 font-medium">
                <Calendar className="size-3 text-primary" />
                {dateStr}
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-3" />
                {booking.guest_count} {booking.guest_count === 1 ? "guest" : "guests"}
              </span>
              <span className="font-semibold text-foreground">
                {booking.total_price ? `KSh ${booking.total_price.toLocaleString()}` : "KSh 0"}
              </span>
              {countdown && (booking.status === "confirmed" || booking.status === "pending") && (
                <span className="inline-flex items-center rounded-full bg-teal-500/10 px-2 py-0.5 text-[10px] font-semibold text-teal-400">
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

      {/* Action buttons row */}
      {(onChat || canEditBooking || (booking.status as string) === "confirmed" || (((booking.status as string) === "confirmed" || (booking.status as string) === "completed") && !showTour) || (booking.status === "declined" && booking.decline_reason)) && (
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-border/50">
          {canEditBooking && (
            <Button
              size="sm"
              variant="outline"
              className="rounded-full border-primary/50 text-primary hover:bg-primary/10 h-8 text-xs font-semibold px-3 gap-1.5"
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
              className="rounded-full border-primary/50 text-primary hover:bg-primary/10 h-8 text-xs font-semibold px-3"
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
              variant="outline"
              className="rounded-full border-teal/50 text-teal hover:bg-teal/10 h-8 text-xs font-semibold px-3 gap-1.5"
              onClick={handleJoinCall}
              disabled={joiningCall}
            >
              {joiningCall ? (
                <Spinner className="size-3.5 text-teal animate-spin" />
              ) : (
                <Video className="size-3.5" />
              )}
              Join Call
            </Button>
          )}
          {(booking.status === "confirmed" || booking.status === "completed") && !showTour && (
            <Button
              size="sm"
              variant={payoutDone ? "ghost" : "outline"}
              className={cn(
                "rounded-full gap-1.5 h-8 text-xs font-semibold px-3",
                payoutDone
                  ? "text-green-500 border-green-500/30 bg-green-500/10 cursor-default"
                  : canConfirmCompletion
                  ? "border-primary text-primary bg-primary/10 hover:bg-primary/20 animate-pulse"
                  : "border-border/60 text-muted-foreground opacity-60 cursor-not-allowed"
              )}
              onClick={handleConfirmCompletion}
              disabled={payingOut || payoutDone || !canConfirmCompletion || new Date() < new Date(booking.booking_date)}
              title={
                (!canConfirmCompletion || new Date() < new Date(booking.booking_date)) && !payoutDone
                  ? "You can only complete a tour after the scheduled start time."
                  : undefined
              }
            >
              {payingOut ? (
                <><Spinner className="size-3 animate-spin" /> Paying out…</>
              ) : payoutDone ? (
                <><CheckCircle2 className="size-3" /> Paid Out</>
              ) : !canConfirmCompletion ? (
                <><Clock className="size-3" /> Available after tour ends</>
              ) : (
                <><BadgeCheck className="size-3" /> Confirm Tour Completion</>
              )}
            </Button>
          )}
          {booking.status === "declined" && booking.decline_reason && (
            <span className="text-xs text-destructive bg-destructive/10 border border-destructive/20 px-3 py-1 rounded-xl block max-w-full truncate" title={booking.decline_reason}>
              Reason: {booking.decline_reason}
            </span>
          )}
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
