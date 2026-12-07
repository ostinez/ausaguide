import { useState } from "react"
import { format } from "date-fns/format"
import { Calendar, Users, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { BookingStatus, Booking } from "@/lib/types"
import { findOrCreateDirectConversation } from "@/lib/api/follows"
import { BookingExpandedDetails } from "./BookingRow"

export function PendingBookingRow({
  booking,
  onUpdateStatus,
  onChat,
}: {
  booking: Booking
  onUpdateStatus: (id: string, status: BookingStatus, reason?: string) => Promise<void>
  onChat: (booking: Booking) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [loadingAction, setLoadingAction] = useState<"accept" | "decline" | null>(null)
  const [showDeclineModal, setShowDeclineModal] = useState(false)
  const dateStr = format(new Date(booking.booking_date), "MMM d, yyyy")
  const [declineReason, setDeclineReason] = useState("")

  const handleAction = async (action: "accept" | "decline") => {
    if (action === "decline" && !declineReason) {
      return
    }
    setLoadingAction(action)
    try {
      await onUpdateStatus(
        booking.id,
        action === "accept" ? "confirmed" : "declined",
        action === "decline" ? declineReason : undefined
      )
      if (action === "accept" && booking.host_id && booking.guest_id) {
        try {
          await findOrCreateDirectConversation(booking.host_id, booking.guest_id)
        } catch (chatErr) {
          console.error("Failed to create chat:", chatErr)
        }
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update booking status")
    } finally {
      setLoadingAction(null)
      setShowDeclineModal(false)
    }
  }

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent/40 cursor-pointer select-none"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <Avatar className="size-9 shrink-0" onClick={(e) => e.stopPropagation()}>
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {booking.guest_name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm text-foreground truncate">
              {booking.guest_name}
            </p>
            <p className="text-xs text-primary font-medium truncate mt-0.5">
              {booking.tour?.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar className="size-3" />
                {dateStr}
              </span>
              <span>Time: 10:00 AM</span>
              <span className="flex items-center gap-1">
                <Users className="size-3" />
                {booking.guest_count} {booking.guest_count === 1 ? "guest" : "guests"}
              </span>
              <span>{booking.total_price ? `KSh ${booking.total_price.toLocaleString()}` : "KSh 0"}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border/40 sm:border-0 sm:pt-0 sm:self-center shrink-0">
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full text-muted-foreground hover:text-foreground mr-1 h-8 text-xs px-3"
            onClick={(e) => {
              e.stopPropagation()
              onChat(booking)
            }}
          >
            <MessageSquare className="size-3.5 mr-1" />
            Chat
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full border-destructive/50 text-destructive hover:bg-destructive/10 h-8 text-xs px-3"
            onClick={(e) => {
              e.stopPropagation()
              setShowDeclineModal(true)
            }}
            disabled={loadingAction !== null}
          >
            Decline & Refund
          </Button>
          <Button
            size="sm"
            className="rounded-full bg-teal text-white hover:bg-teal/90 h-8 text-xs px-3 font-semibold"
            onClick={(e) => {
              e.stopPropagation()
              handleAction("accept")
            }}
            disabled={loadingAction !== null}
          >
            {loadingAction === "accept" && (
              <Spinner className="size-3 mr-1 text-white animate-spin" />
            )}
            Accept
          </Button>
        </div>
      </div>

      {showDeclineModal && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <h3 className="font-semibold text-lg text-destructive mb-2">Decline Booking</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Please provide a reason. This will initiate a refund process.
            </p>
            <textarea
              className="w-full rounded-md border border-border/80 bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="E.g., I have a family emergency..."
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
            />
            <div className="mt-4 rounded-lg bg-teal/10 p-3 border border-teal/20 text-xs text-teal">
              <strong>Tip:</strong> Suggest alternative times to the guest via chat to save the booking!
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowDeclineModal(false)} className="rounded-full">
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleAction("decline")}
                disabled={!declineReason.trim() || loadingAction === "decline"}
                className="rounded-full"
              >
                {loadingAction === "decline" && <Spinner className="size-3 mr-1 animate-spin" />}
                Confirm Decline
              </Button>
            </div>
          </div>
        </div>
      )}
      {expanded && <BookingExpandedDetails booking={booking} />}
    </div>
  )
}
