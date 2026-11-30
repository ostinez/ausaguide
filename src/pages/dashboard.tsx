import { useEffect, useState, useCallback, useMemo } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { format } from "date-fns"
import {
 Plus,
 MapPin,
 Calendar,
 DollarSign,
 ShieldCheck,
 TrendingUp,
 Eye,
 Clock,
 ArrowRight,
 MessageSquare,
 Lightbulb,
 Bell,
 Settings,
 Menu,
 Loader2,
 CheckCircle2,
 ChevronRight,
 ChevronDown,
 ChevronUp,
 CreditCard,
 Wallet,
} from "lucide-react"
import NotificationBell from "@/components/ui/NotificationBell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SkeletonDashboard } from "@/components/ui/Skeleton"
import {
 Card,
 CardAction,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
} from "@/components/ui/card"
import type { BookingStatus, Tour, Booking, Profile } from "@/lib/types"
import { fetchToursByHostId } from "@/lib/api/tours";
import { fetchHostByUserId, fetchBookingsByGuestId, fetchBookingsByHostId, fetchProfileById, type HostRecord } from "@/lib/api/hosts";
import ReviewList from "@/components/ui/ReviewList";
import { updateBookingStatus } from "@/lib/api/bookings"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { GlassmorphismSidebar } from "@/components/ui/GlassmorphismSidebar"
import { usePlatform } from "@/hooks/use-platform"
import { HostVerificationBanners } from "@/components/host/HostVerificationBanners"
import { TermsGateModal } from "@/components/dashboard/TermsGateModal"
import { StatCard } from "@/components/dashboard/StatCard"
import { TourRow } from "@/components/dashboard/TourRow"
import { BookingRow } from "@/components/dashboard/BookingRow"
import { PendingBookingRow } from "@/components/dashboard/PendingBookingRow"
import { HostSettingsPanel } from "@/components/dashboard/HostSettingsPanel"
import { TravelerMapDashboard } from "@/components/dashboard/TravelerMapDashboard"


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
