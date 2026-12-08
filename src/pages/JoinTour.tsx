import { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft, Loader2, Ticket, Video } from "lucide-react"
import { toast } from "sonner"

export default function JoinTour() {
  const [tokenCode, setTokenCode] = useState("")
  const [joining, setJoining] = useState(false)

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanToken = tokenCode.trim().toUpperCase()
    if (!cleanToken) {
      toast.error("Please enter your guest token.")
      return
    }

    setJoining(true)
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ""
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ""

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      }
      if (supabaseAnonKey) {
        headers["apikey"] = supabaseAnonKey
      }

      const res = await fetch(`${supabaseUrl}/functions/v1/join-live-tour`, {
        method: "POST",
        headers,
        body: JSON.stringify({ token_code: cleanToken }),
      })

      const data = await res.json().catch(() => null)

      if (!res.ok || !data?.daily_room_url) {
        toast.error(data?.error || "Invalid or used token.")
        return
      }

      toast.success("Token verified! Joining live tour...")
      window.location.href = data.daily_room_url
    } catch (err) {
      console.error("[JoinTour] Failed to verify token:", err)
      toast.error("Invalid or used token.")
    } finally {
      setJoining(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#0D6F73] dark:text-teal-400 hover:underline min-h-[48px]"
        >
          <ArrowLeft className="size-4" />
          <span>Back to AusaGuide</span>
        </Link>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="flex flex-col items-center text-center gap-3">
            <div className="size-14 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center">
              <Video className="size-7" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Join Live Tour
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Enter the single-use guest token shared by your trip organizer to join the live Daily.co video call.
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="guest-token-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                Enter your Guest Token
              </label>
              <div className="relative">
                <Ticket className="size-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="guest-token-input"
                  type="text"
                  value={tokenCode}
                  onChange={(e) => setTokenCode(e.target.value.toUpperCase())}
                  placeholder="AG-8492"
                  autoComplete="off"
                  className="w-full h-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 pl-11 pr-4 text-sm font-mono font-bold tracking-wider text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={joining}
              className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-transform duration-200 active:scale-95 cursor-pointer"
            >
              {joining ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Verifying Token...</span>
                </>
              ) : (
                <span>Join Live Video Call</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
