import { useEffect, useState, useCallback, useMemo } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { format } from "date-fns"
import {
 Plus,
 Pencil,
 Trash2,
 MapPin,
 Calendar,
 DollarSign,
 ShieldCheck,
 Users,
 TrendingUp,
 Eye,
 Clock,
 ArrowRight,
 MessageSquare,
 Lightbulb,
 Bell,
 Settings,
 Video,
 Menu,
 BadgeCheck,
 Loader2,
 CheckCircle2,
 ChevronRight,
 ChevronDown,
 ChevronUp,
 CreditCard,
 Wallet,
} from "lucide-react"
import { Switch } from "@/components/ui/switch"
import NotificationBell from "@/components/ui/NotificationBell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { SkeletonDashboard } from "@/components/ui/Skeleton"
import {
 Card,
 CardAction,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
} from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { BookingStatus, Tour, Booking, Profile } from "@/lib/types"
import { fetchToursByHostId, deleteTour, updateTour } from "@/lib/api/tours";
import { fetchHostByUserId, fetchBookingsByGuestId, fetchBookingsByHostId, fetchProfileById, updateHostSettings, type HostRecord } from "@/lib/api/hosts";
import { fetchHostSettings, fetchHostAvailability, updateHostAvailability } from "@/lib/api/availability";
import ReviewList from "@/components/ui/ReviewList";
import ReviewForm from "@/components/ui/ReviewForm";
import { updateBookingStatus } from "@/lib/api/bookings"
import { createOrGetDailyRoom } from "@/lib/api/daily"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { GlassmorphismSidebar } from "@/components/ui/GlassmorphismSidebar"
import { BorderGlow } from "@/components/ui/BorderGlow"
import { usePlatform } from "@/hooks/use-platform"
import { EditBookingModal } from "@/components/dashboard/EditBookingModal"
import { HostVerificationBanners } from "@/components/host/HostVerificationBanners"
import { TermsGateModal } from "@/components/auth/TermsGateModal"
import { TravelerMapDashboard } from "@/components/dashboard/TravelerMapDashboard"


