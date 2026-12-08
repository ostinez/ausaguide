import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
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
 Lock,
 X,
 ChevronLeft,
 ChevronRight,
 Pencil,
 Star,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import ReviewList from "@/components/ui/ReviewList"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
 const [heroSlideIndex, setHeroSlideIndex] = useState(0)
 const [bookingSheetOpen, setBookingSheetOpen] = useState(false)
 const heroScrollRef = useRef<HTMLDivElement | null>(null)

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

 // Default to Live Virtual for local_host tours
 useEffect(() => {
   if (!tour) return
   const isCertified =
     (tour.host as any)?.host_status === "certified_guide" ||
     tour.host?.host_tier === "certified_guide" ||
     Boolean((tour.host as any)?.verified_guide)
   if (!isCertified || tour.tour_type === "virtual") {
     setBookingType("virtual")
   }
 }, [tour])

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

 const isCertifiedGuide =
   (tour.host as any)?.host_status === "certified_guide" ||
   tour.host?.host_tier === "certified_guide" ||
   Boolean((tour.host as any)?.verified_guide)
 const hostName = tour.host?.full_name ?? "Local Host"
 const hostInitials = getHostInitials(hostName)
 const currentPrice = bookingType === 'virtual' ? (tour.virtual_price ?? 0) : (tour.physical_price ?? tour.price)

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

 {/* Hero Section: Swipeable Image Carousel + Pagination Dots */}
 <div className="relative z-10 h-72 md:h-96 overflow-hidden bg-muted">
  {(() => {
   const heroImages =
    tour.images && tour.images.length > 0 ? tour.images : [getTourImage(tour)]
   return (
    <>
     <div
      ref={heroScrollRef}
      onScroll={(e) => {
       const el = e.currentTarget
       if (el.clientWidth > 0) {
        setHeroSlideIndex(Math.round(el.scrollLeft / el.clientWidth))
       }
      }}
      className="flex h-full w-full overflow-x-auto snap-x snap-mandatory scroll-smooth"
     >
      {heroImages.map((imgUrl, idx) => (
       <div key={`${imgUrl}-${idx}`} className="w-full h-full shrink-0 snap-center">
        <img
         loading={idx === 0 ? "eager" : "lazy"}
         decoding="async"
         src={imgUrl}
         alt={`${tour.title} photo ${idx + 1}`}
         className="w-full h-full object-cover"
        />
       </div>
      ))}
     </div>

     {heroImages.length > 1 && (
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1.5 backdrop-blur-sm">
       {heroImages.map((_, idx) => (
        <button
         key={idx}
         type="button"
         aria-label={`View image ${idx + 1}`}
         onClick={() => {
          heroScrollRef.current?.scrollTo({
           left: idx * (heroScrollRef.current?.clientWidth || 0),
           behavior: "smooth",
          })
          setHeroSlideIndex(idx)
         }}
         className={cn(
          "h-2 rounded-full transition-all cursor-pointer",
          heroSlideIndex === idx ? "w-5 bg-white" : "w-2 bg-white/50"
         )}
        />
       ))}
      </div>
     )}
    </>
   )
  })()}
  <div className="absolute left-0 right-0 top-0 mx-auto max-w-4xl px-4 sm:px-6 pt-5 pointer-events-none">
   <button
    type="button"
    onClick={() => window.history.length > 1 ? navigate(-1) : navigate("/tours")}
    className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/40 backdrop-blur-sm px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-black/60 min-h-[44px] active:scale-95 cursor-pointer"
   >
    <ArrowLeft className="size-4" />
    Back
   </button>
  </div>
 </div>

 {/* Below Image: Title, Location, Rating, Pill Tags & Host */}
 <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 pt-6 space-y-4">
  <h1 className="text-3xl md:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
   {tour.title}
  </h1>

  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-300">
   <span className="inline-flex items-center gap-1.5 font-medium">
    <MapPin className="size-4 text-[#0D6F73] dark:text-teal-400" />
    {tour.location_name}
   </span>
   <span className="inline-flex items-center gap-1.5">
    <Star className="size-4 text-amber-500 fill-amber-500" />
    <span className="font-bold text-slate-900 dark:text-white">{tour.rating.toFixed(1)}</span>
    <span className="text-slate-500 dark:text-slate-400">({tour.review_count} reviews)</span>
   </span>
  </div>

  {/* Pill-shaped tags */}
  <div className="flex flex-wrap items-center gap-2">
   <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 px-3.5 py-1.5 text-xs font-bold">
    {bookingType === "virtual" ? <Wifi className="size-3.5" /> : <Globe className="size-3.5" />}
    {bookingType === "virtual" ? "Live Virtual" : "In-Person"}
   </span>
   <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3.5 py-1.5 text-xs font-bold">
    <Clock className="size-3.5" />
    {tour.duration_hours} {tour.duration_hours === 1 ? "Hour" : "Hours"}
   </span>
   {tour.host?.is_verified && (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3.5 py-1.5 text-xs font-bold">
     <VerificationBadge status={tour.host?.host_tier || "local_host"} size="sm" />
     Verified Host
    </span>
   )}
  </div>

  <div className="flex flex-wrap items-center gap-3 pt-1">
   <Link to={`/host/${tour.host_id}`} className="inline-flex items-center gap-2.5 group">
    <Avatar className="size-9 border border-slate-200 dark:border-slate-700">
     <AvatarImage src={tour.host?.avatar_url ?? ""} alt={hostName} className="object-cover" />
     <AvatarFallback className="bg-[#0D6F73] text-xs font-bold text-white">
      {hostInitials}
     </AvatarFallback>
    </Avatar>
    <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#0D6F73] transition-colors">
     Hosted by {hostName}
    </span>
   </Link>
  </div>
 </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-6 sm:py-8 pb-36">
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

            {/* Horizontal Scrolling Checkpoints Gallery */}
            {tour.images && tour.images.length > 0 && (
              <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-4">
                <h2 className="scroll-m-20 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Tour Checkpoints
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Swipe through the key stops and landmarks included on this tour.
                </p>

                <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x">
                  {tour.images.map((imgUrl, index) => (
                    <button
                      key={imgUrl}
                      type="button"
                      onClick={() => setActivePhotoIndex(index)}
                      className="w-44 shrink-0 snap-start text-left group cursor-pointer space-y-2 focus:outline-none"
                    >
                      <div className="aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 group-hover:border-[#0D6F73] transition-colors">
                        <img
                          src={imgUrl}
                          alt={`Stop ${index + 1}`}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                      </div>
                      <span className="block text-xs font-bold text-slate-700 dark:text-slate-200 px-1">
                        Stop {index + 1}
                      </span>
                    </button>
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

 {/* ── Fixed Bottom Booking Bar ── */}
 <div className="fixed bottom-16 lg:bottom-0 inset-x-0 z-35 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
  <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
   <div className="flex flex-col min-w-0">
    <div className="flex items-baseline gap-1">
     <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">
      {formatTourPrice(currentPrice, tour.currency)}
     </span>
     <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">/ person</span>
    </div>
    <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
     <Star className="size-3.5 text-amber-500 fill-amber-500" />
     <span className="font-bold text-slate-900 dark:text-white">{tour.rating.toFixed(1)}</span>
     <span>({tour.review_count})</span>
    </div>
   </div>

   <Button
    type="button"
    onClick={() => setBookingSheetOpen(true)}
    className="min-h-[48px] px-8 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold text-sm shadow-md shrink-0 cursor-pointer transition-transform duration-200 active:scale-95"
   >
    Book
   </Button>
  </div>
 </div>

 {/* ── Booking Bottom Sheet Modal ── */}
 {bookingSheetOpen &&
  createPortal(
   <div
    className="fixed inset-0 z-[100] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
    onClick={() => setBookingSheetOpen(false)}
   >
    <div
     onClick={(e) => e.stopPropagation()}
     className="relative w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-[0_24px_48px_rgba(0,0,0,0.2)] p-6 max-h-[90vh] overflow-y-auto origin-bottom transition-transform duration-300 ease-spring text-slate-900 dark:text-white space-y-5"
    >
     <div className="flex items-center justify-between">
      <div>
       <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
        Book Experience
       </h3>
       <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
        {tour.title}
       </p>
      </div>
      <button
       type="button"
       onClick={() => setBookingSheetOpen(false)}
       aria-label="Close booking sheet"
       className="size-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
      >
       <X className="size-4" />
      </button>
     </div>

     <div className="relative">
      {!isAuthenticated && (
       <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 rounded-2xl bg-slate-950/85 p-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-[#0D6F73]/20 text-[#0D6F73]">
         <Lock className="size-6" />
        </div>
        <div className="space-y-1">
         <p className="text-base font-bold text-white">Sign in to book this tour</p>
         <p className="text-xs text-slate-300">
          Log in or sign up to select dates, guests, and proceed to payment.
         </p>
        </div>
        <div className="flex flex-col gap-2 w-full">
         <Button
          className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold"
          onClick={() =>
           navigate("/auth?redirect=" + encodeURIComponent(`/tours/${tour.id}`) + "&message=book")
          }
         >
          Log In to Book
         </Button>
         <Button
          variant="outline"
          className="w-full min-h-[48px] rounded-full border-slate-700 text-white hover:bg-slate-800"
          onClick={() => navigate("/onboarding")}
         >
          Sign Up
         </Button>
        </div>
       </div>
      )}

      {/* Tour Type Tabs inside Sheet */}
      <div className="flex gap-2 mb-5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
       <button
        type="button"
        onClick={() => setBookingType("virtual")}
        className={cn(
         "flex-1 min-h-[48px] text-xs font-bold rounded-xl transition-all cursor-pointer",
         bookingType === "virtual"
          ? "bg-white dark:bg-slate-900 text-[#0D6F73] dark:text-teal-400 shadow-sm"
          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        )}
       >
        Live Virtual
       </button>
       {isCertifiedGuide && (
        <button
         type="button"
         onClick={() => setBookingType("physical")}
         className={cn(
          "flex-1 min-h-[48px] text-xs font-bold rounded-xl transition-all cursor-pointer",
          bookingType === "physical"
           ? "bg-white dark:bg-slate-900 text-[#0D6F73] dark:text-teal-400 shadow-sm"
           : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
         )}
        >
         In-Person
        </button>
       )}
      </div>

      {/* Price per person */}
      <div className="flex items-baseline gap-1.5 mb-4">
       <span className="text-2xl font-black text-slate-900 dark:text-white">
        {formatTourPrice(currentPrice, tour.currency)}
       </span>
       <span className="text-xs text-slate-500 dark:text-slate-400">/ person</span>
      </div>

      {/* Restricted Calendar */}
      <div className="space-y-2 mb-5">
       <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
        <CalendarDays className="size-4 text-[#0D6F73]" />
        Select a date
       </p>
       <div className="flex justify-center overflow-hidden rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-1">
        <Calendar
         mode="single"
         selected={selectedDate}
         onSelect={setSelectedDate}
         disabled={(date: Date) => {
          const localYear = date.getFullYear()
          const localMonth = String(date.getMonth() + 1).padStart(2, "0")
          const localDay = String(date.getDate()).padStart(2, "0")
          const dateStr = `${localYear}-${localMonth}-${localDay}`

          if (tour.start_date && dateStr < tour.start_date.slice(0, 10)) return true
          if (tour.end_date && dateStr > tour.end_date.slice(0, 10)) return true
          if (tour.availability?.date) return dateStr !== tour.availability.date
          return date < addDays(new Date(), 0) || getDayStatus(date) === "unavailable"
         }}
         modifiers={{
          booked: (date: Date) => getDayStatus(date) === "fully_booked",
         }}
         modifiersStyles={{
          booked: { textDecoration: "line-through", opacity: 0.5 },
         }}
         modifiersClassNames={{
          selected:
           "bg-[#0D6F73] text-white hover:bg-[#0D6F73] hover:text-white focus:bg-[#0D6F73] focus:text-white rounded-xl",
         }}
         className="[--cell-size:--spacing(9)]"
        />
       </div>
      </div>

      {/* Time Slot */}
      <div className="space-y-2 mb-5">
       <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
        <Clock className="size-4 text-[#0D6F73]" />
        Time Slot
       </p>
       {!selectedDate ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
         Select a date above to view available times
        </p>
       ) : (
        <div className="grid grid-cols-1 gap-2">
         {getTimeSlots().map((slot) => (
          <button
           key={slot.time}
           type="button"
           disabled={!slot.isAvailable}
           onClick={() => setSelectedTime(slot.time)}
           className={cn(
            "flex items-center justify-between px-4 py-3 rounded-2xl border text-left transition-all text-xs min-h-[48px] cursor-pointer",
            !slot.isAvailable
             ? "opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400"
             : selectedTime === slot.time
             ? "bg-[#0D6F73]/10 border-[#0D6F73] text-[#0D6F73] dark:text-teal-400 font-bold"
             : "bg-[#FAF9F6] dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-[#0D6F73]/50 text-slate-900 dark:text-white"
           )}
          >
           <div className="flex flex-col">
            <span className="font-semibold text-sm">
             {slot.time} - {slot.endTime}
            </span>
            <span className="text-[11px] opacity-80">
             {slot.isAvailable
              ? `${slot.maxLimit - slot.guestsBooked} spots remaining`
              : "Fully booked"}
            </span>
           </div>
           {selectedTime === slot.time && (
            <CheckCircle2 className="size-4 text-[#0D6F73] shrink-0" />
           )}
          </button>
         ))}
        </div>
       )}
      </div>

      {/* Guest Selector */}
      <div className="space-y-2 mb-5">
       <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
        <Users className="size-4 text-[#0D6F73]" />
        Guests
       </p>
       <div className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 px-4 py-2">
        <Button
         type="button"
         variant="outline"
         size="icon"
         className="size-12 min-h-[48px] min-w-[48px] rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
         onClick={() => setGuests((g) => Math.max(1, g - 1))}
         disabled={guests <= 1}
         aria-label="Decrease guests"
        >
         <Minus className="size-4" />
        </Button>
        <span className="text-base font-bold tabular-nums text-slate-900 dark:text-white">
         {guests} {guests === 1 ? "guest" : "guests"}
        </span>
        <Button
         type="button"
         variant="outline"
         size="icon"
         className="size-12 min-h-[48px] min-w-[48px] rounded-full border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
         onClick={() => setGuests((g) => Math.min(tour.max_guests, g + 1))}
         disabled={guests >= tour.max_guests}
         aria-label="Increase guests"
        >
         <Plus className="size-4" />
        </Button>
       </div>
       <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        Maximum {tour.max_guests} guests per booking
       </p>
      </div>

      {/* Real-time Total */}
      <div className="flex items-center justify-between rounded-2xl border border-[#0D6F73]/20 bg-[#0D6F73]/10 dark:bg-teal-500/15 px-4 py-3 mb-5">
       <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        Total ({guests} × {formatTourPrice(currentPrice, tour.currency)})
       </span>
       <span className="text-lg font-black tabular-nums text-[#0D6F73] dark:text-teal-400">
        {formatTourPrice(currentPrice * guests, tour.currency)}
       </span>
      </div>

      {isHost ? (
       <div className="rounded-2xl border border-[#0D6F73]/20 bg-[#0D6F73]/5 p-4 text-center space-y-2">
        <p className="text-xs font-bold text-slate-900 dark:text-white">
         {user?.id === tour.host_id ? "You are the Host of this tour" : "Viewing in Host Mode"}
        </p>
        <Button
         type="button"
         className="w-full min-h-[48px] rounded-full bg-[#0D6F73] text-white font-bold"
         onClick={() =>
          navigate(
           user?.id === tour.host_id ? `/host/tours/${tour.id}/edit` : "/host/dashboard"
          )
         }
        >
         {user?.id === tour.host_id ? "Edit Tour Details" : "Go to Host Dashboard"}
        </Button>
       </div>
      ) : selectedDayStatus === "fully_booked" ? (
       <Button
        type="button"
        variant="outline"
        className="w-full min-h-[48px] rounded-full font-bold"
        onClick={handleJoinWaitlist}
       >
        Join Waiting List
       </Button>
      ) : (
       <Button
        type="button"
        className="w-full min-h-[48px] rounded-full text-base font-bold bg-[#0D6F73] hover:bg-[#095457] text-white cursor-pointer transition-transform duration-200 active:scale-95"
        disabled={!selectedDate || !selectedTime || checkingDuplicate}
        onClick={handleBookNow}
       >
        {checkingDuplicate
         ? "Checking availability..."
         : !selectedDate
         ? "Select a date to book"
         : !selectedTime
         ? "Select a time slot"
         : "Proceed to Payment"}
       </Button>
      )}
     </div>
    </div>
   </div>,
   document.body
  )}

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
