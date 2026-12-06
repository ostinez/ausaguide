import { useEffect, useState } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { MapPin, AlertCircle, ArrowLeft, BadgeCheck, Star, Bookmark, MessageSquare, Camera, GraduationCap } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SkeletonProfile } from "@/components/ui/Skeleton"
import ReviewList from "@/components/ui/ReviewList"
import { supabase } from "@/lib/supabase"
import { fetchHostSettings } from "@/lib/api/availability"
import type { Profile, Tour } from "@/lib/types"
import { HostCardCarousel } from "@/components/ui/HostCardCarousel"
import { TourCard } from "@/components/ui/TourCard"
import { fetchToursByHostId } from "@/lib/api/tours"
import { fetchWishlist, addToWishlist, removeFromWishlist } from "@/lib/api/wishlist"
import { toast } from "sonner"
import { formatSocialLink, cn } from "@/lib/utils"
import { trackView } from "@/lib/api/content"
import { FollowButton } from "@/components/common/FollowButton"
import { VerificationBadge } from "@/components/common/VerificationBadge"

const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
)

const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
)

export default function HostProfilePage() {
  const { id } = useParams()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [tours, setTours] = useState<Tour[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [travelBuddiesCount, setTravelBuddiesCount] = useState(0)
  
  // Host Settings
  const [isBusy, setIsBusy] = useState(false)
  const [busyReason, setBusyReason] = useState<string | null>(null)

  const userId = localStorage.getItem("user_id")
  const role = localStorage.getItem("user_role")
  const [wishlist, setWishlist] = useState<Set<string>>(new Set())
  const navigate = useNavigate()

  useEffect(() => {
    if (userId && role === "traveler") {
      fetchWishlist(userId)
        .then((items) => {
          setWishlist(new Set(items.map((item) => item.tour_id)))
        })
        .catch(console.error)
    }

    // Check if host is bookmarked locally
    if (id) {
      const saved = localStorage.getItem(`bookmark_host_${id}`)
      if (saved === "true") setIsBookmarked(true)
    }
  }, [userId, role, id])

  const handleToggleWishlist = async (tourId: string, isWishlisted: boolean) => {
    if (!userId) {
      toast.error("Please log in as a traveler to save tours to your wishlist.")
      return
    }
    if (role !== "traveler") {
      toast.error("Only travelers can wishlist tours.")
      return
    }

    try {
      if (isWishlisted) {
        await removeFromWishlist(userId, tourId)
        setWishlist((prev) => {
          const next = new Set(prev)
          next.delete(tourId)
          return next
        })
        toast.success("Removed from wishlist")
      } else {
        await addToWishlist(userId, tourId)
        setWishlist((prev) => {
          const next = new Set(prev)
          next.add(tourId)
          return next
        })
        toast.success("Added to wishlist")
      }
    } catch (err) {
      console.error(err)
      toast.error("Failed to update wishlist.")
    }
  }

  const handleBookmarkHost = () => {
    if (!profile) return
    const next = !isBookmarked
    setIsBookmarked(next)
    if (next) {
      localStorage.setItem(`bookmark_host_${profile.id}`, "true")
      toast.success(`Saved ${profile.full_name} to your bookmarks!`)
    } else {
      localStorage.removeItem(`bookmark_host_${profile.id}`)
      toast.success("Removed from bookmarks")
    }
  }

  useEffect(() => {
    async function loadHost() {
      if (!id) return
      setLoading(true)
      try {
        const { data: profileData, error: profileErr } = await supabase
          .from("profiles")
          .select("id, role, full_name, avatar_url, bio, location, languages, host_type, is_verified, host_tier, verified_guide, rejected_as_guide, tiktok, instagram, facebook, reddit, rating, tours_completed, hourly_rate, verification_status, qualifications_experience, qualifications_highlights, qualifications_education")
          .eq("id", id)
          .maybeSingle()

        if (profileErr) throw profileErr
        if (!profileData || profileData.role !== "host") {
          throw new Error("Host not found")
        }

        const toursData = await fetchToursByHostId(id)
        const publishedTours = toursData.filter((t) => t.is_published || t.status === "published")

        setProfile(profileData as unknown as Profile)
        setTours(publishedTours)
        
        const settings = await fetchHostSettings(id)
        if (settings) {
          setIsBusy(settings.is_busy)
          setBusyReason(settings.busy_reason || "Currently busy")
        } else {
          setIsBusy(false)
        }

        // Track host view
        trackView("host", id, userId)

        // Fetch Travel Buddies count from follows table
        const { count: buddiesCount } = await supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("following_id", id)
          .eq("status", "accepted")
        setTravelBuddiesCount(buddiesCount ?? 0)

      } catch (err: any) {
        setError(err.message || "Failed to load host profile")
      } finally {
        setLoading(false)
      }
    }
    loadHost()
  }, [id, userId])

  if (loading) {
    return <SkeletonProfile />
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 text-center">
        <div className="max-w-md space-y-4">
          <AlertCircle className="mx-auto size-12 text-muted-foreground" />
          <h2 className="text-xl font-bold">Host Not Found</h2>
          <p className="text-muted-foreground">{error}</p>
          <Link to="/tours">
            <Button className="mt-4 rounded-full">Browse all tours</Button>
          </Link>
        </div>
      </div>
    )
  }

  const isVerified = Boolean(
    profile.is_verified ||
    (profile as any).verified_guide ||
    (profile as any).verification_status === "verified" ||
    (profile as any).verification_status === "approved"
  )

  const ratingValue = (profile as any).rating ? Number((profile as any).rating).toFixed(1) : "4.8"
  const toursCompleted = (profile as any).tours_completed ?? (tours.length > 0 ? `${tours.length * 8}+` : "45+")
  const hourlyRate = (profile as any).hourly_rate ? `$${(profile as any).hourly_rate}/hr` : "$50/hr"

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white pb-20 pt-20 sm:pt-24 animate-in fade-in duration-300">
      <div className="relative z-10 mx-auto max-w-4xl px-4 space-y-8">
        {/* Top Navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => window.history.length > 1 ? navigate(-1) : navigate("/tours")}
            aria-label="Go back"
            className="inline-flex items-center gap-2 min-h-[48px] rounded-full px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-200 active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            <span>Back</span>
          </button>
        </div>

        {/* ── Large Top-Aligned Header Image with Floating Text & Actions ── */}
        <div className="mx-auto max-w-xl w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-[0_12px_36px_rgb(0,0,0,0.08)] overflow-hidden">
          <div className="relative h-[400px] sm:h-[430px] w-full overflow-hidden bg-gradient-to-br from-[#0D6F73] to-slate-900">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-6xl font-black text-white/30 select-none">
                {profile.full_name.split(" ").map((n) => n[0]).join("")}
              </div>
            )}

            {/* Gradient Fade into Card Surface */}
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent dark:from-slate-900 dark:via-slate-900/85 dark:to-transparent" />

            {/* Top Badges */}
            <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-[#0D6F73] text-white text-xs font-bold shadow-sm capitalize">
                {profile.host_type?.replace("_", " ") || "Certified Local Host"}
              </span>
              <span
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md text-white",
                  isBusy ? "bg-amber-600/85" : "bg-emerald-600/85"
                )}
                title={isBusy ? (busyReason || "Currently busy") : "Available to guide"}
              >
                {isBusy ? "Busy" : "Available"}
              </span>
            </div>

            {/* Floating Name, Badge, Stats & Actions */}
            <div className="absolute inset-x-0 bottom-0 p-6 space-y-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    {profile.full_name}
                  </h1>
                  <VerificationBadge
                    status={
                      profile.host_status ??
                      (profile.verified_guide ? "certified_guide" : isVerified ? "local_host" : "none")
                    }
                    size="lg"
                  />
                </div>

                {profile.location && (
                  <p className="flex items-center text-xs font-semibold text-slate-600 dark:text-slate-300 gap-1 mt-1">
                    <MapPin className="size-3.5 text-[#0D6F73] dark:text-teal-400" />
                    <span>{profile.location}</span>
                  </p>
                )}

                {profile.bio && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2 line-clamp-2">
                    {profile.bio}
                  </p>
                )}
              </div>

              {/* Stats Row: Travel Buddies, Rating, Tours */}
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white/90 dark:bg-slate-800/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700 p-3 text-center">
                <div>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white">
                    {travelBuddiesCount}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Travel Buddies
                  </p>
                </div>
                <div className="border-x border-slate-200 dark:border-slate-700">
                  <p className="text-base font-extrabold text-slate-900 dark:text-white flex items-center justify-center gap-1">
                    <Star className="size-3.5 text-amber-500 fill-amber-500" />
                    {ratingValue}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Rating
                  </p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white">
                    {toursCompleted}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Tours · {hourlyRate}
                  </p>
                </div>
              </div>

              {/* Floating Action Buttons */}
              <div className="flex items-center gap-2.5">
                {id && (
                  <div className="flex-1 [&>button]:w-full [&>button]:min-h-[48px] [&>button]:rounded-full">
                    <FollowButton
                      targetUserId={id}
                      targetUserName={profile.full_name}
                      targetIsPrivate={(profile as any).is_private}
                      size="default"
                    />
                  </div>
                )}

                <Button
                  onClick={() => navigate(`/messages?userId=${profile.id}`)}
                  className="flex-1 min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageSquare className="size-4" />
                  <span>Message</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleBookmarkHost}
                  className={cn(
                    "size-12 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0 transition-all cursor-pointer",
                    isBookmarked && "border-amber-500/50 bg-amber-500/10 text-amber-500"
                  )}
                  title={isBookmarked ? "Saved to bookmarks" : "Save / Bookmark Host"}
                >
                  <Bookmark className={cn("size-5", isBookmarked && "fill-amber-500 text-amber-500")} />
                </Button>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center leading-relaxed px-6 py-3 border-t border-slate-100 dark:border-slate-800">
            🛡️ To help protect your payment, always use Ausaguide to send money and communicate with hosts.
          </p>
        </div>

        {/* ── Host Details & Experiences ── */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 pt-4">
          {/* Left Column: Media Gallery, Languages, Bio */}
          <div className="space-y-6 md:col-span-1">
            <HostCardCarousel 
              hostId={profile.id} 
              aspectRatio="video"
              className="border border-border/60 rounded-3xl shadow-md overflow-hidden"
            />

            <Card className="border-border/60 bg-card shadow-modern rounded-3xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold">About {profile.full_name.split(" ")[0]}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {profile.bio || "Local host registered on Ausaguide."}
                </p>

                {profile.languages && profile.languages.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Languages</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.languages.map(lang => (
                        <Badge key={lang} variant="outline" className="text-xs rounded-full px-2.5 py-0.5">
                          {lang}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Social Channels */}
                {(profile.instagram || profile.facebook || profile.tiktok || profile.reddit) && (
                  <div className="pt-2 border-t border-border/40">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Social Channels</h4>
                    <div className="flex flex-wrap items-center gap-2">
                      {profile.instagram && (
                        <a
                          href={formatSocialLink("instagram", profile.instagram)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          title="Instagram"
                        >
                          <InstagramIcon className="size-4" />
                        </a>
                      )}
                      {profile.facebook && (
                        <a
                          href={formatSocialLink("facebook", profile.facebook)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                          title="Facebook"
                        >
                          <FacebookIcon className="size-4" />
                        </a>
                      )}
                      {profile.tiktok && (
                        <a
                          href={formatSocialLink("tiktok", profile.tiktok)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-muted/40 hover:bg-muted text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
                          title="TikTok"
                        >
                          TikTok
                        </a>
                      )}
                      {profile.reddit && (
                        <a
                          href={formatSocialLink("reddit", profile.reddit)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-muted/40 hover:bg-muted text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
                          title="Reddit"
                        >
                          Reddit
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Tours */}
          <div className="space-y-6 md:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Experiences by {profile.full_name.split(" ")[0]}
              </h2>
              <Badge variant="outline" className="rounded-full text-xs font-medium">
                {tours.length} {tours.length === 1 ? "tour" : "tours"}
              </Badge>
            </div>

            {tours.length === 0 ? (
              <Card className="border-border/60 bg-card shadow-modern rounded-3xl">
                <CardContent className="py-12 text-center text-muted-foreground">
                  This host doesn't have any published tours yet.
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {tours.map(tour => (
                  <TourCard
                    key={tour.id}
                    tour={tour}
                    isWishlisted={wishlist.has(tour.id)}
                    onToggleWishlist={handleToggleWishlist}
                  />
                ))}
              </div>
            )}

            {/* My Qualifications Section (Airbnb-style) */}
            {(profile.qualifications_experience || profile.qualifications_highlights || profile.qualifications_education) && (
              <Card className="border-border/60 bg-card shadow-modern rounded-3xl overflow-hidden mt-8">
                <CardHeader className="pb-3 border-b border-border/30">
                  <CardTitle className="text-base font-bold">My Qualifications</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {profile.qualifications_experience && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0 mt-0.5">
                        <Camera className="size-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-foreground">Experience</h4>
                        <p className="text-sm text-muted-foreground leading-relaxed mt-0.5">
                          {profile.qualifications_experience}
                        </p>
                      </div>
                    </div>
                  )}

                  {profile.qualifications_highlights && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 shrink-0 mt-0.5">
                        <Star className="size-4 fill-amber-500/20" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-foreground">Career Highlights</h4>
                        <p className="text-sm text-muted-foreground leading-relaxed mt-0.5">
                          {profile.qualifications_highlights}
                        </p>
                      </div>
                    </div>
                  )}

                  {profile.qualifications_education && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 shrink-0 mt-0.5">
                        <GraduationCap className="size-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-foreground">Education & Training</h4>
                        <p className="text-sm text-muted-foreground leading-relaxed mt-0.5">
                          {profile.qualifications_education}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Host Reviews */}
            <div className="space-y-4 pt-6">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Guest Reviews
              </h2>
              <ReviewList hostId={profile.id} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
