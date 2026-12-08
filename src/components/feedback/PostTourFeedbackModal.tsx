import { useState } from "react"
import { createPortal } from "react-dom"
import { Loader2, Star, X } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"

interface PostTourFeedbackModalProps {
  bookingId: string
  tourId: string
  hostId: string
  tourTitle: string
  onClose: () => void
  onSuccess: (bookingId: string) => void
}

const EMOJI_RATINGS = [
  { emoji: "😡", label: "Terrible", value: 1 },
  { emoji: "😐", label: "Okay", value: 2 },
  { emoji: "🙂", label: "Good", value: 3 },
  { emoji: "😍", label: "Loved it", value: 4 },
  { emoji: "🔥", label: "Unforgettable", value: 5 },
]

export function PostTourFeedbackModal({
  bookingId,
  tourId,
  hostId,
  tourTitle,
  onClose,
  onSuccess,
}: PostTourFeedbackModalProps) {
  const [rating, setRating] = useState<number>(5)
  const [selectedEmoji, setSelectedEmoji] = useState<string>("🔥")
  const [comment, setComment] = useState("")

  const [flightsSaved, setFlightsSaved] = useState("")
  const [hotelsSaved, setHotelsSaved] = useState("")
  const [scamsSaved, setScamsSaved] = useState("")
  const [finesSaved, setFinesSaved] = useState("")
  const [timeSavedDays, setTimeSavedDays] = useState("")

  const [shareToFeed, setShareToFeed] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const flights = Number(flightsSaved) || 0
  const hotels = Number(hotelsSaved) || 0
  const scams = Number(scamsSaved) || 0
  const fines = Number(finesSaved) || 0
  const timeDays = Number(timeSavedDays) || 0
  const totalSaved = flights + hotels + scams + fines

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      const userId = user?.id || localStorage.getItem("user_id")
      if (!userId) {
        toast.error("Please sign in to submit feedback.")
        return
      }

      // 1. Insert review
      const reviewComment = comment.trim()
        ? `${selectedEmoji} ${comment.trim()}`
        : `${selectedEmoji} Great experience on ${tourTitle}!`

      const { error: reviewErr } = await supabase.from("reviews").insert({
        booking_id: bookingId,
        tour_id: tourId,
        user_id: userId,
        host_id: hostId,
        rating,
        comment: reviewComment,
      })
      if (reviewErr) throw reviewErr

      // 2. Insert booking_savings
      const { error: savingsErr } = await supabase.from("booking_savings").insert({
        booking_id: bookingId,
        user_id: userId,
        flights_saved: flights,
        hotels_saved: hotels,
        scams_saved: scams,
        fines_saved: fines,
        time_saved_days: timeDays,
        total_saved: totalSaved,
      })
      if (savingsErr) throw savingsErr

      // 3. Mark booking feedback_submitted = true
      const { error: bookingErr } = await supabase
        .from("bookings")
        .update({ feedback_submitted: true })
        .eq("id", bookingId)
      if (bookingErr) throw bookingErr

      // 4. Share to Feed if toggle is ON
      if (shareToFeed) {
        const postContent = `I just saved KES ${totalSaved.toLocaleString()} and ${timeDays} days on my trip to ${tourTitle} using AusaGuide! Here is my breakdown:`
        const { error: postErr } = await supabase.from("posts").insert({
          user_id: userId,
          content: postContent,
          trip_budget: {
            flights_saved: flights,
            hotels_saved: hotels,
            scams_saved: scams,
            fines_saved: fines,
            time_saved_days: timeDays,
            total_saved: totalSaved,
          },
        })
        if (postErr) throw postErr
      }

      toast.success("Feedback & savings saved! Thank you.")
      onSuccess(bookingId)
      onClose()
    } catch (err: any) {
      console.error("[PostTourFeedbackModal] submit error:", err)
      toast.error(err?.message || "Failed to submit feedback.")
    } finally {
      setSubmitting(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-200/80 dark:border-slate-800 space-y-6 my-8"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              Post-Tour Feedback
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-xs sm:max-w-sm">
              {tourTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Section 1: The Review */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            1. Your Review
          </p>

          {/* 5-Star Selector */}
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                className="p-1 cursor-pointer transition-transform hover:scale-110"
              >
                <Star
                  className={cn(
                    "size-7",
                    star <= rating
                      ? "fill-[#F4A261] text-[#F4A261]"
                      : "text-slate-300 dark:text-slate-600"
                  )}
                />
              </button>
            ))}
          </div>

          {/* Emoji Row */}
          <div className="flex items-center gap-2">
            {EMOJI_RATINGS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setSelectedEmoji(item.emoji)
                  setRating(item.value)
                }}
                title={item.label}
                className={cn(
                  "flex-1 py-2 rounded-2xl border text-lg transition-all cursor-pointer",
                  selectedEmoji === item.emoji
                    ? "bg-[#0D6F73]/10 border-[#0D6F73] scale-105"
                    : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                )}
              >
                {item.emoji}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share what you loved about this tour..."
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 p-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
          />
        </div>

        {/* Section 2: The Savings */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            2. Savings Calculator
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: "✈️ Flight Delays/Extensions", val: flightsSaved, set: setFlightsSaved, isMoney: true },
              { label: "🏨 Extra Hotel Nights", val: hotelsSaved, set: setHotelsSaved, isMoney: true },
              { label: "🛡️ Tourist Scams Avoided", val: scamsSaved, set: setScamsSaved, isMoney: true },
              { label: "⚠️ Visa Fines Avoided", val: finesSaved, set: setFinesSaved, isMoney: true },
              { label: "⏱️ Time Saved (Days)", val: timeSavedDays, set: setTimeSavedDays, isMoney: false },
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {field.label}
                </label>
                <div className="flex items-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 overflow-hidden focus-within:ring-2 focus-within:ring-[#0D6F73]/30">
                  {field.isMoney && (
                    <span className="pl-3 text-xs font-bold text-slate-400 select-none">
                      KES
                    </span>
                  )}
                  <input
                    type="number"
                    min="0"
                    value={field.val}
                    onChange={(e) => field.set(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 bg-transparent px-3 text-sm text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 border border-[#0D6F73]/20 px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Total Saved
            </span>
            <span className="text-base font-black tabular-nums text-[#0D6F73] dark:text-teal-400">
              KES {totalSaved.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Section 3: Share to Feed */}
        <label className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 px-4 py-3 cursor-pointer">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Share this experience &amp; savings to the Feed
          </span>
          <input
            type="checkbox"
            checked={shareToFeed}
            onChange={(e) => setShareToFeed(e.target.checked)}
            className="size-4 accent-[#0D6F73] rounded cursor-pointer"
          />
        </label>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {submitting && <Loader2 className="size-4 animate-spin" />}
          <span>{submitting ? "Submitting..." : "Submit Feedback & Savings"}</span>
        </button>
      </form>
    </div>,
    document.body
  )
}
