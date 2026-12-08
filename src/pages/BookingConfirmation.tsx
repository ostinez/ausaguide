import { useEffect, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Check, CheckCircle2, Clock, Copy, Download, MessageSquare, Ticket } from "lucide-react"
import { toast } from "sonner"
import { fetchBookingById } from "@/lib/api/bookings"
import { supabase } from "@/lib/supabase"
import type { Booking } from "@/lib/types"

export default function BookingConfirmation() {
  const navigate = useNavigate()
  const { id } = useParams<{ id?: string }>()
  const [copied, setCopied] = useState(false)
  const [booking, setBooking] = useState<Booking | null>(null)
  const [guestTokens, setGuestTokens] = useState<{ id: string; token_code: string; is_used: boolean }[]>([])
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    if (!id) return
    let active = true
    setImgError(false)

    fetchBookingById(id)
      .then((data) => {
        if (active && data) {
          setBooking(data)
        }
      })
      .catch((err) => {
        console.error("Failed to load booking confirmation:", err)
      })

    supabase
      .from("booking_tokens")
      .select("id, token_code, is_used")
      .eq("booking_id", id)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (active && Array.isArray(data)) {
          setGuestTokens(data)
        }
      })

    return () => {
      active = false
    }
  }, [id])

  const refCode = id ? `REF #${id.slice(0, 8).toUpperCase()}` : "REF #75A61C42"
  const tourCoverImage =
    !imgError && (booking?.tour?.images?.[0] || (booking?.tour as any)?.cover_image)
      ? booking?.tour?.images?.[0] || (booking?.tour as any)?.cover_image
      : null

  const hostName = booking?.host?.full_name || booking?.tour?.host?.full_name || "SAMMY"
  const tourTitle = booking?.tour?.title || "VILLAGE MARKET"
  const locationName = booking?.tour?.location_name || "Nairobi"
  const statusLabel =
    booking?.status === "confirmed"
      ? "Confirmed"
      : booking?.status === "declined"
      ? "Declined"
      : "Pending confirmation"

  const totalAmount = booking?.total_price ?? 50
  const platformFee = (booking as any)?.platform_fee_amount ?? Math.round(totalAmount * 0.2)
  const hostPayout = booking?.host_payout_amount ?? Math.max(0, totalAmount - platformFee)
  const guestEmail = booking?.guest_email || "ostine23@gmail.com"
  const guestPhone = booking?.guest_phone || "0114785412"
  const guestCount = (booking as any)?.guests ?? booking?.guest_count ?? 1
  const durationHours = booking?.tour?.duration_hours ?? 1
  const formattedDate = booking?.booking_date
    ? `${new Date(booking.booking_date).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}${booking.booking_time ? ` (@ ${booking.booking_time})` : ""}`
    : "29 Nov 2026 (Sunday @ 09:00)"

  const [nowMs, setNowMs] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])

  const countdownLabel = useMemo(() => {
    if (!booking?.booking_date) return "2 days, 4 hours"
    const timePart = booking.booking_time && /^\d{2}:\d{2}/.test(booking.booking_time)
      ? booking.booking_time.slice(0, 5)
      : "09:00"
    const targetMs = new Date(`${booking.booking_date.slice(0, 10)}T${timePart}:00`).getTime()
    if (Number.isNaN(targetMs)) return "2 days, 4 hours"
    const diffMs = targetMs - nowMs
    if (diffMs <= 0) return "Starting now"
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    return `${days} ${days === 1 ? "day" : "days"}, ${hours} ${hours === 1 ? "hour" : "hours"}`
  }, [booking?.booking_date, booking?.booking_time, nowMs])

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(refCode)
      setCopied(true)
      toast.success("Reference number copied!")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Failed to copy reference number")
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] px-4 py-12 sm:py-16">
      <div className="max-w-md mx-auto flex flex-col gap-6">
        {/* 1. Header Section (Centered) */}
        <header className="no-print flex flex-col items-center text-center gap-3">
          <div className="size-16 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
            <CheckCircle2 className="size-8" />
          </div>

          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Booking Confirmed!
          </h1>

          <p className="text-sm text-slate-500">
            Your experience is booked. {hostName} will be in touch shortly.
          </p>

          <button
            type="button"
            onClick={handleCopyRef}
            className="min-h-[48px] inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200/70 text-slate-700 rounded-full px-4 py-2 text-xs font-mono transition-colors cursor-pointer"
            aria-label="Copy booking reference number"
          >
            <span>{refCode}</span>
            {copied ? (
              <Check className="size-3.5 text-[#0D6F73]" />
            ) : (
              <Copy className="size-3.5 text-slate-500" />
            )}
          </button>
        </header>

        {/* 2. Main Content Card */}
        <main className="print-receipt bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 overflow-hidden">
          {/* Tour Cover Image with Gray Fallback */}
          {tourCoverImage ? (
            <img
              src={tourCoverImage}
              alt={tourTitle}
              onError={() => setImgError(true)}
              className="h-48 w-full object-cover rounded-t-3xl"
            />
          ) : (
            <div className="h-48 w-full bg-slate-200 rounded-t-3xl flex items-center justify-center text-slate-400 text-sm font-medium">
              Tour Image Placeholder
            </div>
          )}

          {/* Body */}
          <div className="p-6 flex flex-col gap-6">
            {/* A. Tour Info Block */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  {tourTitle}
                </h2>
                <p className="text-sm text-slate-500">
                  Hosted by {hostName} • {locationName}
                </p>
              </div>
              <span className="bg-amber-100 text-amber-700 rounded-full px-3 py-1 text-xs font-bold shrink-0">
                {statusLabel}
              </span>
            </div>

            {/* Countdown Timer */}
            <div className="rounded-2xl bg-[#0D6F73]/10 border border-[#0D6F73]/20 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0D6F73]">
                <Clock className="size-4 shrink-0" />
                <span>Tour starts in: {countdownLabel}</span>
              </div>
            </div>

            {/* B. Summary Grid (Receipt style) */}
            <div className="border-t border-slate-100 pt-4 mt-2 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Date</span>
                <span className="font-semibold text-slate-900 text-right">
                  {formattedDate}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Duration</span>
                <span className="font-semibold text-slate-900 text-right">
                  {durationHours} {durationHours === 1 ? "Hour" : "Hours"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Guests</span>
                <span className="font-semibold text-slate-900 text-right">
                  {guestCount} {guestCount === 1 ? "Guest" : "Guests"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Email</span>
                <span className="font-semibold text-slate-900 text-right">
                  {guestEmail}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Phone</span>
                <span className="font-semibold text-slate-900 text-right">
                  {guestPhone}
                </span>
              </div>
            </div>

            {/* C. Price Details */}
            <div className="bg-slate-50 rounded-2xl p-4 flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Total Amount</span>
                <span className="font-semibold text-slate-900">
                  KSh {totalAmount.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Platform Fee</span>
                <span className="font-semibold text-slate-900">
                  KSh {platformFee.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Host Payout</span>
                <span className="font-semibold text-slate-900">
                  KSh {hostPayout.toLocaleString()}
                </span>
              </div>

              <div className="border-t border-slate-200/80 pt-3 flex items-center justify-between">
                <span className="font-bold text-slate-900">Total Paid</span>
                <span className="text-lg font-bold text-[#0D6F73]">
                  KSh {totalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Guest Join Tokens ("WiFi Tokens") */}
            {guestTokens.length > 0 && (
              <div className="rounded-2xl border border-[#0D6F73]/20 bg-[#0D6F73]/5 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#0D6F73]">
                  <Ticket className="size-4 shrink-0" />
                  <span>Guest Live Tour Tokens</span>
                </div>
                <p className="text-xs text-slate-600">
                  Share these codes with your guests to join the live tour at{" "}
                  <span className="font-semibold text-[#0D6F73]">/join</span>.
                </p>
                <div className="flex flex-wrap gap-2">
                  {guestTokens.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(t.token_code)
                        toast.success(`Copied ${t.token_code}`)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#0D6F73]/30 bg-white px-3 py-1.5 text-xs font-mono font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
                    >
                      <span>{t.token_code}</span>
                      {t.is_used && (
                        <span className="text-[10px] font-sans font-semibold text-slate-400">
                          (Used)
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Action Buttons */}
            <div className="no-print flex flex-col gap-3">
              <button
                type="button"
                onClick={() => navigate(booking?.id ? `/messages?bookingId=${booking.id}` : "/messages")}
                className="bg-[#0D6F73] hover:bg-[#095457] text-white w-full rounded-full font-bold min-h-[48px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageSquare className="size-4" />
                <span>Message Host</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-900 w-full rounded-full font-bold min-h-[48px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="size-4" />
                <span>Download / Print</span>
              </button>
            </div>
          </div>
        </main>

        {/* 4. Footer Text */}
        <p className="text-xs text-slate-400 text-center mt-4">
          A confirmation email has been sent to {guestEmail}
        </p>
      </div>
    </div>
  )
}
