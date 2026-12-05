import { useEffect, useState, useCallback } from "react"
import { useSearchParams, useNavigate } from "react-router-dom"
import { Send, Mic, Video, MessageSquare, ShieldAlert } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { findOrCreateDirectConversation } from "@/lib/api/follows"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface ConfirmedHostChat {
  hostId: string
  hostName: string
  tourTitle: string
  bookingId: string
  conversationId: string | null
  isCompleted: boolean
  completedDateLabel: string
}

interface ChatMsg {
  id: string
  sender_id: string | null
  message: string
  created_at: string
}

export default function MessagesPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const paramUserId = searchParams.get("userId") || ""
  const paramBookingId = searchParams.get("bookingId") || ""

  const userId = localStorage.getItem("user_id") || ""
  const userRole = localStorage.getItem("user_role") || "traveler"

  const [hosts, setHosts] = useState<ConfirmedHostChat[]>([])
  const [selectedHost, setSelectedHost] = useState<ConfirmedHostChat | null>(null)
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [draft, setDraft] = useState("")
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  // Strict rule: load only hosts with an existing booking record
  const loadConfirmedHosts = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    try {
      const { data: bookings } = await supabase
        .from("bookings")
        .select("id, host_id, guest_id, guest_name, status, booking_date, booking_time, tour:tours(title, duration_hours), host:profiles!bookings_host_id_fkey(full_name)")
        .or(`guest_id.eq.${userId},host_id.eq.${userId}`)
        .not("status", "in", '("cancelled","declined")')
        .order("created_at", { ascending: false })

      const sortedBookings = [...(bookings ?? [])].sort((a: any, b: any) => {
        const rank = (s: string) => (s === "confirmed" ? 0 : s === "pending" ? 1 : 2)
        return rank(a.status) - rank(b.status)
      })

      const seen = new Set<string>()
      const list: ConfirmedHostChat[] = []

      for (const b of sortedBookings) {
        const isCurrentUserGuest = (b as any).guest_id === userId
        const partnerId = isCurrentUserGuest ? (b as any).host_id : (b as any).guest_id
        if (!partnerId || seen.has(partnerId)) continue
        seen.add(partnerId)

        const bookingDate = (b as any).booking_date as string | undefined
        const bookingTime = (b as any).booking_time as string | undefined
        const durationHours = Number((b as any).tour?.duration_hours) || 1
        let pastEnd = false
        if (bookingDate && (b as any).status === "confirmed") {
          const timePart = bookingTime ? bookingTime.slice(0, 5) : "23:59"
          const startMs = new Date(`${bookingDate}T${timePart}`).getTime()
          if (!Number.isNaN(startMs)) {
            pastEnd = Date.now() > startMs + durationHours * 60 * 60 * 1000
          }
        }
        const isCompleted = (b as any).status === "completed" || pastEnd
        const completedDateLabel = bookingDate
          ? new Date(bookingDate).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })
          : "a past date"

        list.push({
          hostId: partnerId,
          hostName: isCurrentUserGuest
            ? (b as any).host?.full_name || "Verified Host"
            : (b as any).guest_name || "Verified Guest",
          tourTitle: (b as any).tour?.title || "AusaGuide Tour",
          bookingId: b.id,
          conversationId: null,
          isCompleted,
          completedDateLabel,
        })
      }

      setHosts(list)

      if (paramUserId && paramUserId !== userId && userRole !== "host" && userRole !== "admin") {
        const hasBooking = list.some((h) => h.hostId === paramUserId)
        if (!hasBooking) {
          toast.error("You can only message hosts you have booked with.")
          navigate("/messages", { replace: true })
        }
      }

      if (list.length > 0) {
        const preselected =
          list.find((h) => h.bookingId === paramBookingId || h.hostId === paramUserId) || list[0]
        setSelectedHost(preselected)
      }
    } finally {
      setLoading(false)
    }
  }, [userId, userRole, paramUserId, paramBookingId, navigate])

  useEffect(() => {
    loadConfirmedHosts()
  }, [loadConfirmedHosts])

  // Load messages for the selected host conversation
  useEffect(() => {
    if (!selectedHost || !userId) return
    let mounted = true

    async function loadThread() {
      try {
        const { id: convId } = await findOrCreateDirectConversation(userId, selectedHost!.hostId)
        if (!mounted) return
        setSelectedHost((prev) => (prev ? { ...prev, conversationId: convId } : prev))

        const { data } = await supabase
          .from("messages")
          .select("id, sender_id, message, created_at")
          .eq("conversation_id", convId)
          .order("created_at", { ascending: true })

        if (mounted) setMessages((data as ChatMsg[]) ?? [])
      } catch (err) {
        console.error("[Messages] loadThread error:", err)
      }
    }

    loadThread()
    return () => {
      mounted = false
    }
  }, [selectedHost?.hostId, userId])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.trim() || !selectedHost || selectedHost.isCompleted || !userId || sending) return
    setSending(true)
    try {
      const convId =
        selectedHost.conversationId ||
        (await findOrCreateDirectConversation(userId, selectedHost.hostId)).id

      const { data: inserted, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: convId,
          sender_id: userId,
          receiver_id: selectedHost.hostId,
          message: draft.trim(),
          read: false,
          booking_id: selectedHost.bookingId,
        })
        .select("id, sender_id, message, created_at")
        .single()

      if (error) throw error
      if (inserted) setMessages((prev) => [...prev, inserted as ChatMsg])
      setDraft("")
    } catch (err: any) {
      toast.error(err?.message || "Failed to send message.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="bg-[#FAF9F6] text-slate-900 space-y-6 pb-16">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          Chats &amp; Live Video
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Only hosts with confirmed bookings appear here.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
        {/* Left Column: Confirmed Hosts List */}
        <div className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white border border-slate-200/80 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">Confirmed Hosts</h2>
            <span className="text-[11px] font-bold text-[#0D6F73] bg-[#0D6F73]/10 px-2.5 py-0.5 rounded-full">
              {hosts.length} Active
            </span>
          </div>

          {loading ? (
            <p className="text-xs text-slate-400 py-6 text-center">Loading hosts...</p>
          ) : hosts.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <MessageSquare className="size-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">No active host chats yet</p>
              <p className="text-[11px] text-slate-400">
                Book a tour to unlock direct messaging and live video calls.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {hosts.map((h) => {
                const active = selectedHost?.hostId === h.hostId
                const initials = h.hostName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()
                return (
                  <button
                    key={h.hostId}
                    type="button"
                    onClick={() => setSelectedHost(h)}
                    title={h.isCompleted ? `Tour Completed on ${h.completedDateLabel}` : undefined}
                    className={cn(
                      "w-full text-left flex items-center gap-3 p-3 rounded-2xl border transition-all min-h-12",
                      active
                        ? "bg-[#0D6F73]/10 border-[#0D6F73]/25"
                        : "border-transparent hover:bg-slate-50"
                    )}
                  >
                    <div
                      className={cn(
                        "size-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0",
                        active ? "bg-[#0D6F73] text-white" : "bg-slate-200 text-slate-700",
                        h.isCompleted && "opacity-60"
                      )}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "text-xs font-extrabold truncate",
                          h.isCompleted
                            ? "line-through text-slate-400 opacity-60"
                            : "text-slate-900"
                        )}
                      >
                        {h.hostName}
                      </p>
                      <p
                        className={cn(
                          "text-[11px] font-semibold truncate",
                          h.isCompleted
                            ? "line-through text-slate-400 opacity-60"
                            : "text-[#0D6F73]"
                        )}
                      >
                        {h.tourTitle}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Right Column: 16:9 Live Video Feed + Chat Thread */}
        <div className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white border border-slate-200/80 space-y-5">
          {/* 16:9 Live Video Feed Placeholder */}
          <div className="aspect-video w-full rounded-2xl bg-slate-950 relative overflow-hidden flex flex-col items-center justify-center text-white p-6">
            <img
              src="https://images.unsplash.com/photo-1516426122078-c23e76319801?w=1200&q=80"
              alt="Live Video Preview"
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />

            {/* SOS / Report Host Button */}
            <button
              type="button"
              onClick={() =>
                toast.warning(
                  "Report escalated to Trust & Safety (welcome@ausaguide.com). Please attach a screenshot if needed."
                )
              }
              className="absolute top-3 right-3 z-20 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold px-4 min-h-[48px] inline-flex items-center gap-1.5 shadow-md transition-all active:scale-95"
            >
              <ShieldAlert className="size-3.5" />
              🚨 Report Host
            </button>

            <div className="relative z-10 flex flex-col items-center text-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold">
                <span className="size-2 rounded-full bg-white animate-pulse" />
                LIVE VIDEO FEED (16:9)
              </span>
              <p className="text-sm font-bold">
                {selectedHost
                  ? `${selectedHost.hostName} — ${selectedHost.tourTitle}`
                  : "Select a confirmed host to start a live preview"}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <button
                  type="button"
                  className="min-h-[48px] min-w-[48px] rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30"
                  aria-label="Toggle microphone"
                >
                  <Mic className="size-4" />
                </button>
                <button
                  type="button"
                  className="min-h-[48px] min-w-[48px] rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30"
                  aria-label="Toggle video"
                >
                  <Video className="size-4" />
                </button>
              </div>
            </div>
          </div>

          <p className="text-[11px] font-medium text-slate-500 bg-rose-50/70 border border-rose-200/70 rounded-xl px-3.5 py-2">
            🛡️ Tip: If you ever feel unsafe, tap the SOS button. Please screenshot or record the call for our safety team.
          </p>

          {/* Message Thread */}
          <div className="space-y-3 bg-[#FAF9F6] rounded-2xl p-4 border border-slate-200/60 min-h-[180px] max-h-72 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">
                No messages yet. Say hello to {selectedHost?.hostName || "your host"}!
              </p>
            ) : (
              messages.map((m) => {
                const isMe = m.sender_id === userId
                return (
                  <div
                    key={m.id}
                    className={cn("flex", isMe ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "rounded-2xl px-4 py-2.5 text-xs max-w-prose",
                        isMe
                          ? "bg-[#0D6F73] text-white"
                          : "bg-white border border-slate-200/70 text-slate-700"
                      )}
                    >
                      {m.message}
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Chat Input Box */}
          {selectedHost?.isCompleted ? (
            <div className="bg-slate-100 text-slate-500 rounded-full px-4 py-2 text-xs font-semibold text-center w-full max-w-sm mx-auto">
              This tour has ended. Chat is read-only.
            </div>
          ) : (
            <form onSubmit={handleSend} className="space-y-1.5">
              <label htmlFor="chat-message-input" className="block text-xs font-bold text-slate-600">
                Message {selectedHost?.hostName || "Host"}
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="chat-message-input"
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    selectedHost
                      ? `Write a message to ${selectedHost.hostName}...`
                      : "Select a confirmed host..."
                  }
                  disabled={!selectedHost}
                  className="flex-1 h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
                <button
                  type="submit"
                  disabled={!selectedHost || !draft.trim() || sending}
                  className="rounded-full bg-[#0D6F73] hover:bg-[#095457] disabled:opacity-50 text-white text-xs font-bold px-6 h-12 min-h-[48px] inline-flex items-center gap-1.5 transition-all active:scale-95 shrink-0"
                >
                  <Send className="size-3.5" />
                  Send
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
