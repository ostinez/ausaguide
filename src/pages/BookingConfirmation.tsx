import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Check, CheckCircle2, Copy, MessageSquare } from "lucide-react"
import { toast } from "sonner"

export default function BookingConfirmation() {
  const navigate = useNavigate()
  const { id } = useParams<{ id?: string }>()
  const [copied, setCopied] = useState(false)

  const refCode = id ? `REF #${id.slice(0, 8).toUpperCase()}` : "REF #75A61C42"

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
        <header className="flex flex-col items-center text-center gap-3">
          <div className="size-16 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
            <CheckCircle2 className="size-8" />
          </div>

          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Booking Confirmed!
          </h1>

          <p className="text-sm text-slate-500">
            Your experience is booked. SAMMY will be in touch shortly.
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
        <main className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 overflow-hidden">
          {/* Image Placeholder (Top) */}
          <div className="h-48 w-full bg-slate-200 rounded-t-3xl flex items-center justify-center text-slate-400 text-sm font-medium">
            Tour Image Placeholder
          </div>

          {/* Body */}
          <div className="p-6 flex flex-col gap-6">
            {/* A. Tour Info Block */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  VILLAGE MARKET
                </h2>
                <p className="text-sm text-slate-500">
                  Hosted by SAMMY • Nairobi
                </p>
              </div>
              <span className="bg-amber-100 text-amber-700 rounded-full px-3 py-1 text-xs font-bold shrink-0">
                Pending confirmation
              </span>
            </div>

            {/* B. Summary Grid (Receipt style) */}
            <div className="border-t border-slate-100 pt-4 mt-2 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Date</span>
                <span className="font-semibold text-slate-900 text-right">
                  29 Nov 2026 (Sunday @ 09:00)
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Duration</span>
                <span className="font-semibold text-slate-900 text-right">
                  1 Hour
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Guests</span>
                <span className="font-semibold text-slate-900 text-right">
                  1 Guest
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Email</span>
                <span className="font-semibold text-slate-900 text-right">
                  ostine23@gmail.com
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-500">Phone</span>
                <span className="font-semibold text-slate-900 text-right">
                  0114785412
                </span>
              </div>
            </div>

            {/* C. Price Details */}
            <div className="bg-slate-50 rounded-2xl p-4 flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Total Amount</span>
                <span className="font-semibold text-slate-900">KSh 50</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Platform Fee</span>
                <span className="font-semibold text-slate-900">KSh 10</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Host Payout</span>
                <span className="font-semibold text-slate-900">KSh 40</span>
              </div>

              <div className="border-t border-slate-200/80 pt-3 flex items-center justify-between">
                <span className="font-bold text-slate-900">Total Paid</span>
                <span className="text-lg font-bold text-[#0D6F73]">KSh 50</span>
              </div>
            </div>

            {/* 3. Action Buttons */}
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => navigate("/messages")}
                className="bg-[#0D6F73] hover:bg-[#095457] text-white w-full rounded-full font-bold min-h-[48px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageSquare className="size-4" />
                <span>Message Host</span>
              </button>

              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-900 w-full rounded-full font-bold min-h-[48px] flex items-center justify-center transition-colors cursor-pointer"
              >
                View Dashboard
              </button>
            </div>
          </div>
        </main>

        {/* 4. Footer Text */}
        <p className="text-xs text-slate-400 text-center mt-4">
          A confirmation email has been sent to ostine23@gmail.com
        </p>
      </div>
    </div>
  )
}