function statusColorClass(status: BookingStatus) {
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

function statusLabel(status: BookingStatus) {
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


function StatCard({
 icon: Icon,
 label,
 value,
 accent,
}: {
 icon: React.ElementType
 label: string
 value: string
 accent?: boolean
}) {
 return (
 <BorderGlow
 edgeSensitivity={30}
 glowColor="183 70 25"
 backgroundColor="#16161A"
 borderRadius={16}
 glowRadius={40}
 glowIntensity={0.8}
 coneSpread={25}
 animated={false}
 colors={["#0D6F73", "#0D6F73", "#FFFFFE"]}
 className="w-full"
 >
 <Card className="border-0 bg-transparent shadow-none">
 <CardContent className="flex items-center gap-4 pt-6">
 <div
 className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
 accent ? "bg-teal/10" : "bg-primary/10"
 }`}
 >
 <Icon className={`size-5 ${accent ? "text-teal" : "text-primary"}`} />
 </div>
 <div>
 <p className="text-2xl font-bold text-white">{value}</p>
 <p className="text-sm text-gray-400">{label}</p>
 </div>
 </CardContent>
 </Card>
 </BorderGlow>
 )
}

function TourRow({
 tour,
 bookings = [],
 onRefresh,
}: {
 tour: Tour
 bookings?: Booking[]
 onRefresh?: () => void
}) {
 const navigate = useNavigate()
 const [updating, setUpdating] = useState(false)


 const bookingsCount = bookings.filter((b) => b.tour_id === tour.id).length
 
 const mockViews = tour.views || 0

 const handleTogglePublish = async () => {
 setUpdating(true)
 const newStatus = tour.status === "published" ? "draft" : "published"
 try {
 await updateTour(tour.id, { status: newStatus })
 toast.success(newStatus === "published" ? "Tour published successfully!" : "Tour saved to drafts.")
 if (onRefresh) onRefresh()
 } catch (err) {
 console.error(err)
 toast.error("Failed to toggle status.")
 } finally {
 setUpdating(false)
 }
 }

 const handleDelete = async () => {
 if (!window.confirm(`Are you sure you want to delete "${tour.title}"?`)) return
 setUpdating(true)
 try {
 await deleteTour(tour.id)
 toast.success("Tour deleted successfully!")
 if (onRefresh) onRefresh()
 } catch (err) {
 console.error(err)
 toast.error("Failed to delete tour.")
 } finally {
 setUpdating(false)
 }
 }

 const mainImage = tour.images && tour.images.length > 0
 ? tour.images[0]
 : "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80"

 const isPublished = tour.status === "published" || tour.is_published

 return (
 <div className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-card p-4 transition-all duration-300 hover:border-primary/30 hover:shadow-md md:flex-row md:items-center">
 {/* Tour Image */}
 <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted md:size-24 shrink-0">
 <img loading="lazy" decoding="async"
 src={mainImage}
 alt={tour.title}
 className="h-full w-full object-cover"
 />
 <Badge
 variant={isPublished ? "default" : "outline"}
 className={`absolute left-2 top-2 text-[9px] uppercase tracking-wider py-0.5 px-1.5 ${
 isPublished
 ? "bg-teal-500/90 text-white hover:bg-teal border-none"
 : "bg-black/60 text-white "
 }`}
 >
 {isPublished ? "Published" : "Draft"}
 </Badge>
 </div>

 {/* Info details */}
 <div className="min-w-0 flex-1 space-y-1">
 <div className="flex items-start justify-between gap-2">
 <h4 className="truncate text-base font-bold text-foreground">
 {tour.title}
 </h4>
 <span className="shrink-0 text-xs font-semibold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md capitalize">
 {tour.category}
 </span>
 </div>

 <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
 <span className="flex items-center gap-1">
 <Clock className="size-3.5" />
 {tour.duration_hours} hours
 </span>
 <span className="flex items-center gap-1">
 <DollarSign className="size-3.5" />
 {tour.currency} {tour.price.toLocaleString()}
 </span>
 <span className="flex items-center gap-1">
 <MapPin className="size-3.5 shrink-0" />
 <span className="truncate max-w-[150px]">{tour.location_name}</span>
 </span>
 </div>

 {/* Quick Stats Grid */}
 <div className="grid grid-cols-3 gap-2 border-t border-border/40 pt-2.5 mt-2 text-[11px] text-muted-foreground">
 <div className="flex items-center gap-1">
 <Users className="size-3.5 text-primary" />
 <span><strong>{bookingsCount}</strong> bookings</span>
 </div>
 <div className="flex items-center gap-1">
 <Eye className="size-3.5 text-teal" />
 <span><strong>{mockViews}</strong> views</span>
 </div>
 <div className="flex items-center gap-1">
 <ShieldCheck className="size-3.5 text-[#317978]" />
 <span><strong>{tour.rating}</strong> ({tour.review_count})</span>
 </div>
 </div>
 </div>

 {/* Action Buttons */}
 <div className="flex items-center gap-2 border-t border-border/40 pt-3 md:border-none md:pt-0 shrink-0">
 <Button
 size="sm"
 variant="outline"
 className="flex-1 md:flex-initial"
 onClick={() => navigate(`/host/tours/${tour.id}/edit`)}
 disabled={updating}
 >
 <Pencil className="size-3.5 mr-1" />
 Edit
 </Button>

 <Button
 size="sm"
 variant={isPublished ? "outline" : "default"}
 className={`flex-1 md:flex-initial ${
 !isPublished
 ? "bg-teal-500 hover:bg-teal-600 text-white"
 : "hover:bg-accent"
 }`}
 onClick={handleTogglePublish}
 disabled={updating}
 >
 {isPublished ? "Unpublish" : "Publish"}
 </Button>

 <Button
 size="sm"
 variant="ghost"
 className="text-destructive hover:bg-destructive/10"
 onClick={handleDelete}
 disabled={updating}
 >
 <Trash2 className="size-3.5" />
 </Button>
 </div>
 </div>
 )
}

function BookingExpandedDetails({ booking }: { booking: Booking }) {
 const history = Array.isArray(booking.status_history) && booking.status_history.length > 0
 ? booking.status_history
 : [
 { status: "pending", timestamp: booking.created_at || new Date().toISOString() },
 ...(booking.status !== "pending" ? [{ status: booking.status, timestamp: booking.updated_at || new Date().toISOString() }] : [])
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

function BookingRow({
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
      // Retrieve host payout account information
      const { data: hostProf } = await supabase
        .from("profiles")
        .select("id, full_name, phone, mpesa_phone")
        .eq("id", booking.host_id)
        .maybeSingle()

      const targetPhone = (hostProf as any)?.mpesa_phone || hostProf?.phone || booking.guest_phone
      const targetName = hostProf?.full_name || "Ausaguide Host"

      const totalBookingAmount = Number(booking.payment_amount || booking.total_price || 0)
      const hostCutAmount = Math.round(totalBookingAmount * 0.80)

      const { data, error: fnErr } = await supabase.functions.invoke("mpesa-b2c-payout", {
        body: {
          booking_id: booking.id,
          host_id: booking.host_id,
          amount: hostCutAmount,
          host_name: targetName,
          phone: targetPhone,
        },
      })
      if (fnErr) throw new Error(fnErr.message || "Payout failed")
      if (data?.error || data?.errorMessage) throw new Error(data.error || data.errorMessage)
      setPayoutDone(true)
      toast.success("Tour marked complete and M-Pesa payout initiated!")
      onRefresh?.()
    } catch (err: any) {
      toast.error(err?.message || "Failed to initiate host payout")
    } finally {
      setPayingOut(false)
    }
  }

 useEffect(() => {
 const startStr = booking.booking_time 
 ? `${booking.booking_date}T${booking.booking_time}` 
 : `${booking.booking_date}T09:00:00`
 const startTime = new Date(startStr).getTime()
 const durationHours = Number((booking.tour as any)?.duration_hours || 1)
 const scheduledEndTime = startTime + durationHours * 60 * 60 * 1000

 function updateTimer() {
 const now = Date.now()
 setCanConfirmCompletion(booking.status === "completed" || now >= scheduledEndTime)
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
 }, [booking.booking_date, booking.booking_time, booking.status, booking.tour])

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
              disabled={payingOut || payoutDone || !canConfirmCompletion}
              title={!canConfirmCompletion && !payoutDone ? "Available after tour ends" : undefined}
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

function PendingBookingRow({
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
 await onUpdateStatus(booking.id, action === "accept" ? "confirmed" : "declined", action === "decline" ? declineReason : undefined)
 if (action === "decline" && declineReason) {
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
 <span>
 Time: 10:00 AM
 </span>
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

function HostGamificationTips() {
 const tips = [
 "You get the most bookings between 2pm-4pm. Consider adding more slots then!",
 "Offering virtual tours increases your reach by 30%.",
 "Travelers love hosts with a 4.8+ rating. Keep up the great work!",
 ]
 const randomTip = tips[Math.floor(Math.random() * tips.length)]

 return (
 <Card className="border-teal/30 bg-gradient-to-br from-teal/10 to-primary/5">
 <CardContent className="flex items-start gap-4 p-4 sm:p-6">
 <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal/20">
 <Lightbulb className="size-5 text-teal" />
 </div>
 <div>
 <h3 className="font-bold text-foreground">Host Insight</h3>
 <p className="mt-1 text-sm text-muted-foreground">{randomTip}</p>
 </div>
 </CardContent>
 </Card>
 )
}

function HostSettingsPanel({ hostId, pendingCount }: { hostId: string, pendingCount: number }) {
 const [isBusy, setIsBusy] = useState(false)
 const [busyReason, setBusyReason] = useState("")
 const [guestLimit, setGuestLimit] = useState("5")
 const [reminderTime, setReminderTime] = useState("30")
 
 // Granular availability slots
 const [customAvailabilities, setCustomAvailabilities] = useState<{ day_of_week: number; start_time: string; end_time: string }[]>([])
 const [newSlotDay, setNewSlotDay] = useState<number>(1) // Monday
 const [newSlotStart, setNewSlotStart] = useState<string>("09:00")
 const [newSlotEnd, setNewSlotEnd] = useState<string>("17:00")
 
 const [loading, setLoading] = useState(true)
 const [saving, setSaving] = useState(false)

 useEffect(() => {
 async function load() {
 if (!hostId) return
 setLoading(true)
 const settings = await fetchHostSettings(hostId)
 if (settings) {
 setIsBusy(settings.is_busy)
 setBusyReason(settings.busy_reason || "")
 setReminderTime(settings.reminder_time.toString())
 }
 const availabilities = await fetchHostAvailability(hostId)
 if (availabilities.length > 0) {
 setGuestLimit(availabilities[0].guest_limit.toString())
 setCustomAvailabilities(availabilities.map(a => ({
 day_of_week: a.day_of_week,
 start_time: a.start_time.substring(0, 5),
 end_time: a.end_time.substring(0, 5)
 })))
 } else {
 setCustomAvailabilities([])
 }
 setLoading(false)
 }
 load()
 }, [hostId])

 function handleAddSlot() {
 if (!newSlotStart || !newSlotEnd) {
 alert("Please specify start and end times.")
 return
 }
 if (newSlotStart >= newSlotEnd) {
 alert("Start time must be before end time.")
 return
 }
 // Prevent exact duplicates
 const exists = customAvailabilities.some(
 a => a.day_of_week === newSlotDay && a.start_time === newSlotStart && a.end_time === newSlotEnd
 )
 if (exists) {
 alert("This slot already exists.")
 return
 }

 setCustomAvailabilities(prev => [
 ...prev,
 { day_of_week: newSlotDay, start_time: newSlotStart, end_time: newSlotEnd }
 ])
 }

 async function handleSave() {
 setSaving(true)
 try {
 await updateHostSettings(hostId, {
 reminder_time: parseInt(reminderTime, 10),
 notification_preferences: ["in_app"],
 is_busy: isBusy,
 busy_reason: isBusy ? busyReason : undefined,
 })

 const avs = customAvailabilities.map(a => ({
 day_of_week: a.day_of_week,
 start_time: a.start_time + ":00",
 end_time: a.end_time + ":00",
 guest_limit: parseInt(guestLimit, 10)
 }))

 await updateHostAvailability(hostId, avs)
 alert("Settings successfully saved to Supabase!")
 } catch (err) {
 console.error(err)
 alert("Failed to save settings.")
 } finally {
 setSaving(false)
 }
 }

 if (loading) return null;
 
 return (
 <Card>
 <CardHeader>
 <CardTitle className="flex items-center gap-2">
 <Settings className="size-5 text-primary" />
 Availability & Settings
 </CardTitle>
 <CardDescription>Configure your schedule, limits, and public status</CardDescription>
 </CardHeader>
 <CardContent className="space-y-6">
 
 {/* Busy Mode Toggle */}
 <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
 <div className="flex items-center justify-between">
 <div>
 <h4 className="font-semibold text-sm">Public "Busy" Mode</h4>
 <p className="text-xs text-muted-foreground">Pause new bookings temporarily</p>
 </div>
 <div className="flex items-center gap-2">
 <span className="text-xs font-medium">{isBusy ? "Busy" : "Available"}</span>
 <Switch
 checked={isBusy}
 onCheckedChange={(checked) => {
 if (checked && pendingCount > 0) {
 alert("You have pending bookings! Please communicate with travelers before going busy.")
 return
 }
 setIsBusy(checked)
 }}
 />
 </div>
 </div>
 {isBusy && (
 <div>
 <input 
 type="text" 
 placeholder="Reason (e.g., On a tour)" 
 value={busyReason}
 onChange={(e) => setBusyReason(e.target.value)}
 className="w-full rounded-md border border-border/80 bg-background px-3 py-2 text-xs" 
 />
 <p className="text-[10px] text-destructive mt-1">Travelers will see this status on your profile.</p>
 </div>
 )}
 </div>

 {/* Weekly Availability & Limits */}
 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
 <div className="space-y-2">
 <label className="text-xs font-semibold">Max Guests Per Session</label>
 <select 
 value={guestLimit} 
 onChange={(e) => setGuestLimit(e.target.value)}
 className="w-full rounded-md border border-border/80 bg-background px-3 py-2 text-sm"
 >
 {[1, 2, 3, 4, 5, 6, 8, 10, 15, 20].map(n => <option key={n} value={n}>{n} Guests</option>)}
 </select>
 </div>
 <div className="space-y-2">
 <label className="text-xs font-semibold">Booking Reminders</label>
 <div className="relative">
 <Bell className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
 <select 
 value={reminderTime} 
 onChange={(e) => setReminderTime(e.target.value)}
 className="w-full rounded-md border border-border/80 bg-background pl-9 pr-3 py-2 text-sm"
 >
 <option value="15">15 minutes before</option>
 <option value="30">30 minutes before</option>
 <option value="60">1 hour before</option>
 <option value="120">2 hours before</option>
 </select>
 </div>
 </div>
 </div>

 {/* Availability Schedule */}
 <div className="space-y-4 rounded-xl border border-border bg-muted/10 p-4">
 <label className="text-xs font-semibold block">Availability Slots (Custom Times)</label>
 <p className="text-[11px] text-muted-foreground -mt-2">Add the exact time ranges you are available to host tours.</p>
 
 {/* List of current slots */}
 {customAvailabilities.length === 0 ? (
 <p className="text-xs text-muted-foreground italic">No availability slots added yet. Travelers won't be able to book any tours with you!</p>
 ) : (
 <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
 {[...customAvailabilities]
 .sort((a, b) => {
 if (a.day_of_week !== b.day_of_week) return a.day_of_week - b.day_of_week
 return a.start_time.localeCompare(b.start_time)
 })
 .map((slot, index) => (
 <div key={index} className="flex items-center justify-between bg-background border border-border/60 p-2 rounded-lg text-xs">
 <span className="font-medium">
 {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][slot.day_of_week]}: {slot.start_time} - {slot.end_time}
 </span>
 <button
 type="button"
 onClick={() => {
 setCustomAvailabilities(prev => prev.filter((_) => {
 // Find index in original unsorted list to delete correctly
 const sorted = [...prev].sort((a, b) => {
 if (a.day_of_week !== b.day_of_week) return a.day_of_week - b.day_of_week
 return a.start_time.localeCompare(b.start_time)
 });
 const itemToDelete = sorted[index];
 return !(
 _.day_of_week === itemToDelete.day_of_week &&
 _.start_time === itemToDelete.start_time &&
 _.end_time === itemToDelete.end_time
 );
 }))
 }}
 className="text-destructive hover:underline text-[10px]"
 >
 Delete
 </button>
 </div>
 ))}
 </div>
 )}

 {/* Add Slot Form */}
 <div className="flex flex-wrap gap-2 items-end border-t border-border/60 pt-3">
 <div className="flex-1 min-w-[120px] space-y-1">
 <label className="text-[10px] text-muted-foreground uppercase font-semibold">Day</label>
 <select
 value={newSlotDay}
 onChange={e => setNewSlotDay(Number(e.target.value))}
 className="w-full rounded-md border border-border/80 bg-background px-2 py-1 text-xs"
 >
 {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day, idx) => (
 <option key={idx} value={idx}>{day}</option>
 ))}
 </select>
 </div>
 
 <div className="w-20 space-y-1">
 <label className="text-[10px] text-muted-foreground uppercase font-semibold">Start</label>
 <input
 type="time"
 value={newSlotStart}
 onChange={e => setNewSlotStart(e.target.value)}
 className="w-full rounded-md border border-border/80 bg-background px-2 py-1 text-xs"
 />
 </div>

 <div className="w-20 space-y-1">
 <label className="text-[10px] text-muted-foreground uppercase font-semibold">End</label>
 <input
 type="time"
 value={newSlotEnd}
 onChange={e => setNewSlotEnd(e.target.value)}
 className="w-full rounded-md border border-border/80 bg-background px-2 py-1 text-xs"
 />
 </div>

 <Button
 type="button"
 variant="outline"
 size="sm"
 onClick={handleAddSlot}
 className="text-xs h-7"
 >
 Add Slot
 </Button>
 </div>
 </div>

 <Button disabled={saving} className="w-full rounded-full" onClick={handleSave}>
 {saving ? "Saving..." : "Save Settings"}
 </Button>
 </CardContent>
 </Card>
 )
}


export function HostGuidanceChecklist({
  profile,
  tours = [],
}: {
  profile?: Profile | null
  tours?: Tour[]
}) {
  const navigate = useNavigate()

  // Step 1: Complete Profile (bio + avatar_url + location)
  const isProfileComplete = Boolean(profile?.bio && profile?.avatar_url && profile?.location)

  // Step 2: Add Payout Details (phone or payout_phone or mpesa_phone)
  const isPayoutComplete = Boolean(
    profile?.phone ||
    (profile as any)?.payout_phone ||
    (profile as any)?.mpesa_phone
  )

  // Step 3: Create your first tour
  const isTourCreated = tours.length > 0

  // Step 4: Publish Tour
  const isTourPublished = tours.some((t) => t.is_published === true || (t as any).is_active === true)

  const steps = [
    {
      id: "profile",
      title: "1. Complete Profile",
      desc: "Add your bio, avatar, and location.",
      completed: isProfileComplete,
      actionLabel: "Edit Profile",
      onClick: () => navigate("/settings"),
    },
    {
      id: "payout",
      title: "2. Add Payout Details",
      desc: "Link your M-Pesa line for 80% earnings.",
      completed: isPayoutComplete,
      actionLabel: "Payout Settings",
      onClick: () => navigate("/settings?tab=payout"),
    },
    {
      id: "create_tour",
      title: "3. Create your first tour",
      desc: "List your experience, itinerary, & price.",
      completed: isTourCreated,
      actionLabel: "Create Tour",
      onClick: () => navigate("/host/tours/new"),
    },
    {
      id: "publish_tour",
      title: "4. Publish Tour",
      desc: "Make your tour live to global travelers.",
      completed: isTourPublished,
      actionLabel: isTourCreated ? "Manage Tours" : "Create Tour",
      onClick: () => isTourCreated ? navigate("/host-dashboard?tab=tours") : navigate("/host/tours/new"),
    },
  ]

  const completedCount = steps.filter((s) => s.completed).length
  const progressPct = Math.round((completedCount / steps.length) * 100)

  return (
    <Card className="border-teal-500/30 bg-gradient-to-br from-teal-950/40 via-card to-background shadow-modern overflow-hidden">
      <CardHeader className="pb-3 border-b border-white/5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-teal-500/20 text-teal-400 text-xs font-bold">
                ✓
              </span>
              <CardTitle className="text-base font-bold text-white tracking-tight">
                Getting Started with Ausaguide
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-white/60">
              Follow this host checklist to launch your experiences and start earning.
            </CardDescription>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <span className="text-xs font-semibold text-teal-400">{completedCount} of 4 Completed ({progressPct}%)</span>
              <div className="w-28 h-2 rounded-full bg-black/40 overflow-hidden mt-1 border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-700"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {steps.map((step) => (
          <div
            key={step.id}
            onClick={step.onClick}
            className={cn(
              "p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group",
              step.completed
                ? "bg-teal-500/5 border-teal-500/20 hover:border-teal-500/40"
                : "bg-white/[0.02] border-white/10 hover:border-teal-500/30 hover:bg-white/[0.04]"
            )}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono text-white/40 uppercase tracking-wider">Step</span>
                {step.completed ? (
                  <span className="size-5 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center text-xs font-bold">✓</span>
                ) : (
                  <span className="size-5 rounded-full border border-white/20 text-white/30 flex items-center justify-center text-xs group-hover:border-teal-400 group-hover:text-teal-400">○</span>
                )}
              </div>
              <h4 className={cn("text-xs font-bold leading-tight", step.completed ? "text-teal-300" : "text-white")}>
                {step.title}
              </h4>
              <p className="text-[11px] text-white/50 mt-1 leading-relaxed">
                {step.desc}
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[11px]">
              <span className={cn("font-medium group-hover:underline", step.completed ? "text-teal-400/80" : "text-primary")}>
                {step.actionLabel}
              </span>
              <ChevronRight className="size-3 text-white/40 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export function HostDashboard({
 tours,
 bookings,
 onUpdateStatus,
}: {
 tours: Tour[]
 bookings: Booking[]
 onUpdateStatus: (id: string, status: BookingStatus) => Promise<void>
}) {
 const navigate = useNavigate()
 const handleChat = (b: Booking) => navigate(`/messages?bookingId=${b.id}`)
 const pending = bookings.filter((b) => b.status === "pending")
 const upcoming = bookings.filter((b) => b.status === "confirmed")
 const past = bookings.filter(
 (b) => b.status === "completed" || b.status === "declined",
 )
 const totalEarnings = bookings
 .filter((b) => b.status === "completed" || b.status === "confirmed")
 .reduce((sum, b) => sum + b.total_price, 0)
 const avgRating =
 tours.length > 0
 ? tours.reduce((sum, t) => sum + t.rating, 0) / tours.length
 : 0

 return (
 <div className="space-y-8">
 <HostGamificationTips />
 
 <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
 <StatCard icon={MapPin} label="Total Tours" value={tours.length.toString()} />
 <StatCard icon={Calendar} label="Total Bookings" value={bookings.length.toString()} />
 <StatCard
 icon={DollarSign}
 label="Total Earnings"
 value={`KSh ${totalEarnings.toLocaleString()}`}
 accent
 />
 <StatCard
 icon={ShieldCheck}
 label="Avg Rating"
 value={avgRating.toFixed(1)}
 accent
 />
 </div>

 {/* Pending Bookings */}
 <Card>
 <CardHeader>
 <CardTitle>Pending Bookings</CardTitle>
 <CardDescription>
 Booking requests requiring your confirmation
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-3">
 {pending.length === 0 ? (
 <p className="py-6 text-center text-sm text-muted-foreground">
 No pending booking requests.
 </p>
 ) : (
 pending.map((b) => (
 <PendingBookingRow
 key={b.id}
 booking={b}
 onUpdateStatus={onUpdateStatus}
 onChat={handleChat}
 />
 ))
 )}
 </CardContent>
 </Card>

 {/* Tours */}
 <Card>
 <CardHeader>
 <CardTitle>Your Tours</CardTitle>
 <CardDescription>
 Manage your listed experiences
 </CardDescription>
 <CardAction>
                <Button size="sm" className="rounded-full" onClick={() => navigate("/host/tours/new")}>
                  <Plus className="size-4" />
                  Add Tour
                </Button>
              </CardAction>
 </CardHeader>
 <CardContent className="space-y-3">
 {tours.length === 0 ? (
 <div className="py-6 text-center space-y-3">
 <p className="text-sm text-muted-foreground">No tours yet.</p>
 <Button size="sm" variant="outline" className="rounded-full" onClick={() => navigate("/host/tours/new")}>
 <Plus className="mr-2 size-4" />
 Add New Tour
 </Button>
 </div>
 ) : (
 tours.map((t) => <TourRow key={t.id} tour={t} />)
 )}
 </CardContent>
 </Card>

 {/* Bookings */}
 <Card>
 <CardHeader>
 <CardTitle>Upcoming Bookings</CardTitle>
 <CardDescription>
 Guests who have booked your tours
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-3">
 {upcoming.length === 0 ? (
 <p className="py-6 text-center text-sm text-muted-foreground">
 No upcoming bookings yet.
 </p>
 ) : (
 upcoming.map((b) => (
 <BookingRow key={b.id} booking={b} onChat={handleChat} />
 ))
 )}
 </CardContent>
 </Card>

 {past.length > 0 && (
 <Card>
 <CardHeader>
 <CardTitle>Past Bookings</CardTitle>
 <CardDescription>Previously completed trips</CardDescription>
 </CardHeader>
 <CardContent className="space-y-3">
 {past.map((b) => (
 <BookingRow key={b.id} booking={b} onChat={handleChat} />
 ))}
 </CardContent>
 </Card>
 )}
 </div>
 )
}

function UrgentRequestsSection({
 requests,
 hostId,
 onRefresh,
 onChat,
}: {
 requests: any[]
 hostId: string
 onRefresh: () => void
 onChat: (travelerId: string, travelerName: string) => void
}) {
 const [loadingId, setLoadingId] = useState<string | null>(null)

 const handleAccept = async (requestId: string, price?: number) => {
 setLoadingId(requestId)
 try {
 const { acceptUrgentRequest } = await import("@/lib/api/urgent-match")
 const result = await acceptUrgentRequest(requestId, hostId, price)
 if (result.success) {
 toast.success(result.message)
 onRefresh()
 } else {
 toast.error(result.message)
 }
 } catch (err: any) {
 toast.error(err.message || "Failed to accept request.")
 } finally {
 setLoadingId(null)
 }
 }

 const handleDecline = async (requestId: string) => {
 setLoadingId(requestId)
 try {
 const { declineUrgentRequest } = await import("@/lib/api/urgent-match")
 await declineUrgentRequest(requestId, hostId)
 toast.success("Request declined.")
 onRefresh()
 } catch (err: any) {
 toast.error(err.message || "Failed to decline request.")
 } finally {
 setLoadingId(null)
 }
 }

 const filteredRequests = requests.filter(req => {
 const expiresAt = new Date(req.expires_at).getTime()
 return expiresAt > Date.now()
 })

 if (filteredRequests.length === 0) return null

 return (
 <Card className="border-brand/30 bg-card shadow-modern border rounded-2xl">
 <CardHeader className="pb-2">
 <CardTitle className="text-foreground font-bold text-base flex items-center gap-1.5">
 <Bell className="size-4 text-brand inline shrink-0 animate-bounce" />
 Incoming Urgent Matches Near You!
 </CardTitle>
 <CardDescription className="text-muted-foreground text-xs font-medium">
 Match with travelers looking for immediate guides within 5km. Respond before expiry!
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 {filteredRequests.map((req) => (
 <UrgentRequestCardItem
 key={req.id}
 req={req}
 loadingId={loadingId}
 onChat={onChat}
 onDecline={handleDecline}
 onAccept={handleAccept}
 onRefresh={onRefresh}
 />
 ))}
 </CardContent>
 </Card>
 )
}

function UrgentRequestCardItem({
 req,
 loadingId,
 onChat,
 onDecline,
 onAccept,
 onRefresh,
}: {
 req: any
 loadingId: string | null
 onChat: (travelerId: string, travelerName: string) => void
 onDecline: (requestId: string) => void
 onAccept: (requestId: string, price?: number) => void
 onRefresh: () => void
}) {
 const expiresAt = new Date(req.expires_at).getTime()
 const [timeLeft, setTimeLeft] = useState(Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)))

 useEffect(() => {
 const interval = setInterval(() => {
 const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
 setTimeLeft(remaining)
 if (remaining <= 0) {
 clearInterval(interval)
 onRefresh()
 }
 }, 1000)
 return () => clearInterval(interval)
 }, [expiresAt, onRefresh])

 if (timeLeft <= 0) return null

 return (
 <div className="border border-border bg-secondary/40 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-colors">
 <div className="space-y-1">
 <p className="font-bold text-foreground text-sm">
 Traveler: {req.traveler?.full_name || "Anonymous Traveler"}
 </p>
 <div className="flex flex-wrap gap-2 text-xs text-muted-foreground font-medium">
 <span className="bg-brand/15 text-brand px-2 py-0.5 rounded-full capitalize font-semibold">
 {req.experience_type?.join(", ") || "General"}
 </span>
 <span className="font-semibold text-emerald-600">
 Budget: {req.budget ? `KSh ${req.budget.toLocaleString()}/hr` : "N/A"}
 </span>
 </div>
 <p className="text-[10px] text-rose-500 font-mono font-bold">
 Expires in: {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
 </p>
 </div>
 <div className="flex gap-2 w-full sm:w-auto">
 <Button
 type="button"
 size="sm"
 variant="ghost"
 onClick={() => onChat(req.traveler_id, req.traveler?.full_name || "Traveler")}
 disabled={loadingId !== null}
 className="flex-1 sm:flex-initial text-brand hover:text-brand hover:bg-brand/15 rounded-xl font-semibold"
 >
 <MessageSquare className="size-4 mr-1" />
 Chat
 </Button>
 <Button
 type="button"
 size="sm"
 variant="outline"
 onClick={() => onDecline(req.id)}
 disabled={loadingId !== null}
 className="flex-1 sm:flex-initial border-border text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl font-semibold"
 >
 Decline
 </Button>
 <Button
 type="button"
 size="sm"
 onClick={() => {
 const priceStr = window.prompt("Enter negotiated price (KES / KSh):", String(req.budget || 3125))
 if (priceStr === null) return
 const price = parseFloat(priceStr)
 if (isNaN(price) || price <= 0) {
 toast.error("Please enter a valid price.")
 return
 }
 onAccept(req.id, price)
 }}
 disabled={loadingId !== null}
 className="flex-1 sm:flex-initial bg-gradient-to-r from-[#0B3037] to-[#0D6F73] hover:from-[#0B3037] hover:to-[#0D6F73] text-white font-bold"
 >
 {loadingId === req.id ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
 Accept Match
 </Button>
 </div>
 </div>
 )
}

export function TravelerDashboard({
  bookings = [],
  onChat,
  onRefresh,
}: {
  bookings?: Booking[]
  onChat?: (booking: Booking) => void
  onRefresh?: () => void
}) {
  const upcoming = bookings.filter(
    (b) => b.status === "confirmed" || b.status === "pending",
  )
  const past = bookings.filter(
    (b) => b.status === "completed" || b.status === "declined",
  )
  const totalSpent = bookings.reduce((sum, b) => sum + b.total_price, 0)

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard icon={Calendar} label="Upcoming" value={upcoming.length.toString()} />
        <StatCard icon={Clock} label="Past Trips" value={past.length.toString()} accent />
        <StatCard
          icon={TrendingUp}
          label="Total Spent"
          value={`KSh ${totalSpent.toLocaleString()}`}
        />
      </div>

      {/* Upcoming */}
      <Card>
        <CardHeader>
          <CardTitle>Upcoming Tours</CardTitle>
          <CardDescription>Your scheduled experiences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {upcoming.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No upcoming tours yet
            </p>
          ) : (
            upcoming.map((b) => (
              <BookingRow key={b.id} booking={b} showTour onChat={onChat} onRefresh={onRefresh} />
            ))
          )}
        </CardContent>
      </Card>

      {/* Past trips */}
      <Card>
        <CardHeader>
          <CardTitle>Past Trips</CardTitle>
          <CardDescription>
            Your completed experiences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {past.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No past trips yet.
            </p>
          ) : (
            past.map((b) => (
              <BookingRow key={b.id} booking={b} showTour onChat={onChat} onRefresh={onRefresh} />
            ))
          )}
        </CardContent>
      </Card>

 {/* CTA */}
 <div className="flex justify-center">
 <Link to="/tours">
 <Button variant="outline" className="rounded-full">
 View All Tours
 <ArrowRight className="size-4" />
 </Button>
 </Link>
 </div>
 </div>
 )
}

export default function DashboardPage() {
 const navigate = useNavigate();
 const [searchParams, setSearchParams] = useSearchParams()
 const platform = usePlatform()
 const [userRoleState, setUserRoleState] = useState<string>(() => localStorage.getItem("user_role") || "traveler");
 const userId = localStorage.getItem("user_id");
 const [sidebarOpen, setSidebarOpen] = useState(false)
 const [termsAgreed, setTermsAgreed] = useState(() => {
  const local = localStorage.getItem("terms_agreed") === "true" || localStorage.getItem("terms_accepted") === "true"
  const userSpecific = userId ? localStorage.getItem(`terms_agreed_${userId}`) === "true" : false
  return local || userSpecific
 })

 const [view, setView] = useState<string>(() => {
 if (userRoleState === "host") {
 const tab = searchParams.get("tab")
 if (tab && ["dashboard", "tours", "bookings", "reviews", "settings"].includes(tab)) {
 return tab
 }
 return "dashboard"
 }
 return "traveler";
 });
 
 const [hostProfile, setHostProfile] = useState<Profile | null>(null);
 const [travelerProfile, setTravelerProfile] = useState<Profile | null>(null);
 const [hostRecord, setHostRecord] = useState<HostRecord | null>(null);
 const [hostTours, setHostTours] = useState<Tour[]>([]);
 const [hostBookings, setHostBookings] = useState<Booking[]>([]);
 const [travelerBookings, setTravelerBookings] = useState<Booking[]>([]);
 const [loading, setLoading] = useState(true);
 const [urgentRequests, setUrgentRequests] = useState<any[]>([]);

 const fetchPendingUrgent = useCallback(async () => {
   if (!userId || userRoleState !== "host") return
   const now = new Date().toISOString()
   try {
     const { data, error } = await supabase
       .from("urgent_requests")
       .select("*, traveler:profiles!urgent_requests_traveler_id_fkey(*)")
       .eq("status", "pending")
       .gt("expires_at", now)
       .order("created_at", { ascending: false })

     if (!error && data) {
       setUrgentRequests(data)
       return
     }

     const { data: rawData, error: rawError } = await supabase
       .from("urgent_requests")
       .select("id, traveler_id, tour_id, title, description, preferred_date, budget, currency, status, expires_at, created_at")
       .eq("status", "pending")
       .gt("expires_at", now)
       .order("created_at", { ascending: false })

     if (rawError || !rawData || rawData.length === 0) {
       setUrgentRequests([])
       return
     }

     const travelerIds = Array.from(new Set(rawData.map((r: any) => r.traveler_id).filter(Boolean)))
     let profilesMap: Record<string, any> = {}
     if (travelerIds.length > 0) {
       const { data: profiles } = await supabase
         .from("profiles")
         .select("id, full_name, avatar_url, email, phone")
         .in("id", travelerIds)
       if (profiles) {
         profilesMap = Object.fromEntries(profiles.map((p) => [p.id, p]))
       }
     }

     const enriched = rawData.map((r: any) => ({
       ...r,
       traveler: profilesMap[r.traveler_id] || { full_name: "Traveler" },
     }))

     setUrgentRequests(enriched)
   } catch (err) {
     console.error("Error fetching pending urgent requests:", err)
     setUrgentRequests([])
   }
 }, [userId, userRoleState])

 useEffect(() => {
   if (userRoleState !== "host" || !userId) return

   fetchPendingUrgent()

   const channel = supabase
     .channel(`urgent_requests_dashboard_${userId}`)
     .on(
       "postgres_changes",
       { event: "*", schema: "public", table: "urgent_requests" },
       (payload: any) => {
         const updated = payload.new || payload.old
         // If a request was cancelled, accepted, or expired, immediately purge it from view
         if (updated && (updated.status !== "pending" || payload.eventType === "DELETE")) {
           setUrgentRequests((prev) => prev.filter((r) => r.id !== updated.id))
         }
         fetchPendingUrgent()
       }
     )
      .subscribe()

    const interval = setInterval(fetchPendingUrgent, 3500)

    return () => {
      clearInterval(interval)
      channel.unsubscribe()
      supabase.removeChannel(channel)
    }
 }, [userId, userRoleState, fetchPendingUrgent])

 const refreshHostTours = async () => {
 if (userId) {
 try {
 const tours = await fetchToursByHostId(userId)
 setHostTours(tours)
 } catch (err) {
 console.error(err)
 }
 }
 }
 const [error, setError] = useState<string | null>(null);
 const handleChatClick = (b: Booking) => navigate(`/messages?bookingId=${b.id}`);
 const [unreadNotifications, setUnreadNotifications] = useState<number>(0);

 // Collapsible states for unified mobile host dashboard
 const [recentTransactionsOpen, setRecentTransactionsOpen] = useState(true);
 const [myToursOpen, setMyToursOpen] = useState(true);
 const [bookingsOpen, setBookingsOpen] = useState(true);
 const [profileSettingsOpen, setProfileSettingsOpen] = useState(true);
 const [reviewsOpen, setReviewsOpen] = useState(false);

 useEffect(() => {
 if (userRoleState === "host") {
 const tab = searchParams.get("tab")
 if (tab) {
 setView(tab)
 if (tab === "tours") setMyToursOpen(true)
 if (tab === "bookings") setBookingsOpen(true)
 if (tab === "settings") setProfileSettingsOpen(true)
 if (tab === "reviews") setReviewsOpen(true)
 }
 }
 }, [searchParams, userRoleState])

 const loadDashboard = useCallback(async () => {
 try {
 if (!userId) {
 setError("No user ID found. Please log in.")
 setLoading(false)
 return
 }

 const profile = await fetchProfileById(userId)
 if (!profile) {
 setError("User profile not found in database.")
 setLoading(false)
 return
 }

 // Sync role in localStorage and state
 if (profile.role !== userRoleState) {
 localStorage.setItem("user_role", profile.role)
 setUserRoleState(profile.role)
 }

 setTravelerProfile(profile)

 // Fetch notifications for the user
 const { data: notifData } = await supabase
 .from("notifications")
 .select("id, read, message, created_at")
 .eq("user_id", profile.id)
 .order("created_at", { ascending: false })
 
 if (notifData) {
 setUnreadNotifications(notifData.filter(n => !n.read).length)
 }

 if (profile.role === "host") {
 setHostProfile(profile)
 let hostRec = await fetchHostByUserId(profile.id)

      if (!hostRec) {
        try {
          const { data: createdHost } = await supabase
            .from("hosts")
            .upsert({
              user_id: profile.id,
              full_name: profile.full_name || "Ausaguide Host",
              email: profile.email || "",
              city: profile.location || "Nairobi",
              host_type: (profile.host_type || profile.host_tier || "local_host") as any,
              bio: profile.bio || "Local host on Ausaguide.",
              status: "approved",
            }, { onConflict: "user_id" })
            .select()
            .maybeSingle()

          if (createdHost) {
            hostRec = createdHost as HostRecord
          }
        } catch (e) {
          console.warn("[loadDashboard] Auto-create host record non-fatal:", e)
        }
      }

      const effectiveHostRecord: HostRecord = hostRec || {
        id: profile.id,
        user_id: profile.id,
        full_name: profile.full_name || "Ausaguide Host",
        email: profile.email || "",
        city: profile.location || "Nairobi",
        host_type: (profile.host_type || profile.host_tier || "local_host") as any,
        bio: profile.bio || "",
        id_upload_url: null,
        license_upload_url: null,
        rejection_reason: null,
        status: "approved",
        created_at: profile.created_at || new Date().toISOString(),
        reviewed_at: new Date().toISOString(),
      }
      setHostRecord(effectiveHostRecord)
 
 const [tours, bookings] = await Promise.all([
 fetchToursByHostId(profile.id),
 fetchBookingsByHostId(profile.id),
 ])
 setHostTours(tours)
 setHostBookings(bookings)
 }

 const bookings = await fetchBookingsByGuestId(profile.id)
 setTravelerBookings(bookings)
 } catch (err) {
 console.error("[loadDashboard] Error loading dashboard:", err)
 setError(err instanceof Error ? err.message : "Failed to load dashboard")
 } finally {
 setLoading(false)
 }
 }, [userId, userRoleState])

 useEffect(() => {
 if (userRoleState === "admin") {
 navigate("/admin");
 return;
 }

 loadDashboard()

 // Subscribe to bookings updates in real-time
 const bookingChannel = supabase
 .channel(`bookings-updates-${userId || "anon"}`)
 .on(
 "postgres_changes",
 { event: "*", schema: "public", table: "bookings" },
 () => {
 loadDashboard()
 }
 )
 .subscribe()

 // Subscribe to notifications inserts
 const notifChannel = supabase
 .channel(`notifications-updates-${userId || "anon"}`)
 .on(
 "postgres_changes",
 { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
 () => {
 loadDashboard()
 }
 )
 .subscribe()

 return () => {
 bookingChannel.unsubscribe()
 notifChannel.unsubscribe()
 supabase.removeChannel(bookingChannel)
 supabase.removeChannel(notifChannel)
 }
 }, [userRoleState, navigate, loadDashboard, userId])

 // Force Re-fetch on Dashboard Load
 useEffect(() => {
 async function forceFetchProfile() {
 if (!userId) return
 try {
 const { data, error } = await supabase
 .from("profiles")
 .select("verified_guide, host_tier, license_status, verification_status, is_verified, status, role")
 .eq("id", userId)
 .single()
 
 if (!error && data) {
 setHostProfile(prev => prev ? { ...prev, ...data } : data as any)
 }
 } catch (err) {
 console.error("Force fetch profile error:", err)
 }
 }
 forceFetchProfile()
 }, [userId])

 // Real-time updates via discrete profile channel
 useEffect(() => {
 if (!userId) return

 const existingChannels = supabase.getChannels()
 existingChannels
 .filter((ch) => ch.topic.includes(`profile:${userId}`))
 .forEach((ch) => supabase.removeChannel(ch))

 const channel = supabase
 .channel(`profile:${userId}`)
 .on(
 "postgres_changes",
 { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${userId}` },
 () => {
 loadDashboard()
 }
 )
 .subscribe()

 return () => {
 channel.unsubscribe()
 supabase.removeChannel(channel)
 }
 }, [userId, loadDashboard])

 async function handleUpdateBookingStatus(bookingId: string, status: BookingStatus, reason?: string) {
 try {
 const updated = await updateBookingStatus(bookingId, status, reason)
 setHostBookings((prev) =>
 prev.map((b) => (b.id === bookingId ? { ...b, status: updated.status, decline_reason: updated.decline_reason } : b))
 )
 toast.success(`Booking ${status === "confirmed" ? "confirmed" : status === "declined" ? "declined" : "updated"} successfully!`)
 } catch (err: any) {
 console.error("Failed to update booking status:", err)
 toast.error(`Error: ${err.message || "Failed to update booking"}`)
 }
 loadDashboard()
 }

 const profile = hostProfile || travelerProfile

 // Memoize all booking-derived values to prevent recalculation on every 1-second timer tick
 const pendingBookings = useMemo(() => hostBookings.filter((b) => b.status === "pending"), [hostBookings])
 const confirmedBookings = useMemo(() => hostBookings.filter((b) => b.status === "confirmed"), [hostBookings])
 const completedBookings = useMemo(() => hostBookings.filter((b) => b.status === "completed"), [hostBookings])
 const pastBookings = useMemo(() => hostBookings.filter((b) => b.status === "completed" || b.status === "declined"), [hostBookings])
 const totalEarnings = useMemo(() => completedBookings.reduce((sum, b) => sum + (b.payment_amount || b.total_price || 0), 0), [completedBookings])
 const recentSortedBookings = useMemo(() =>
  [...hostBookings].sort((a, b) => new Date(b.created_at || b.booking_date).getTime() - new Date(a.created_at || a.booking_date).getTime()).slice(0, 5),
  [hostBookings]
 )
 const pendingCount = pendingBookings.length

 function handleViewChange(v: string) {
 if (v === "earnings") {
 navigate("/host/earnings")
 return
 }
 setView(v)
 if (userRoleState === "host") {
 setSearchParams({ tab: v })
 }
 }

 if (!termsAgreed) {
  return <TermsGateModal userId={userId || ""} onAgreed={() => setTermsAgreed(true)} />
 }

 return (
 <div
 className={cn(
 "min-h-screen bg-background",
 platform.isLowEndDevice && "low-end-device",
 platform.isIOS && "is-ios",
 platform.isAndroid && "is-android"
 )}
 style={{ paddingBottom: platform.isIOS ? "env(safe-area-inset-bottom, 0px)" : undefined }}
 >
 <div className="pointer-events-none fixed inset-0 overflow-hidden">
 <div className="absolute -top-40 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-primary/8 blur-3xl" />
 </div>

 {/* Glassmorphism Sidebar — controlled drawer */}
 <GlassmorphismSidebar
 isOpen={sidebarOpen}
 onClose={() => setSidebarOpen(false)}
 view={view}
 onViewChange={handleViewChange}
 profile={profile}
 userRole={userRoleState}
 pendingCount={pendingCount}
 unreadNotifications={unreadNotifications}
 />

 {/* Main content — full width, sidebar no longer takes permanent space */}
 <div className="relative z-10">
 <div className="mx-auto max-w-5xl px-4 pt-6 sm:pt-8 pb-16">
 {/* Page header */}
 <div className="mb-8 flex flex-col gap-1">
 <div className="flex items-center justify-between gap-3 mb-2 flex-wrap sm:flex-nowrap">
 <div className="flex items-center gap-3">
 <h1 className="text-2xl font-bold tracking-tight text-foreground">
 Welcome back, {profile?.full_name ? profile.full_name.split(" ")[0] : "there"}
 </h1>
 </div>

 {/* Top-Right Header Actions (Bell + Role Switch + Avatar + Menu) */}
 <div className="flex items-center gap-3 ml-auto sm:ml-0">
 {userRoleState === "host" && (
 <Button
 onClick={loadDashboard}
 variant="outline"
 size="sm"
 className="h-9 rounded-xl border-border bg-card shadow-modern text-xs font-semibold text-foreground hover:text-primary hover:border-primary/40 transition-all duration-200"
 >
 Refresh Status
 </Button>
 )}
 {userId && <NotificationBell />}

 {profile?.avatar_url && (
 <Link to="/profile/edit" title="Edit Profile">
 <img loading="lazy" decoding="async"
 src={profile.avatar_url}
 alt={profile.full_name}
 className="size-8 rounded-full object-cover border border-primary/20 hover:border-primary/50 transition-all cursor-pointer shadow-sm hover:scale-105"
 />
 </Link>
 )}

 <button
 onClick={() => setSidebarOpen(true)}
 aria-label="Open navigation"
 className="flex size-9 items-center justify-center rounded-xl border border-border bg-card shadow-modern text-foreground hover:text-primary hover:border-primary/40 transition-all duration-200"
 >
 <Menu className="size-5" />
 </button>
 </div>
 </div>
 <p className="text-sm text-muted-foreground">
 {userRoleState === "host"
 ? "Manage your tours and bookings"
 : "Track your upcoming adventures"}
 </p>
 </div>

 {loading ? (
 <div className="animate-in fade-in duration-300">
 <SkeletonDashboard role={userRoleState} />
 </div>
 ) : error ? (
 <div className="py-16 text-center animate-in fade-in duration-300">
 <p className="text-lg font-semibold text-foreground">Could not load dashboard</p>
 <p className="mt-2 text-sm text-muted-foreground">{error}</p>
 </div>
 ) : userRoleState === "host" ? (
 <div className="space-y-6 animate-in fade-in duration-300">
 {/* Host Header Greeting */}
 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-1">
 <div>
 <h2 className="text-2xl font-black tracking-tight text-foreground">
 {(() => {
 const hour = new Date().getHours()
 if (hour < 12) return "Good Morning"
 if (hour < 18) return "Good Afternoon"
 return "Good Evening"
 })()}, {profile?.full_name ? profile.full_name.split(" ")[0] : "Host"}
 </h2>
 <p className="text-xs text-muted-foreground mt-0.5">
 Here is your daily hosting overview and performance activity.
 </p>
 </div>
 </div>

 <HostVerificationBanners profile={profile} onRefresh={loadDashboard} />

 <UrgentRequestsSection
 requests={urgentRequests}
 hostId={userId || ""}
 onRefresh={fetchPendingUrgent}
 onChat={(travelerId) => {
 navigate(`/messages?userId=${travelerId}`)
 }}
 />

 {/* Top Card: Total Balance (Host Earnings) */}
 <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900 via-teal-950 to-zinc-950 p-6 sm:p-8 text-white shadow-xl border border-teal-500/30">
 <div className="flex items-center justify-between">
 <div>
 <span className="text-xs font-semibold uppercase tracking-wider text-teal-300/80">Total Balance</span>
 <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-white mt-1">
 KES {totalEarnings.toLocaleString()}
 </h3>
 </div>
 <div className="size-12 rounded-2xl bg-teal-500/20 border border-teal-400/20 flex items-center justify-center text-teal-300 shadow-inner">
 <Wallet className="size-6" />
 </div>
 </div>
 <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-teal-200/80 pt-4 border-t border-teal-800/40">
 <div className="flex items-center gap-1.5">
 <CheckCircle2 className="size-3.5 text-teal-400" />
 <span>{completedBookings.length} completed tours</span>
 </div>
 {pendingBookings.length > 0 && (
 <div className="flex items-center gap-1.5 text-amber-300">
 <Clock className="size-3.5 text-amber-400" />
 <span>{pendingBookings.length} pending confirmation</span>
 </div>
 )}
 </div>
 </div>

 {/* Quick Action Buttons */}
 <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
 <Button
 onClick={() => navigate("/host/tours/new")}
 className="h-12 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
 >
 <Plus className="size-4" />
 <span>Create Tour</span>
 </Button>

 <Button
 onClick={() => {
 setBookingsOpen(true)
 const el = document.getElementById("host-bookings-card")
 if (el) el.scrollIntoView({ behavior: "smooth" })
 }}
 variant="outline"
 className="h-12 rounded-2xl border-border/80 bg-card hover:bg-accent font-bold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
 >
 <Calendar className="size-4 text-primary" />
 <span>View Bookings</span>
 {pendingBookings.length > 0 && (
 <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500 text-white">
 {pendingBookings.length}
 </span>
 )}
 </Button>

 <Button
 onClick={() => navigate(profile?.id ? `/host/${profile.id}` : "/tours")}
 variant="outline"
 className="h-12 rounded-2xl border-border/80 bg-card hover:bg-accent font-bold text-sm shadow-sm col-span-2 sm:col-span-1 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
 >
 <Eye className="size-4 text-primary" />
 <span>Public Profile</span>
 </Button>
 </div>

 {/* Card 1: Collapsible Recent Transactions */}
 <Card className="rounded-3xl border border-border/70 shadow-modern overflow-hidden">
 <CardHeader
 className="cursor-pointer hover:bg-muted/30 transition-colors py-4 px-6 flex flex-row items-center justify-between space-y-0"
 onClick={() => setRecentTransactionsOpen(!recentTransactionsOpen)}
 >
 <div className="flex items-center gap-2.5">
 <div className="p-2 rounded-xl bg-primary/10 text-primary">
 <CreditCard className="size-4" />
 </div>
 <div>
 <CardTitle className="text-base font-bold">Recent Transactions</CardTitle>
 <CardDescription className="text-xs">Latest booking revenues and activity</CardDescription>
 </div>
 </div>
 <Button variant="ghost" size="icon" className="size-8 rounded-full">
 {recentTransactionsOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
 </Button>
 </CardHeader>
 {recentTransactionsOpen && (
 <CardContent className="px-6 pb-6 pt-2 divide-y divide-border/40">
 {hostBookings.length === 0 ? (
 <p className="py-6 text-center text-sm text-muted-foreground">No transaction history yet.</p>
 ) : (
 recentSortedBookings.map((b) => (
 <div key={b.id} className="py-3 flex items-center justify-between text-sm">
 <div className="space-y-0.5">
 <div className="font-semibold text-foreground">{b.tour?.title || "Experience Booking"}</div>
 <div className="text-xs text-muted-foreground">Guest: {b.guest_name} · {format(new Date(b.booking_date), "MMM d, yyyy")}</div>
 </div>
 <div className="text-right">
 <div className="font-bold text-foreground">
 {b.currency || "KES"} {(b.payment_amount || b.total_price || 0).toLocaleString()}
 </div>
 <Badge variant={b.status === "completed" ? "default" : b.status === "confirmed" ? "secondary" : "outline"} className="text-[10px] capitalize">
 {b.status}
 </Badge>
 </div>
 </div>
 ))
 )}
 </CardContent>
 )}
 </Card>

 {/* Card 2: Collapsible My Tours */}
 <Card className="rounded-3xl border border-border/70 shadow-modern overflow-hidden">
 <CardHeader
 className="cursor-pointer hover:bg-muted/30 transition-colors py-4 px-6 flex flex-row items-center justify-between space-y-0"
 onClick={() => setMyToursOpen(!myToursOpen)}
 >
 <div className="flex items-center gap-2.5">
 <div className="p-2 rounded-xl bg-primary/10 text-primary">
 <MapPin className="size-4" />
 </div>
 <div>
 <CardTitle className="text-base font-bold">My Tours</CardTitle>
 <CardDescription className="text-xs">Manage your {hostTours.length} listed experiences</CardDescription>
 </div>
 </div>
 <div className="flex items-center gap-2">
 <Button size="sm" className="rounded-full h-8 text-xs font-semibold" onClick={(e) => { e.stopPropagation(); navigate("/host/tours/new") }}>
 <Plus className="size-3.5 mr-1" /> Add
 </Button>
 <Button variant="ghost" size="icon" className="size-8 rounded-full">
 {myToursOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
 </Button>
 </div>
 </CardHeader>
 {myToursOpen && (
 <CardContent className="px-6 pb-6 pt-2 space-y-3">
 {hostTours.length === 0 ? (
 <div className="py-6 text-center space-y-3">
 <p className="text-sm text-muted-foreground">No tours listed yet.</p>
 <Button size="sm" variant="outline" className="rounded-full" onClick={() => navigate("/host/tours/new")}>
 <Plus className="mr-2 size-4" />
 Add New Tour
 </Button>
 </div>
 ) : (
 hostTours.map((t) => <TourRow key={t.id} tour={t} bookings={hostBookings} onRefresh={refreshHostTours} />)
 )}
 </CardContent>
 )}
 </Card>

 {/* Card 3: Collapsible My Bookings */}
 <div id="host-bookings-card">
 <Card className="rounded-3xl border border-border/70 shadow-modern overflow-hidden">
 <CardHeader
 className="cursor-pointer hover:bg-muted/30 transition-colors py-4 px-6 flex flex-row items-center justify-between space-y-0"
 onClick={() => setBookingsOpen(!bookingsOpen)}
 >
 <div className="flex items-center gap-2.5">
 <div className="p-2 rounded-xl bg-primary/10 text-primary">
 <Calendar className="size-4" />
 </div>
 <div>
 <CardTitle className="text-base font-bold flex items-center gap-2">
 My Bookings
 {pendingBookings.length > 0 && (
 <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500 text-white animate-pulse">
 {pendingBookings.length} pending
 </span>
 )}
 </CardTitle>
 <CardDescription className="text-xs">Guest reservations requiring confirmation & upcoming tours</CardDescription>
 </div>
 </div>
 <Button variant="ghost" size="icon" className="size-8 rounded-full">
 {bookingsOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
 </Button>
 </CardHeader>
 {bookingsOpen && (
 <CardContent className="px-6 pb-6 pt-2 space-y-6">
 {pendingBookings.length > 0 && (
 <div className="space-y-3">
 <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
 <Clock className="size-3.5" /> Pending Confirmation
 </h4>
 {pendingBookings.map((b) => (
 <PendingBookingRow
 key={b.id}
 booking={b}
 onUpdateStatus={handleUpdateBookingStatus}
 onChat={handleChatClick}
 />
 ))}
 </div>
 )}

 <div className="space-y-3">
 <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
 <Calendar className="size-3.5" /> Confirmed & Upcoming
 </h4>
 {confirmedBookings.length === 0 ? (
 <p className="py-4 text-center text-xs text-muted-foreground">No upcoming confirmed tours.</p>
 ) : (
 confirmedBookings.map((b) => (
 <BookingRow key={b.id} booking={b} onChat={handleChatClick} />
 ))
 )}
 </div>

 {pastBookings.length > 0 && (
 <div className="space-y-3 pt-2 border-t border-border/40">
 <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
 <CheckCircle2 className="size-3.5" /> Past Tours
 </h4>
 {pastBookings.map((b) => (
 <BookingRow key={b.id} booking={b} onChat={handleChatClick} />
 ))}
 </div>
 )}
 </CardContent>
 )}
 </Card>
 </div>

 {/* Card 4: Collapsible Profile Settings */}
 <Card className="rounded-3xl border border-border/70 shadow-modern overflow-hidden">
 <CardHeader
 className="cursor-pointer hover:bg-muted/30 transition-colors py-4 px-6 flex flex-row items-center justify-between space-y-0"
 onClick={() => setProfileSettingsOpen(!profileSettingsOpen)}
 >
 <div className="flex items-center gap-2.5">
 <div className="p-2 rounded-xl bg-primary/10 text-primary">
 <Settings className="size-4" />
 </div>
 <div>
 <CardTitle className="text-base font-bold">Profile & Hosting Settings</CardTitle>
 <CardDescription className="text-xs">Busy mode, public profile preview, and hosting controls</CardDescription>
 </div>
 </div>
 <Button variant="ghost" size="icon" className="size-8 rounded-full">
 {profileSettingsOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
 </Button>
 </CardHeader>
 {profileSettingsOpen && (
 <CardContent className="px-6 pb-6 pt-2">
 <HostSettingsPanel hostId={hostProfile?.id || ""} pendingCount={pendingBookings.length} />
 </CardContent>
 )}
 </Card>

 {/* Card 5: Collapsible Reviews */}
 <Card className="rounded-3xl border border-border/70 shadow-modern overflow-hidden">
 <CardHeader
 className="cursor-pointer hover:bg-muted/30 transition-colors py-4 px-6 flex flex-row items-center justify-between space-y-0"
 onClick={() => setReviewsOpen(!reviewsOpen)}
 >
 <div className="flex items-center gap-2.5">
 <div className="p-2 rounded-xl bg-primary/10 text-primary">
 <ShieldCheck className="size-4" />
 </div>
 <div>
 <CardTitle className="text-base font-bold">Guest Reviews</CardTitle>
 <CardDescription className="text-xs">Ratings and feedback from travelers</CardDescription>
 </div>
 </div>
 <Button variant="ghost" size="icon" className="size-8 rounded-full">
 {reviewsOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
 </Button>
 </CardHeader>
 {reviewsOpen && (
 <CardContent className="px-6 pb-6 pt-2">
 <ReviewList hostId={hostRecord?.id || hostProfile?.id || profile?.id} />
 </CardContent>
 )}
 </Card>
 </div>
 ) : view === "reviews" ? (
 userRoleState === "host" ? (
 <ReviewList hostId={hostRecord?.id || hostProfile?.id || profile?.id} />
 ) : (
 <div className="space-y-6">
 <Card className="border-border/60 bg-gradient-to-b from-card to-card/60 shadow-lg">
 <CardHeader className="border-b border-border/30 pb-4">
 <div className="flex items-center gap-2">
 <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
 <ShieldCheck className="size-4 text-primary" />
 </div>
 <div>
 <h2 className="text-xl font-bold tracking-tight text-foreground">Your Reviews</h2>
 <p className="text-xs text-muted-foreground">Reviews you've shared for completed tours</p>
 </div>
 </div>
 </CardHeader>
 <CardContent className="py-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
 <div className="flex size-14 items-center justify-center rounded-full bg-muted/40">
 <ShieldCheck className="size-7 text-muted-foreground/50" />
 </div>
 <h3 className="text-sm font-bold text-foreground">No reviews written yet</h3>
 <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
 After completing a tour, visit your "Past Trips" section to share feedback and help the community!
 </p>
 </CardContent>
 </Card>
 </div>
 )
 ) : (
 <div className="animate-in fade-in duration-300">
 <TravelerMapDashboard bookings={travelerBookings} onChat={handleChatClick} onRefresh={loadDashboard} />
 </div>
 )}
 </div>
 </div>
 </div>
 )
}
