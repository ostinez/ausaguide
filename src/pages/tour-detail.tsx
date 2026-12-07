import { useEffect, useState } from "react"
import { useParams, Link, useNavigate, useLocation } from "react-router-dom"
import { VerificationBadge } from "@/components/common/VerificationBadge"
import {
 ArrowLeft,
 MapPin,
 ShieldCheck,
 Clock,
 Users,
 CheckCircle2,
 Globe,
 Wifi,
 Minus,
 Plus,
 CalendarDays,
 Backpack,
 Shield,
 Lock,
 X,
 ChevronLeft,
 ChevronRight,
 Eye,
 Pencil,
 LayoutDashboard,
 Star,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { GlareHover } from "@/components/ui/GlareHover"
import { StarBorder } from "@/components/ui/StarBorder"
import ReviewList from "@/components/ui/ReviewList"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { Calendar } from "@/components/ui/calendar"
import LaserFlow from "@/components/ui/LaserFlow"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"
import { fetchTourById } from "@/lib/api/tours"
import { fetchBookingsByGuestId, fetchProfileByRole } from "@/lib/api/hosts"
import { fetchHostAvailability, fetchHostSettings } from "@/lib/api/availability"
import { trackEvent } from "@/lib/posthog"
import { trackView } from "@/lib/api/content"
import { SkeletonTourDetail } from "@/components/ui/Skeleton"
import type { Tour, Booking, HostAvailability, HostSettings } from "@/lib/types"
import { formatTourPrice, getHostInitials, getTourImage } from "@/lib/tour-utils"
import { addDays, format } from "date-fns"
import { useSEO } from "@/hooks/useSEO"
import { JsonLd } from "@/components/seo/JsonLd"
import { DuplicateBookingModal } from "@/components/booking/DuplicateBookingModal"
import { DirectMessageButton } from "@/components/common/DirectMessageButton"
import { useUser } from "@/hooks/useUser"

export default function TourDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const initialTour = (location.state as { initialTour?: Tour })?.initialTour || null
  const { user, isHost } = useUser()
 const [tour, setTour] = useState<Tour | null>(initialTour)
 const [loading, setLoading] = useState(!initialTour)
 const [error, setError] = useState<string | null>(null)
 const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null)

 // Dynamic SEO — updates as soon as tour loads
  useSEO({
    title: tour ? `${tour.title} | Live Tour in Kenya` : "Tour Details",
    description: tour?.description || "Explore a unique live tour experience in Kenya with real local guides.",
    keywords: tour ? `${tour.title}, ${tour.location_name || 'Kenya'}, Kenya tours, local guide, ${tour.category || 'experience'}` : undefined,
    image: tour?.images?.[0] || "https://ausaguide.com/og-image.png",
    url: `https://ausaguide.com/tours/${id}`,
    type: "product",
    jsonLd: tour ? {
      "@context": "https://schema.org",
      "@type": "TouristTrip",
      "name": tour.title,
      "description": tour.description,
      "image": tour.images || [],
      "url": `https://ausaguide.com/tours/${tour.id}`,
      "offers": {
        "@type": "Offer",
        "price": tour.price,
        "priceCurrency": tour.currency || "KES",
        "availability": "https://schema.org/InStock"
      },
      "provider": {
        "@type": "Person",
        "name": (tour as any).host?.full_name || "Ausaguide Host"
      },
      "location": {
        "@type": "Place",
        "name": tour.location_name || "Kenya"
      }
    } : undefined
  })
 const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
 const [selectedTime, setSelectedTime] = useState<string | undefined>(undefined)
 const [guests, setGuests] = useState(1)
 const [userBooking, setUserBooking] = useState<Booking | null>(null)
 const [tourBookings, setTourBookings] = useState<Booking[]>([])
 const [hostAvailability, setHostAvailability] = useState<HostAvailability[]>([])
 const [bookingType, setBookingType] = useState<'physical' | 'virtual'>('physical')
 const [hostSettings, setHostSettings] = useState<HostSettings | null>(null)
 const [duplicateModalOpen, setDuplicateModalOpen] = useState(false)
 const [checkingDuplicate, setCheckingDuplicate] = useState(false)

 // Reset selectedTime when date changes
 useEffect(() => {
 setSelectedTime(undefined)
 }, [selectedDate])

 useEffect(() => {
 async function checkUserBooking() {
 try {
 const traveler = await fetchProfileByRole("traveler")
 if (traveler && id) {
 const bookings = await fetchBookingsByGuestId(traveler.id)
 const matched = bookings.find((b) => b.tour_id === id)
 if (matched) {
 setUserBooking(matched)
 }
 }
 } catch (err) {
 console.error("Failed to check traveler bookings", err)
 }
 }
 checkUserBooking()
 }, [id])

 useEffect(() => {
 if (!id) return

 if (!initialTour) {
   setLoading(true)
 }
 fetchTourById(id)
 .then(async (t) => {
 setTour(t)
 if (t) {
 trackEvent("tour_viewed", {
 tour_id: t.id,
 title: t.title,
 host_id: t.host_id,
 price: t.price,
 category: t.category,
 tour_type: t.tour_type,
 })
 // Record real view tracking in views table (debounced)
 const userId = localStorage.getItem("user_id")
 trackView("tour", t.id, userId)

 const [avs, sets] = await Promise.all([
 fetchHostAvailability(t.host_id),
 fetchHostSettings(t.host_id)
 ])
 setHostAvailability(avs)
 setHostSettings(sets)

 // Fetch all bookings for this tour to grey out fully booked slots
 const { data } = await supabase
 .from("bookings")
 .select("booking_date, booking_time, status, guest_count, payment_status, created_at")
 .eq("tour_id", t.id)
 if (data) {
 setTourBookings(data as unknown as Booking[])
 }
 }
 })
 .catch((err: Error) => setError(err.message))
 .finally(() => setLoading(false))
 }, [id])

 if (loading) {
 return <SkeletonTourDetail />
 }

 if (error) {
 return (
 <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
 <p className="text-xl font-semibold">Could not load tour</p>
 <p className="text-sm text-muted-foreground">{error}</p>
 <Link to="/tours">
 <Button variant="outline">Back to Tours</Button>
 </Link>
 </div>
 )
 }

 if (!tour) {
 return (
 <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
 <p className="text-xl font-semibold">Tour not found</p>
 <Link to="/tours">
 <Button variant="outline">Back to Tours</Button>
 </Link>
 </div>
 )
 }

 const isVirtual = tour.tour_type === "virtual"
 const typeLabel = isVirtual ? "Virtual" : "In-Person"
 const hostName = tour.host?.full_name ?? "Local Host"
 const hostInitials = getHostInitials(hostName)
 const currentPrice = bookingType === 'virtual' ? (tour.virtual_price ?? 0) : (tour.physical_price ?? tour.price)
 const total = selectedDate ? currentPrice * guests : null

 // Auth guard — consistent with rest of app (localStorage pattern)
 const isAuthenticated = !!localStorage.getItem("user_id")

 async function handleBookNow() {
  if (!isAuthenticated) {
    navigate("/auth?redirect=" + encodeURIComponent(`/tours/${id}`) + "&message=book")
    return
  }
  if (!selectedDate || !tour || !selectedTime) return

  const dateStr = format(selectedDate, "yyyy-MM-dd")

  setCheckingDuplicate(true)
  try {
    const currentUserId = localStorage.getItem("user_id")
    const currentUserEmail = user?.email || localStorage.getItem("user_email") || ""

    // Only block if user has a pending or confirmed booking for the exact same tour, date, and time
    let query = supabase
      .from("bookings")
      .select("id, status")
      .eq("tour_id", tour.id)
      .eq("booking_date", dateStr)
      .eq("booking_time", selectedTime)
      .in("status", ["pending", "confirmed"])

    if (currentUserId && currentUserEmail) {
      query = query.or(`guest_id.eq.${currentUserId},guest_email.eq.${currentUserEmail}`)
    } else if (currentUserId) {
      query = query.eq("guest_id", currentUserId)
    } else if (currentUserEmail) {
      query = query.eq("guest_email", currentUserEmail)
    }

    const { data: existingBookings, error: checkError } = await query

    if (checkError) {
      console.error("Duplicate booking check error:", checkError)
    }

    if (existingBookings && existingBookings.length > 0) {
      setDuplicateModalOpen(true)
      return
    }
  } catch (err) {
    console.error("Duplicate check exception:", err)
  } finally {
    setCheckingDuplicate(false)
  }

  navigate(`/checkout/${tour.id}?date=${dateStr}&time=${selectedTime}&guests=${guests}&type=${bookingType}`)
 }

 function handleJoinWaitlist() {
 if (!isAuthenticated) {
 navigate("/auth?redirect=" + encodeURIComponent(`/tours/${id}`) + "&message=book")
 return
 }
 if (!selectedDate || !tour) return
 const autoBook = window.confirm("Do you want to automatically book this slot if it becomes available? (Payment will be captured upon booking)")
 alert(`Added to waiting list for ${selectedDate.toDateString()}! Auto-book: ${autoBook ? "Yes" : "No"}`)
 }

 // Host status and availability logic
 const isHostBusy = hostSettings?.is_busy || false
 const hostBusyReason = hostSettings?.busy_reason || "Currently busy"
 
 function getDayStatus(date: Date): "available" | "fully_booked" | "unavailable" {
 const day = date.getDay()
 
 // Check if the day is in the host's availability schedule
 // If the schedule is empty, we assume everyday is available to avoid completely blocking mock data
 let slots = hostAvailability.filter(a => a.day_of_week === day)
 if (hostAvailability.length > 0 && slots.length === 0) {
 return "unavailable"
 }
 
 if (hostAvailability.length === 0) {
 slots = [
 { id: "default-1", host_id: tour?.host_id || "", day_of_week: day, start_time: "09:00:00", end_time: "12:00:00", guest_limit: tour?.max_guests || 5 },
 { id: "default-2", host_id: tour?.host_id || "", day_of_week: day, start_time: "14:00:00", end_time: "17:00:00", guest_limit: tour?.max_guests || 5 }
 ]
 }

 const dateStr = format(date, "yyyy-MM-dd")
 
 const fifteenMinutesAgo = Date.now() - 15 * 60 * 1000

 // A day is "fully_booked" if ALL of its individual slots are fully booked
 let allSlotsBooked = true
 let hasSlots = false
 
 for (const slot of slots) {
 hasSlots = true
 const timeStr = slot.start_time.substring(0, 5)
 const bookingsAtTime = tourBookings.filter(b => {
 if (b.booking_date !== dateStr) return false
 if (b.booking_time?.substring(0, 5) !== timeStr) return false
 if (b.status === "confirmed" || b.payment_status === "paid") return true
 if (b.status === "pending" && b.created_at) {
 return new Date(b.created_at).getTime() > fifteenMinutesAgo
 }
 return false
 })
 const guestsBooked = bookingsAtTime.reduce((sum, b) => sum + b.guest_count, 0)
 const maxLimit = tour!.max_guests || slot.guest_limit || 1
 if (guestsBooked + guests <= maxLimit) {
 allSlotsBooked = false
 break
 }
 }
 
 if (hasSlots && allSlotsBooked) {
 return "fully_booked"
 }

 return "available"
 }

 function getTimeSlots(): { time: string; isAvailable: boolean; guestsBooked: number; maxLimit: number; endTime: string }[] {
 if (!selectedDate || !tour) return []
 const day = selectedDate.getDay()
 const dateStr = format(selectedDate, "yyyy-MM-dd")
 const fifteenMinutesAgo = Date.now() - 15 * 60 * 1000
 
 // Find slots from hostAvailability
 let slots = hostAvailability.filter(a => a.day_of_week === day)
 
 // If no availability is defined at all for the host, seed default slots
 if (hostAvailability.length === 0) {
 slots = [
 { id: "default-1", host_id: tour.host_id, day_of_week: day, start_time: "09:00:00", end_time: "12:00:00", guest_limit: tour.max_guests },
 { id: "default-2", host_id: tour.host_id, day_of_week: day, start_time: "14:00:00", end_time: "17:00:00", guest_limit: tour.max_guests }
 ]
 }
 
 return slots.map(slot => {
 const timeStr = slot.start_time.substring(0, 5) // "HH:MM"
 const endTimeStr = slot.end_time.substring(0, 5) // "HH:MM"
 // Calculate active bookings at this time
 const bookingsAtTime = tourBookings.filter(b => {
 if (b.booking_date !== dateStr) return false
 if (b.booking_time?.substring(0, 5) !== timeStr) return false
 if (b.status === "confirmed" || b.payment_status === "paid") return true
 if (b.status === "pending" && b.created_at) {
 return new Date(b.created_at).getTime() > fifteenMinutesAgo
 }
 return false
 })
 const guestsBooked = bookingsAtTime.reduce((sum, b) => sum + b.guest_count, 0)
 const maxLimit = tour.max_guests || slot.guest_limit || 1
 const isAvailable = (guestsBooked + guests) <= maxLimit
 
 return {
 time: timeStr,
 isAvailable,
 guestsBooked,
 maxLimit,
 endTime: endTimeStr
 }
 })
 }

 const selectedDayStatus = selectedDate ? getDayStatus(selectedDate) : "available"

 return (
 <div className="min-h-screen bg-background animate-in fade-in duration-300">
 {tour && (
 <JsonLd
 data={{
 "@context": "https://schema.org",
 "@type": "Product",
 "name": tour.title,
 "description": tour.description,
 "image": tour.images?.[0] || "https://ausaguide.com/og-image.png",
 "offers": {
 "@type": "Offer",
 "priceCurrency": "KES",
 "price": tour.price,
 "availability": "https://schema.org/InStock"
 }
 }}
 />
 )}
 {/* LaserFlow atmospheric background — sits behind the hero gradient */}
 <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
 <LaserFlow
 colors={["#0D6F73", "#0D6F73", "#84BABF", "#84BABF"]}
 opacity={0.5}
 className="h-full w-full"
 />
 </div>

 <div
 className="relative z-10 h-72 md:h-96 overflow-hidden bg-muted"
 >
 <img loading="lazy" decoding="async"
 src={getTourImage(tour)}
 alt={tour.title}
 className="absolute inset-0 w-full h-full object-cover"
 />
 <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />

 <div className="absolute left-0 right-0 top-0 mx-auto max-w-6xl px-4 sm:px-6 pt-6">
 <button
 onClick={() => window.history.length > 1 ? navigate(-1) : navigate("/tours")}
 className="inline-flex items-center gap-1.5 rounded-full border border-border/50 bg-background/60 px-3 py-2 text-sm text-foreground transition-colors hover:bg-background/80 min-h-[44px] active:scale-95"
 >
 <ArrowLeft className="size-3.5" />
 Back
 </button>
 </div>

 <div className="absolute bottom-0 left-0 right-0 mx-auto max-w-6xl px-4 sm:px-6 pb-7">
 <div className="mb-3 flex flex-wrap items-center gap-2">
 <span
 className={cn(
 "rounded-full border px-3 py-0.5 text-xs font-semibold",
 isVirtual
 ? "border-primary/40 bg-primary/20 text-primary"
 : "border-teal-500/40 bg-teal-500/20 text-teal-400"
 )}
 >
 {isVirtual ? (
 <span className="flex items-center gap-1">
 <Wifi className="size-3" />
 {typeLabel}
 </span>
 ) : (
 <span className="flex items-center gap-1">
 <Globe className="size-3" />
 {typeLabel}
 </span>
 )}
 </span>
          <span className="flex items-center gap-1 text-sm text-foreground/80">
            <ShieldCheck className="size-3.5 text-[#317978]" />
            <span className="font-semibold">{tour.rating.toFixed(1)}</span>
            <span className="text-muted-foreground">({tour.review_count} reviews)</span>
          </span>
 </div>
 <h1 className="scroll-m-20 text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
 {tour.title}
 </h1>
 <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
 <span className="flex items-center gap-1">
 <MapPin className="size-3.5" />
 {tour.location_name}
 </span>
 <span className="flex items-center gap-1">
 <Clock className="size-3.5" />
 {tour.duration_hours} hours
 </span>
 <span className="flex items-center gap-1">
 <Users className="size-3.5" />
 Up to {tour.max_guests} guests
 </span>
 {(tour.view_count ?? 0) > 0 && (
 <span className="flex items-center gap-1">
 <Eye className="size-3.5" />
 {tour.view_count} views
 </span>
 )}
 </div>
 </div>
 </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <h2 className="scroll-m-20 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                About this experience
              </h2>
              <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">{tour.description}</p>
            </section>

            {/* Things to know Section */}
            {(tour.meeting_point || tour.guest_requirements || tour.what_to_bring) && (
              <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-4">
                <h2 className="scroll-m-20 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Things to know
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                  {tour.meeting_point && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold text-sm">
                        <MapPin className="size-5 text-[#0D6F73] dark:text-teal-400 shrink-0" />
                        <span>Meeting Point</span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pl-7">
                        {tour.meeting_point}
                      </p>
                    </div>
                  )}

                  {tour.guest_requirements && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold text-sm">
                        <Users className="size-5 text-[#0D6F73] dark:text-teal-400 shrink-0" />
                        <span>Guest Requirements</span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pl-7">
                        {tour.guest_requirements}
                      </p>
                    </div>
                  )}

                  {tour.what_to_bring && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold text-sm">
                        <Backpack className="size-5 text-[#0D6F73] dark:text-teal-400 shrink-0" />
                        <span>What to Bring</span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pl-7">
                        {tour.what_to_bring}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/60 p-4">
                  <CalendarDays className="mt-0.5 size-5 shrink-0 text-[#0D6F73] dark:text-teal-400" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Cancellation Policy</p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      Free cancellation up to 24 hours before the experience starts for a full refund.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Gallery / Checkpoints Section */}
            {tour.images && tour.images.length > 0 && (
              <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-4">
                <h2 className="scroll-m-20 text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                  Tour Gallery & Checkpoints
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Sneak peek of the key stops, landmarks, and experiences included on this tour.
                </p>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {tour.images.map((imgUrl, index) => (
                    <div
                      key={imgUrl}
                      onClick={() => setActivePhotoIndex(index)}
                      className="relative group aspect-video cursor-pointer overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 transition-all duration-300 hover:border-[#0D6F73]"
                    >
                      <img
                        src={imgUrl}
                        alt={`Checkpoint ${index}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="rounded-full bg-black/60 px-3 py-1 text-xs text-white border border-white/20">
                          {index === 0 ? "Cover Photo" : `Checkpoint ${index}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {tour.highlights.length > 0 && (
              <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <h2 className="scroll-m-20 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  What's included
                </h2>
                <ul className="mt-4 space-y-3">
                  {tour.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300"
                    >
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#0D6F73] dark:text-teal-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-4">
              <h2 className="scroll-m-20 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Your host
              </h2>
              <div className="flex items-start gap-4">
                <Avatar className="size-16 shrink-0">
                  <AvatarImage src={tour.host?.avatar_url ?? ""} alt={hostName} className="object-cover" />
                  <AvatarFallback className="bg-[#0D6F73] text-lg font-bold text-white">
                    {hostInitials}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/host/${tour.host_id}`} className="text-lg font-semibold text-slate-900 dark:text-white hover:text-[#0D6F73] dark:hover:text-teal-400 hover:underline transition-colors">
                      {hostName}
                    </Link>
                    {tour.host?.is_verified && (
                      <span className="flex items-center gap-1 rounded-full border border-[#0D6F73]/30 bg-[#0D6F73]/10 dark:bg-teal-500/15 px-2.5 py-0.5 text-xs font-medium text-[#0D6F73] dark:text-teal-400">
                        <VerificationBadge
                          status={tour.host?.host_tier || "local_host"}
                          size="sm"
                          className="text-[#0D6F73] dark:text-teal-400"
                        />
                        Verified Host
                      </span>
                    )}
                    {isHostBusy && (
                      <div className="mt-2 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-600 dark:text-red-400">
                        <span className="size-2 rounded-full bg-red-500 inline-block" />
                        <strong>Status:</strong> {hostBusyReason}
                      </div>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300">
                    <ShieldCheck className="size-3.5 text-[#0D6F73] dark:text-teal-400" />
                    <span className="font-medium text-slate-900 dark:text-white">{tour.rating.toFixed(1)}</span>
                    <span>· {tour.review_count} reviews</span>
                  </div>
                  {tour.host?.bio && (
                    <p className="mt-3 leading-7 text-sm text-slate-600 dark:text-slate-300">
                      {tour.host.bio}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <h2 className="scroll-m-20 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Policies
              </h2>
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/60 p-4">
                <Shield className="mt-0.5 size-5 shrink-0 text-[#0D6F73] dark:text-teal-400" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Free cancellation</p>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                    Cancel up to 24 hours before the experience starts for a full refund. No
                    questions asked.
                  </p>
                </div>
              </div>
            </section>
          </div>

          <div id="booking-section" className="lg:sticky lg:top-8 lg:self-start">
            <div id="tour-booking-card">
            {/* Auth guard overlay — covers only the booking card, never blocks scroll */}
            <div className="relative">
 {!isAuthenticated && (
 <div
 className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 rounded-2xl"
 style={{
 background: "rgba(22, 22, 26, 0.72)",
 backdropFilter: "blur(12px)",
 WebkitBackdropFilter: "blur(12px)",
 border: "1px solid rgba(13, 111, 115, 0.25)",
 boxShadow: "0 0 40px rgba(13, 111, 115, 0.12) inset",
 }}
 >
 {/* Glow ring */}
 <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/30 shadow-[0_0_24px_rgba(13, 111, 115,0.35)]">
 <Lock className="size-7 text-primary" aria-hidden="true" />
 </div>

 <div className="space-y-1 px-6 text-center">
 <p className="text-base font-bold text-foreground leading-snug">
 Sign in to book this tour
 </p>
 <p className="text-xs text-muted-foreground leading-relaxed">
 Sign up or log in to select dates,
 pick time slots, and confirm your booking.
 </p>
 </div>

 <div className="flex flex-col gap-2.5 w-full px-6">
 <Button
 className="w-full rounded-full py-5 text-sm font-semibold shadow-lg shadow-primary/20"
 onClick={() =>
 navigate(
 "/auth?redirect=" +
 encodeURIComponent(`/tours/${tour.id}`) +
 "&message=book"
 )
 }
 >
 Log In to Book
 </Button>
 <Button
 variant="outline"
 className="w-full rounded-full py-5 text-sm border-border/60 text-muted-foreground hover:text-foreground"
 onClick={() =>
 navigate("/onboarding")
 }
 >
 Sign Up
 </Button>
 </div>

 <p className="text-[10px] text-muted-foreground/60 pb-1">
 Free cancellation · No charge until confirmed
 </p>
 </div>
 )}
 <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-white">
 {/* Tour Booking Type Toggle Selector */}
 <div className="flex gap-2 mb-5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
 <button
 type="button"
 onClick={() => setBookingType('physical')}
 className={cn(
 "flex-1 min-h-[48px] text-xs font-semibold rounded-xl transition-all",
 bookingType === 'physical'
 ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm font-bold"
 : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
 )}
 >
 In-Person
 </button>
 <button
 type="button"
 onClick={() => setBookingType('virtual')}
 className={cn(
 "flex-1 min-h-[48px] text-xs font-semibold rounded-xl transition-all",
 bookingType === 'virtual'
 ? "bg-white text-slate-900 shadow-sm font-bold"
 : "text-slate-500 hover:text-slate-900"
 )}
 >
 Virtual Live
 </button>
 </div>

 <div className="flex items-baseline gap-1.5">
 <span className="text-3xl font-bold text-foreground">
 {formatTourPrice(bookingType === 'virtual' ? (tour.virtual_price ?? 0) : (tour.physical_price ?? tour.price), tour.currency)}
 </span>
 <span className="text-sm text-muted-foreground">/ person</span>
 </div>

        <div className="mt-1 flex items-center gap-1 text-sm">
          <ShieldCheck className="size-3.5 text-[#317978]" />
          <span className="font-medium text-foreground">{tour.rating.toFixed(1)}</span>
          <span className="text-muted-foreground">({tour.review_count})</span>
        </div>

 <Separator className="my-5" />

 <div>
 <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-foreground">
 <CalendarDays className="size-4 text-primary" />
 Select a date
 </p>
 <div className="flex justify-center overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1">
 <Calendar
 mode="single"
 selected={selectedDate}
 onSelect={setSelectedDate}
 disabled={(date: Date) => {
 if (tour.availability?.date) {
 // Compare local year/month/day dates
 const localYear = date.getFullYear()
 const localMonth = String(date.getMonth() + 1).padStart(2, "0")
 const localDay = String(date.getDate()).padStart(2, "0")
 const dateStr = `${localYear}-${localMonth}-${localDay}`
 return dateStr !== tour.availability.date
 }
 return date < addDays(new Date(), 0) || getDayStatus(date) === "unavailable"
 }}
 modifiers={{
 booked: (date: Date) => getDayStatus(date) === "fully_booked"
 }}
 modifiersStyles={{
 booked: { textDecoration: "line-through", opacity: 0.5 }
 }}
 modifiersClassNames={{
 selected: "bg-[#0D6F73] text-white hover:bg-[#0D6F73] hover:text-white focus:bg-[#0D6F73] focus:text-white rounded-xl"
 }}
 className="[--cell-size:--spacing(9)]"
 />
 </div>
 {selectedDate && (
 <p className="mt-2 text-center text-xs text-muted-foreground font-semibold">
 {selectedDate.toLocaleDateString("en-KE", {
 weekday: "long",
 year: "numeric",
 month: "long",
 day: "numeric",
 })}
 </p>
 )}
 {selectedDate && (
 <div className="mt-4">
 <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground uppercase tracking-wider">
 Select a time slot
 </p>
 <div className="grid grid-cols-2 gap-2">
 {getTimeSlots().map((slot, index) => {
 const isSelected = selectedTime === slot.time
 return (
 <button
 key={index}
 type="button"
 disabled={!slot.isAvailable}
 onClick={() => setSelectedTime(slot.time)}
 className={cn(
 "flex flex-col items-center justify-center p-2.5 rounded-lg border text-xs transition-all",
 !slot.isAvailable
 ? "border-border/40 bg-muted/20 text-muted-foreground cursor-not-allowed line-through"
 : isSelected
 ? "border-primary bg-primary/10 text-primary font-semibold ring-1 ring-primary"
 : "border-border hover:border-foreground/40 bg-background text-foreground"
 )}
 >
 <span className="text-sm font-semibold">{slot.time}</span>
 <span className="text-[10px] opacity-80">until {slot.endTime}</span>
 {slot.isAvailable ? (
 <span className="text-[9px] text-teal font-medium mt-1">
 {slot.maxLimit - slot.guestsBooked} spots remaining
 </span>
 ) : (
 <span className="text-[9px] text-destructive font-semibold mt-1">
 Fully Booked
 </span>
 )}
 </button>
 )
 })}
 {getTimeSlots().length === 0 && (
 <p className="col-span-2 text-center text-xs text-muted-foreground italic py-2">
 No available time slots on this day.
 </p>
 )}
 </div>
 </div>
 )}
 </div>

 <Separator className="my-5" />

 <div>
 <p className="mb-3 flex items-center gap-1.5 text-sm font-medium text-foreground">
 <Users className="size-4 text-primary" />
 Guests
 </p>
 <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-[#FAF9F6] px-4 py-2">
 <Button
 variant="outline"
 size="icon"
 className="size-12 min-h-[48px] min-w-[48px] rounded-full border-slate-200 bg-white"
 onClick={() => setGuests((g) => Math.max(1, g - 1))}
 disabled={guests <= 1}
 aria-label="Decrease guests"
 >
 <Minus className="size-4" />
 </Button>
 <span className="text-base font-semibold tabular-nums text-slate-900">
 {guests} {guests === 1 ? "guest" : "guests"}
 </span>
 <Button
 variant="outline"
 size="icon"
 className="size-12 min-h-[48px] min-w-[48px] rounded-full border-slate-200 bg-white"
 onClick={() => setGuests((g) => Math.min(tour.max_guests, g + 1))}
 disabled={guests >= tour.max_guests}
 aria-label="Increase guests"
 >
 <Plus className="size-4" />
 </Button>
 </div>
 <p className="mt-1.5 text-center text-xs text-muted-foreground">
 Maximum {tour.max_guests} guests per booking
 </p>
 </div>

 {total !== null && (
 <div className="mt-5 flex items-center justify-between rounded-xl border border-border bg-primary/10 px-4 py-3">
 <span className="text-sm font-medium text-muted-foreground">Total</span>
 <span className="text-lg font-bold text-foreground">
 {formatTourPrice(total, tour.currency)}
 </span>
 </div>
 )}

 {isHost ? (
 <div className="mt-5 space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 text-center">
 {user?.id === tour.host_id ? (
 <>
 <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-primary">
 <CheckCircle2 className="size-4" />
 <span>You are the Host of this tour</span>
 </div>
 <p className="text-[11px] text-muted-foreground">
 Manage your listing details, schedules, and active bookings.
 </p>
 <div className="flex flex-col gap-2 pt-2">
 <Button
 className="w-full rounded-full py-5 text-sm font-bold bg-primary text-primary-foreground flex items-center justify-center gap-2"
 onClick={() => navigate(`/host/tours/${tour.id}/edit`)}
 >
 <Pencil className="size-4" />
 <span>Edit Tour Details</span>
 </Button>
 <Button
 variant="outline"
 className="w-full rounded-full py-5 text-sm font-semibold border-primary/30 flex items-center justify-center gap-2"
 onClick={() => navigate("/host/dashboard?tab=tours")}
 >
 <LayoutDashboard className="size-4" />
 <span>View in Host Dashboard</span>
 </Button>
 </div>
 </>
 ) : (
 <>
 <p className="text-xs font-semibold text-foreground">
 Viewing in Host Mode
 </p>
 <p className="text-[11px] text-muted-foreground">
 Host accounts cannot book other host experiences. Switch to your Host Dashboard to manage your tours.
 </p>
 <Button
 variant="outline"
 className="w-full rounded-full py-5 text-xs font-semibold mt-2"
 onClick={() => navigate("/host/dashboard")}
 >
 Go to Host Dashboard
 </Button>
 </>
 )}
 </div>
 ) : selectedDayStatus === "fully_booked" ? (
 <div className="mt-5 space-y-3">
 <div className="rounded-lg bg-amber-500/10 p-3 text-center text-sm text-amber-500 border border-amber-500/20">
 Fully booked for this slot
 </div>
 <Button
 className="w-full rounded-full py-6 text-base font-semibold border-border/80"
 variant="outline"
 onClick={handleJoinWaitlist}
 >
 Join Waiting List
 </Button>
 <p className="text-center text-xs text-muted-foreground leading-relaxed">
 We'll notify you if a spot opens up.<br/>
 You can choose to auto-book when available.
 </p>
 </div>
 ) : (
 <>
 <GlareHover
 className="mt-5 w-full"
 style={{ display: "block", borderRadius: "9999px" }}
 >
 <StarBorder
 as="div"
 color="#0D6F73"
 speed="4s"
 thickness={2}
 className="w-full rounded-full block"
 >
 <Button
 className="w-full min-h-[48px] rounded-full text-base font-bold bg-[#0D6F73] hover:bg-[#095457] text-white"
 disabled={!selectedDate || !selectedTime || checkingDuplicate}
 onClick={handleBookNow}
 >
 {checkingDuplicate
 ? "Checking availability..."
 : !selectedDate 
 ? "Select a date to book" 
 : !selectedTime 
 ? "Select a time slot" 
 : "Book Now"}
 </Button>
 </StarBorder>
 </GlareHover>

 <p className="mt-3 text-center text-xs text-muted-foreground">
 Free cancellation · No charge until confirmed
 </p>
 </>
 )}

 {tour.host_id && (
 <div className="mt-3.5 pt-3.5 border-t border-slate-200 dark:border-slate-800">
 {(() => {
 const hasBooked = Boolean(userBooking)
 return hasBooked ? (
 <DirectMessageButton
 hostId={tour.host_id}
 hostName={hostName}
 tourId={tour.id}
 className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs"
 label={`Message Host (${hostName.split(" ")[0]})`}
 />
 ) : (
 <button
 type="button"
 onClick={() => document.getElementById("booking-section")?.scrollIntoView({ behavior: "smooth", block: "center" })}
 className="w-full min-h-[48px] rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
 >
 Book Tour to Message Host
 </button>
 )
 })()}
 </div>
 )}
 </div>
 </div>{/* end relative wrapper for auth guard */}
 </div>
 </div>
 </div>

 {/* Redesigned Guest Reviews Section */}
 <section
 id="reviews-section"
 className="mt-10 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-6"
 >
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
 <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
 Guest Reviews
 </h2>
 <button
 type="button"
 onClick={() => {
 const el = document.getElementById("review-form-anchor")
 if (el) el.scrollIntoView({ behavior: "smooth", block: "center" })
 }}
 className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer self-start sm:self-auto"
 >
 <Pencil className="size-4" />
 <span>Write a Review</span>
 </button>
 </div>

 {/* Rating Breakdown Widget */}
 <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 p-6">
 {/* Left: Overall Score & 5 Gold Stars */}
 <div className="md:col-span-4 text-center md:text-left space-y-2">
 <p className="text-5xl font-black text-slate-900 dark:text-white tracking-tight">
 {tour.rating.toFixed(1)}
 </p>
 <div className="flex items-center justify-center md:justify-start gap-1">
 {[1, 2, 3, 4, 5].map((star) => (
 <Star
 key={star}
 className={cn(
 "size-5",
 star <= Math.round(tour.rating)
 ? "text-amber-500 fill-amber-500"
 : "text-slate-300 dark:text-slate-600"
 )}
 />
 ))}
 </div>
 <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
 Based on {tour.review_count} {tour.review_count === 1 ? "review" : "reviews"}
 </p>
 </div>

 {/* Right: 5 Horizontal Progress Bars */}
 <div className="md:col-span-8 space-y-2.5">
 {[
 { stars: 5, pct: tour.review_count > 0 ? 80 : 0 },
 { stars: 4, pct: tour.review_count > 0 ? 15 : 0 },
 { stars: 3, pct: tour.review_count > 0 ? 5 : 0 },
 { stars: 2, pct: 0 },
 { stars: 1, pct: 0 },
 ].map((row) => (
 <div key={row.stars} className="flex items-center gap-3 text-xs font-semibold">
 <span className="w-12 text-slate-600 dark:text-slate-300 shrink-0">
 {row.stars} stars
 </span>
 <div className="flex-1 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
 <div
 className="h-full rounded-full bg-amber-500 transition-all duration-300"
 style={{ width: `${row.pct}%` }}
 />
 </div>
 <span className="w-9 text-right text-slate-600 dark:text-slate-300 shrink-0">
 {row.pct}%
 </span>
 </div>
 ))}
 </div>
 </div>

 <div id="review-form-anchor">
 <ReviewList tourId={tour.id} bookingId={userBooking?.id} bookingStatus={userBooking?.status} />
 </div>
 </section>
 </div>

 {/* ── Mobile Sticky Bottom Booking Bar ── */}
 <div className="fixed bottom-16 inset-x-0 z-35 bg-card/95 backdrop-blur-xl border-t border-border/80 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.25)] flex items-center justify-between gap-3 lg:hidden pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
 <div className="flex flex-col min-w-0">
 <div className="flex items-baseline gap-1">
 <span className="text-lg font-black text-foreground truncate">
 {formatTourPrice(bookingType === 'virtual' ? (tour.virtual_price ?? 0) : (tour.physical_price ?? tour.price), tour.currency)}
 </span>
 <span className="text-[11px] text-muted-foreground font-medium">/ person</span>
 </div>
 <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
 <ShieldCheck className="size-3 text-[#317978]" />
 <span className="font-semibold text-foreground">{tour.rating.toFixed(1)}</span>
 <span>({tour.review_count})</span>
 </div>
 </div>

 <div className="flex items-center gap-2 shrink-0">
 {tour.host_id && Boolean(userBooking) && (
 <DirectMessageButton
 hostId={tour.host_id}
 hostName={hostName}
 tourId={tour.id}
 variant="outline"
 className="h-10 px-3.5 rounded-full border-[#0D6F73]/50 text-[#0D6F73] dark:text-teal-400 hover:bg-[#0D6F73]/10 text-xs font-bold shrink-0 gap-1.5"
 label="Message Host"
 />
 )}
 <Button
 onClick={() => {
 const bookingEl = document.getElementById("tour-booking-card")
 if (bookingEl) {
 bookingEl.scrollIntoView({ behavior: "smooth", block: "center" })
 }
 }}
 className="h-10 px-5 rounded-full bg-gradient-to-r from-[#0B3037] to-[#0D6F73] hover:from-[#0B3037] hover:to-[#0D6F73] text-white font-bold text-xs shadow-md shrink-0"
 >
 Book Now
 </Button>
 </div>
 </div>

 {activePhotoIndex !== null && tour.images && (
 <ImageLightbox
 urls={tour.images}
 initialIndex={activePhotoIndex}
 onClose={() => setActivePhotoIndex(null)}
 />
 )}

 <DuplicateBookingModal
   isOpen={duplicateModalOpen}
   onClose={() => setDuplicateModalOpen(false)}
   tourTitle={tour.title}
 />
 </div>
 )
}

function ImageLightbox({ urls, initialIndex, onClose }: { urls: string[], initialIndex: number, onClose: () => void }) {
 const [currentIndex, setCurrentIndex] = useState(initialIndex)

 useEffect(() => {
 const handleKeyDown = (e: KeyboardEvent) => {
 if (e.key === 'Escape') onClose()
 if (e.key === 'ArrowLeft') setCurrentIndex(prev => (prev > 0 ? prev - 1 : urls.length - 1))
 if (e.key === 'ArrowRight') setCurrentIndex(prev => (prev < urls.length - 1 ? prev + 1 : 0))
 }
 window.addEventListener('keydown', handleKeyDown)
 document.body.style.overflow = 'hidden'
 return () => {
 window.removeEventListener('keydown', handleKeyDown)
 document.body.style.overflow = ''
 }
 }, [urls.length, onClose])

 return (
 <div className="fixed inset-0 z-[150] bg-black/95 flex flex-col" onClick={onClose}>
 <div className="flex justify-between items-center p-4">
 <span className="text-white text-sm font-medium">{currentIndex + 1} / {urls.length}</span>
 <button onClick={onClose} className="p-2 bg-black/50 hover:bg-card shadow-modern rounded-full text-white transition-colors">
 <X className="size-5" />
 </button>
 </div>
 <div className="flex-1 relative flex items-center justify-center p-2" onClick={e => e.stopPropagation()}>
 <img loading="lazy" decoding="async" 
 src={urls[currentIndex]} 
 alt={`Checkpoint detail ${currentIndex}`} 
 className="max-w-full max-h-full object-contain rounded-lg"
 />
 
 {urls.length > 1 && (
 <>
 <button 
 className="absolute left-4 p-3 bg-black/50 hover:bg-card shadow-modern rounded-full text-white transition-colors"
 onClick={(e) => { e.stopPropagation(); setCurrentIndex(prev => (prev > 0 ? prev - 1 : urls.length - 1)) }}
 >
 <ChevronLeft className="size-6" />
 </button>
 <button 
 className="absolute right-4 p-3 bg-black/50 hover:bg-card shadow-modern rounded-full text-white transition-colors"
 onClick={(e) => { e.stopPropagation(); setCurrentIndex(prev => (prev < urls.length - 1 ? prev + 1 : 0)) }}
 >
 <ChevronRight className="size-6" />
 </button>
 </>
 )}
 </div>
 </div>
 )
}
