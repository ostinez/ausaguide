import { useEffect, useState, useCallback } from "react"
import { Link, useSearchParams, useNavigate } from "react-router-dom"
import {
  Send,
  MessageSquare,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Loader2,
  ArrowLeft,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  X,
  Search,
  Camera,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import { findOrCreateDirectConversation } from "@/lib/api/follows"
import { createNotification } from "@/lib/api/notifications"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { VerificationBadge } from "@/components/common/VerificationBadge"
import { StoriesRow } from "@/components/feed/StoriesRow"

interface ConfirmedHostChat {
  hostId: string
  hostName: string
  avatarUrl?: string | null
  tourTitle: string
  bookingId: string
  actualHostId: string
  totalPrice: number
  isHost: boolean
  hostConfirmedCompletion: boolean
  travelerConfirmedCompletion: boolean
  conversationId: string | null
  lastMessage?: string | null
  lastMessageAt?: string | null
  isCompleted: boolean
  completedDateLabel: string
  hostStatus?: string | null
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
  const [processingAction, setProcessingAction] = useState(false)
  const [tourMgmtOpen, setTourMgmtOpen] = useState(false)
  const [reportSheetOpen, setReportSheetOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [mobileThreadOpen, setMobileThreadOpen] = useState(
    () => Boolean(paramUserId || paramBookingId)
  )

  // Strict rule: load only hosts with an existing booking record
  const loadConfirmedHosts = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    try {
      const { data: bookings } = await supabase
        .from("bookings")
        .select("id, host_id, guest_id, guest_name, total_price, payment_amount, status, booking_date, booking_time, host_confirmed_completion, traveler_confirmed_completion, tour:tours(title, duration_hours), host:profiles!bookings_host_id_fkey(full_name, avatar_url, host_status)")
        .or(`guest_id.eq.${userId},host_id.eq.${userId}`)
        .not("status", "in", '("cancelled","declined")')
        .order("created_at", { ascending: false })

      const sortedBookings = [...(bookings ?? [])].sort((a: any, b: any) => {
        if (paramBookingId) {
          if (a.id === paramBookingId && b.id !== paramBookingId) return -1
          if (b.id === paramBookingId && a.id !== paramBookingId) return 1
        }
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
          avatarUrl: isCurrentUserGuest ? (b as any).host?.avatar_url || null : null,
          tourTitle: (b as any).tour?.title || "AusaGuide Tour",
          bookingId: b.id,
          actualHostId: (b as any).host_id,
          totalPrice: Number((b as any).payment_amount || (b as any).total_price || 0),
          isHost: !isCurrentUserGuest,
          hostConfirmedCompletion: Boolean((b as any).host_confirmed_completion),
          travelerConfirmedCompletion: Boolean((b as any).traveler_confirmed_completion),
          conversationId: null,
          isCompleted,
          completedDateLabel,
          hostStatus: isCurrentUserGuest
            ? ((b as any).host?.host_status ?? "local_host")
            : null,
        })
      }

      // Also include any direct conversations where current user is a participant
      const { data: convRows } = await supabase
        .from("conversations")
        .select("id, participant_a, participant_b")
        .or(`participant_a.eq.${userId},participant_b.eq.${userId}`)

      const missingPartnerIds = (convRows ?? [])
        .map((c: any) => (c.participant_a === userId ? c.participant_b : c.participant_a))
        .filter((pid: string) => pid && !seen.has(pid))

      if (missingPartnerIds.length > 0) {
        const { data: partnerProfiles } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, host_status")
          .in("id", missingPartnerIds)

        for (const prof of partnerProfiles ?? []) {
          if (seen.has(prof.id)) continue
          seen.add(prof.id)
          const convMatch = (convRows ?? []).find(
            (c: any) => c.participant_a === prof.id || c.participant_b === prof.id
          )
          list.push({
            hostId: prof.id,
            hostName: prof.full_name || "AusaGuide Member",
            avatarUrl: (prof as any).avatar_url || null,
            tourTitle: "Direct Conversation",
            bookingId: "",
            actualHostId: prof.id,
            totalPrice: 0,
            isHost: userRole === "host",
            hostConfirmedCompletion: false,
            travelerConfirmedCompletion: false,
            conversationId: convMatch?.id ?? null,
            isCompleted: false,
            completedDateLabel: "",
            hostStatus: (prof as any).host_status ?? "none",
          })
        }
      }

      // Enrich conversationId + latest message snippet for Inbox preview
      for (const item of list) {
        if (!item.conversationId && convRows) {
          const match = (convRows as any[]).find(
            (c) =>
              (c.participant_a === userId && c.participant_b === item.hostId) ||
              (c.participant_b === userId && c.participant_a === item.hostId)
          )
          if (match?.id) item.conversationId = match.id
        }
      }

      const convIds = Array.from(
        new Set(list.map((item) => item.conversationId).filter(Boolean) as string[])
      )
      if (convIds.length > 0) {
        const { data: recentMsgs } = await supabase
          .from("messages")
          .select("conversation_id, message, created_at")
          .in("conversation_id", convIds)
          .order("created_at", { ascending: false })
          .limit(100)

        const latestByConv = new Map<string, { message: string; created_at: string }>()
        for (const msg of recentMsgs ?? []) {
          if (!latestByConv.has((msg as any).conversation_id)) {
            latestByConv.set((msg as any).conversation_id, {
              message: (msg as any).message,
              created_at: (msg as any).created_at,
            })
          }
        }
        for (const item of list) {
          if (item.conversationId && latestByConv.has(item.conversationId)) {
            const latest = latestByConv.get(item.conversationId)!
            item.lastMessage = latest.message
            item.lastMessageAt = latest.created_at
          }
        }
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

  // Load messages + subscribe to realtime updates for the selected conversation
  useEffect(() => {
    if (!selectedHost || !userId) return
    let mounted = true
    let channel: ReturnType<typeof supabase.channel> | null = null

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

        channel = supabase
          .channel(`messages-thread-${convId}-${Date.now()}`)
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "messages",
              filter: `conversation_id=eq.${convId}`,
            },
            (payload: any) => {
              const incoming = payload.new as ChatMsg | undefined
              if (!incoming || !mounted) return
              setMessages((prev) =>
                prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
              )
            }
          )
          .subscribe()
      } catch (err) {
        console.error("[Messages] loadThread error:", err)
      }
    }

    loadThread()
    return () => {
      mounted = false
      if (channel) {
        channel.unsubscribe()
        supabase.removeChannel(channel)
      }
    }
  }, [selectedHost?.hostId, userId])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.trim() || !selectedHost || selectedHost.isCompleted || !userId || sending) return

    // Linear-time phone number check (prevents ReDoS & off-platform phone sharing)
    const stripped = draft.replace(/[\s\-()_.]/g, "")
    if (/\d{9,}/.test(stripped) || /^\+?[0-9\s\-()]{9,15}$/.test(draft.trim())) {
      toast.error("For your security, phone numbers cannot be shared in chat.")
      return
    }

    setSending(true)
    try {
      let convId = selectedHost.conversationId || null
      if (!convId) {
        const conv = await findOrCreateDirectConversation(userId, selectedHost.hostId)
        convId = conv?.id || null
        if (convId) {
          setSelectedHost((prev) => (prev ? { ...prev, conversationId: convId } : prev))
          setHosts((prev) =>
            prev.map((h) =>
              h.hostId === selectedHost.hostId ? { ...h, conversationId: convId } : h
            )
          )
        }
      }

      if (!convId) {
        toast.error("Could not initialize conversation.")
        return
      }

      const safeBookingId =
        selectedHost.bookingId && selectedHost.bookingId.trim() !== ""
          ? selectedHost.bookingId
          : null

      const { data: inserted, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: convId,
          sender_id: userId,
          receiver_id: selectedHost.hostId,
          message: draft.trim(),
          read: false,
          booking_id: safeBookingId,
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

  const handleHostRequestCompletion = async () => {
    if (!selectedHost || processingAction) return
    setProcessingAction(true)
    try {
      const { error } = await supabase
        .from("bookings")
        .update({
          host_confirmed_completion: true,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", selectedHost.bookingId)

      if (error) throw error

      const hostDisplayName = localStorage.getItem("user_name") || "Your host"
      createNotification(
        selectedHost.hostId,
        `${hostDisplayName} has marked your tour as complete. Please confirm to release payment.`,
        "traveler_completion_reminder",
        selectedHost.bookingId,
        "Confirm Tour Completion",
        `/messages?bookingId=${selectedHost.bookingId}`
      ).catch((notifErr) => console.warn("[Messages] Failed to notify traveler:", notifErr))

      setSelectedHost((prev) =>
        prev ? { ...prev, hostConfirmedCompletion: true } : prev
      )
      setHosts((prev) =>
        prev.map((h) =>
          h.bookingId === selectedHost.bookingId
            ? { ...h, hostConfirmedCompletion: true }
            : h
        )
      )
      toast.success("Completion requested! Waiting for traveler confirmation.")
    } catch (err: any) {
      console.error("[Messages] host request completion error:", err)
      toast.error(err?.message || "Failed to request tour completion.")
    } finally {
      setProcessingAction(false)
    }
  }

  const handleTravelerConfirmPayout = async () => {
    if (!selectedHost || processingAction) return
    setProcessingAction(true)
    try {
      const { data: hostProfile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, mpesa_phone, phone")
        .eq("id", selectedHost.actualHostId)
        .single()

      if (profileError) {
        console.error("[Messages] Failed to fetch host profile:", profileError)
      }

      const hostPhone = (hostProfile as any)?.mpesa_phone || hostProfile?.phone
      if (!hostPhone) {
        toast.error("Host has not added an M-Pesa phone number in Settings yet.")
        return
      }

      const formattedPhone = String(hostPhone)
        .replace(/\D/g, "")
        .replace(/^0/, "254")
        .replace(/^\+?254/, "254")

      const { error: updateErr } = await supabase
        .from("bookings")
        .update({
          traveler_confirmed_completion: true,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", selectedHost.bookingId)

      if (updateErr) throw updateErr

      const hostCutAmount = Math.round(selectedHost.totalPrice * 0.80)
      const { data, error: fnErr } = await supabase.functions.invoke("mpesa-b2c-payout", {
        body: {
          booking_id: selectedHost.bookingId,
          host_id: selectedHost.actualHostId,
          amount: hostCutAmount,
          host_name: hostProfile?.full_name || selectedHost.hostName,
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
      if (data?.error || data?.errorMessage) {
        throw new Error(data.error || data.errorMessage)
      }

      setSelectedHost((prev) =>
        prev
          ? { ...prev, travelerConfirmedCompletion: true, isCompleted: true }
          : prev
      )
      setHosts((prev) =>
        prev.map((h) =>
          h.bookingId === selectedHost.bookingId
            ? { ...h, travelerConfirmedCompletion: true, isCompleted: true }
            : h
        )
      )
      toast.success("Tour confirmed! M-Pesa payout released to the host.")
    } catch (err: any) {
      console.error("[Messages] traveler confirm payout error:", err)
      toast.error(err?.message || "Failed to release host payout.")
    } finally {
      setProcessingAction(false)
    }
  }

  const filteredHosts = hosts.filter((h) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      h.hostName.toLowerCase().includes(q) ||
      h.tourTitle.toLowerCase().includes(q) ||
      (h.lastMessage || "").toLowerCase().includes(q)
    )
  })

  return (
    <div className="bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-5 pb-20 sm:pb-16 overflow-x-hidden">
      {/* Inbox Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Inbox
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Direct messages with your hosts &amp; travelers
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSearchOpen((prev) => !prev)}
          aria-label="Search conversations"
          className="size-11 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-[#0D6F73]/40 transition-colors cursor-pointer shrink-0"
        >
          <Search className="size-5" />
        </button>
      </div>

      {searchOpen && (
        <div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search messages or hosts..."
            className="w-full h-11 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
          />
        </div>
      )}

      {/* Stories Row at Top of Inbox */}
      <StoriesRow />

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6">
        {/* Left Column: DM Inbox List */}
        <div className="rounded-3xl p-4 sm:p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Messages</h2>
            <span className="text-[11px] font-bold text-[#0D6F73] dark:text-teal-400 bg-[#0D6F73]/10 dark:bg-teal-500/15 px-2.5 py-0.5 rounded-full">
              {filteredHosts.length} Active
            </span>
          </div>

          {loading ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">Loading messages...</p>
          ) : filteredHosts.length === 0 ? (
            <div className="py-12 text-center space-y-3 flex flex-col items-center">
              <MessageSquare className="size-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                No active chats. Book a tour to unlock direct messaging with your host.
              </p>
              <Link
                to="/tours"
                className="min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold inline-flex items-center justify-center transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                Explore Tours
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredHosts.map((h) => {
                const active = selectedHost?.hostId === h.hostId
                const initials = h.hostName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()
                const timeLabel = h.lastMessageAt
                  ? new Date(h.lastMessageAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : ""
                return (
                  <button
                    key={h.hostId}
                    type="button"
                    onClick={() => {
                      setSelectedHost(h)
                      setMobileThreadOpen(true)
                    }}
                    title={h.isCompleted ? `Tour Completed on ${h.completedDateLabel}` : undefined}
                    className={cn(
                      "w-full text-left flex items-center gap-3.5 px-3 py-3 rounded-2xl transition-all active:scale-[0.98] min-h-[72px] cursor-pointer",
                      active
                        ? "bg-[#0D6F73]/10 dark:bg-teal-500/15"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/70"
                    )}
                  >
                    {h.avatarUrl ? (
                      <img
                        src={h.avatarUrl}
                        alt={h.hostName}
                        className={cn(
                          "size-12 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700",
                          h.isCompleted && "opacity-60"
                        )}
                      />
                    ) : (
                      <div
                        className={cn(
                          "size-12 rounded-full font-bold text-sm flex items-center justify-center shrink-0",
                          active
                            ? "bg-[#0D6F73] text-white"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200",
                          h.isCompleted && "opacity-60"
                        )}
                      >
                        {initials}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p
                          className={cn(
                            "text-sm font-bold truncate",
                            h.isCompleted
                              ? "line-through text-slate-400 opacity-60"
                              : "text-slate-900 dark:text-white"
                          )}
                        >
                          {h.hostName}
                        </p>
                        <VerificationBadge status={h.hostStatus} size="sm" />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {h.lastMessage || h.tourTitle}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 text-slate-400">
                      {timeLabel && (
                        <span className="text-[11px] font-medium tabular-nums">{timeLabel}</span>
                      )}
                      <Camera className="size-4" />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Right Column: Full-Screen Mobile Chat + Collapsible Tour Management */}
        <div
          className={cn(
            "flex-col bg-[#FAF9F6] dark:bg-slate-950 lg:bg-white lg:dark:bg-slate-900 lg:rounded-3xl lg:shadow-[0_8px_30px_rgb(0,0,0,0.04)] lg:border lg:border-slate-200/80 lg:dark:border-slate-800 lg:h-[680px] lg:overflow-hidden min-w-0",
            mobileThreadOpen && selectedHost
              ? "fixed inset-0 z-[100] bg-[#FAF9F6] dark:bg-slate-950 flex lg:static lg:inset-auto lg:z-auto"
              : "hidden lg:flex"
          )}
        >
          {/* Sticky Chat Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileThreadOpen(false)}
                aria-label="Back to conversations"
                className="lg:hidden size-10 -ml-2 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <ArrowLeft className="size-5" />
              </button>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                  <span className="truncate">{selectedHost ? selectedHost.hostName : "Select a conversation"}</span>
                  {selectedHost && <VerificationBadge status={selectedHost.hostStatus} size="md" />}
                </h2>
                <p className="text-xs font-semibold text-[#0D6F73] dark:text-teal-400 truncate">
                  {selectedHost
                    ? selectedHost.tourTitle
                    : "Choose a booking thread from the left to start chatting"}
                </p>
              </div>
            </div>
            {selectedHost?.bookingId && !selectedHost.isCompleted && (
              <button
                type="button"
                onClick={() => navigate(`/join-tour/${selectedHost.bookingId}`)}
                className="min-h-[48px] px-4 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 active:scale-95 transition-transform cursor-pointer"
              >
                <Camera className="size-4" />
                <span>Join Video Call</span>
              </button>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              {selectedHost && (
                <button
                  type="button"
                  onClick={() => setTourMgmtOpen((prev) => !prev)}
                  className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold px-3 h-9 inline-flex items-center gap-1 cursor-pointer transition-transform duration-200 active:scale-95"
                >
                  <span>Tour</span>
                  {tourMgmtOpen ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setReportSheetOpen(true)}
                aria-label="More chat options"
                className="size-10 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-transform duration-200 active:scale-95"
              >
                <MoreHorizontal className="size-5" />
              </button>
            </div>
          </div>

          {/* Collapsible Tour Management Banner (under header) */}
          {selectedHost && tourMgmtOpen && (
            <div className="px-4 py-3 sm:px-6 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200/70 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">Tour Management</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Two-sided confirmation releases M-Pesa payout safely after the tour.
                  </p>
                </div>
              </div>

              {selectedHost.isHost ? (
                selectedHost.travelerConfirmedCompletion || selectedHost.isCompleted ? (
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-4 min-h-[40px]">
                    <CheckCircle2 className="size-4" />
                    <span>Tour completed &amp; payout released</span>
                  </div>
                ) : selectedHost.hostConfirmedCompletion ? (
                  <button
                    type="button"
                    disabled
                    className="min-h-[44px] rounded-full w-full md:w-auto px-5 bg-slate-100 text-slate-500 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Clock className="size-4" />
                    <span>Waiting for Traveler to confirm...</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={processingAction}
                    onClick={handleHostRequestCompletion}
                    className="min-h-[44px] rounded-full w-full md:w-auto px-5 bg-[#0D6F73] hover:bg-[#095457] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-transform duration-200 active:scale-95"
                  >
                    {processingAction ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="size-4" />
                    )}
                    <span>Complete Tour &amp; Request Payout</span>
                  </button>
                )
              ) : selectedHost.travelerConfirmedCompletion || selectedHost.isCompleted ? (
                <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-4 min-h-[40px]">
                  <CheckCircle2 className="size-4" />
                  <span>Tour confirmed &amp; payment released</span>
                </div>
              ) : selectedHost.hostConfirmedCompletion ? (
                <button
                  type="button"
                  disabled={processingAction}
                  onClick={handleTravelerConfirmPayout}
                  className="min-h-[44px] rounded-full w-full md:w-auto px-5 bg-[#F4A261] hover:bg-[#e78f48] disabled:opacity-60 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-transform duration-200 active:scale-95"
                >
                  {processingAction ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-4" />
                  )}
                  <span>Confirm Tour Happened &amp; Release Payment</span>
                </button>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Once your host marks the tour complete, you can confirm here to release their M-Pesa payout.
                </p>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Payout issue? Contact{" "}
                <a
                  href="mailto:welcome@ausaguide.com,ausaguides@gmail.com"
                  className="font-semibold text-[#0D6F73] hover:underline"
                >
                  welcome@ausaguide.com
                </a>
              </p>
            </div>
          )}

          {/* Safety Tip */}
          <div className="px-4 pt-2.5 pb-1 sm:px-6 bg-[#FAF9F6] dark:bg-slate-950">
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-500/20 rounded-xl px-3 py-1.5">
              🛡️ Tip: If you ever feel unsafe, tap the menu icon to report. Screenshot or record calls for our safety team.
            </p>
          </div>

          {/* Message Thread (Scrollable) */}
          <div className="flex-1 overflow-y-auto pb-20 px-4 py-3 sm:px-6 space-y-3 bg-[#FAF9F6] dark:bg-slate-950 momentum-scroll">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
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
                          : "bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-slate-900 dark:text-white"
                      )}
                    >
                      {m.message}
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Sticky Bottom Chat Input Box */}
          <div className="sticky bottom-0 w-full bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 px-3 py-2.5 sm:px-6 sm:py-3.5">
            {selectedHost?.isCompleted ? (
              <div className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full px-4 py-2 text-xs font-semibold text-center w-full max-w-sm mx-auto">
                This tour has ended. Chat is read-only.
              </div>
            ) : (
              <form onSubmit={handleSend} className="flex items-center gap-2 sm:gap-3">
                <input
                  id="chat-message-input"
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    selectedHost
                      ? `Message ${selectedHost.hostName}...`
                      : "Select a confirmed host..."
                  }
                  disabled={!selectedHost}
                  className="flex-1 min-w-0 h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
                <button
                  type="submit"
                  disabled={!selectedHost || !draft.trim() || sending}
                  className="rounded-full bg-[#0D6F73] hover:bg-[#095457] disabled:opacity-50 text-white text-xs font-bold px-4 sm:px-6 h-12 min-h-[48px] inline-flex items-center gap-1.5 transition-transform duration-200 active:scale-95 shrink-0 cursor-pointer"
                >
                  <Send className="size-3.5" />
                  Send
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Report User Action Sheet */}
      {reportSheetOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setReportSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-black/5 dark:border-white/10 shadow-[0_24px_48px_rgba(0,0,0,0.2)] p-6 space-y-4 origin-bottom transition-transform duration-300 ease-spring"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Chat Safety Options</h3>
              <button
                type="button"
                onClick={() => setReportSheetOpen(false)}
                aria-label="Close options"
                className="size-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setReportSheetOpen(false)
                toast.warning(
                  "Report escalated to Trust & Safety (welcome@ausaguide.com). Please attach a screenshot if needed."
                )
              }}
              className="w-full rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold px-5 min-h-[48px] inline-flex items-center justify-center gap-2 shadow-sm transition-transform duration-200 active:scale-95 cursor-pointer"
            >
              <ShieldAlert className="size-4" />
              <span>Report User</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
