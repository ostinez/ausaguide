import { useEffect, useState, useMemo, useCallback } from "react"
import { useNavigate, useSearchParams, Link } from "react-router-dom"
import {
  Search,
  Compass,
  Users,
  MapPin,
  X,
  Award,
  ShieldCheck,
  MessageSquare,
  ArrowRight,
  Heart,
  Star,
  Video,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { SkeletonTourGrid } from "@/components/ui/Skeleton"
import { supabase } from "@/lib/supabase"
import type { Tour } from "@/lib/types"
import { fetchWishlist, addToWishlist, removeFromWishlist } from "@/lib/api/wishlist"
import { useSEO } from "@/hooks/useSEO"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { ErrorState } from "@/components/ui/ErrorState"
import { logErrorToDatabase } from "@/lib/errorLogger"

interface HostProfile {
  id: string
  full_name: string | null
  avatar_url: string | null
  bio: string | null
  location: string | null
  role: string | null
  host_tier: string | null
  verified_guide: boolean | null
  is_verified: boolean | null
  languages?: string[] | null
  rating?: number | null
  is_private?: boolean | null
}

interface PlaceItem {
  name: string
  count: number
  imageUrl?: string
}

const HERO_SLIDES = [
  {
    url: "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=1920&q=80",
    alt: "Maasai Mara savannah at golden hour in Kenya",
  },
  {
    url: "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1920&q=80",
    alt: "Kenyan wildlife and acacia horizon",
  },
  {
    url: "https://images.unsplash.com/photo-1589820296156-2454bb8a6ad1?auto=format&fit=crop&w=1920&q=80",
    alt: "Kenyan coastline and turquoise ocean waters",
  },
] as const

const CATEGORY_PILLS = [
  { id: "all", label: "All Tours" },
  { id: "live", label: "Live Video" },
  { id: "safari", label: "Safari & Nature" },
  { id: "food", label: "Food & Markets" },
  { id: "coastal", label: "Coastal" },
  { id: "city", label: "City Walks" },
] as const

type CategoryId = (typeof CATEGORY_PILLS)[number]["id"]

const FALLBACK_TOUR_IMAGE =
  "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80"

export default function ExplorePage() {
  useSEO({
    title: "Explore Kenya Tours, Live Experiences & Local Hosts | Ausaguide",
    description:
      "See Kenya live before you go. Explore verified local hosts, live virtual previews, safaris, coastal escapes, and authentic city walks across Kenya.",
    url: "https://ausaguide.com/explore",
  })

  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const currentTab = (searchParams.get("tab") as "tours" | "hosts" | "places") || "tours"
  const currentQuery = searchParams.get("q") || ""
  const selectedPlace = searchParams.get("place") || ""
  const currentCategory = (searchParams.get("category") as CategoryId) || "all"

  const [searchQuery, setSearchQuery] = useState(currentQuery)
  const [activeTab, setActiveTab] = useState<"tours" | "hosts" | "places">(currentTab)
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>(
    CATEGORY_PILLS.some((p) => p.id === currentCategory) ? currentCategory : "all"
  )
  const [activeSlide, setActiveSlide] = useState(0)

  // Data states
  const [tours, setTours] = useState<Tour[]>([])
  const [hosts, setHosts] = useState<HostProfile[]>([])
  const [places, setPlaces] = useState<PlaceItem[]>([])
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const currentUserId = typeof window !== "undefined" ? localStorage.getItem("user_id") : null

  // Crossfade hero carousel every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [])

  // Sync state with URL params
  useEffect(() => {
    const tab = searchParams.get("tab") as "tours" | "hosts" | "places"
    if (tab && ["tours", "hosts", "places"].includes(tab)) {
      setActiveTab(tab)
    }
    const q = searchParams.get("q")
    if (q !== null && q !== searchQuery) {
      setSearchQuery(q)
    }
    const cat = searchParams.get("category") as CategoryId | null
    if (cat && CATEGORY_PILLS.some((p) => p.id === cat)) {
      setSelectedCategory(cat)
    }
  }, [searchParams])

  const updateParam = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams)
    if (value) {
      newParams.set(key, value)
    } else {
      newParams.delete(key)
    }
    setSearchParams(newParams, { replace: true })
  }

  // Load initial dataset: Tours, Hosts, Places, Following
  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      let localFollowing = new Set<string>()

      if (currentUserId) {
        const { data: followsData } = await supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", currentUserId)
          .eq("status", "accepted")

        if (followsData) {
          localFollowing = new Set(followsData.map((f) => f.following_id))
        }

        try {
          const wList = await fetchWishlist(currentUserId)
          setWishlistIds(new Set(wList.map((item) => item.tour_id)))
        } catch (e) {
          console.warn("Wishlist fetch error:", e)
        }
      }

      const { data: toursData, error: toursErr } = await supabase
        .from("tours")
        .select(
          "*, host:profiles!tours_host_id_fkey(id, full_name, avatar_url, host_tier, role, is_private, is_verified)"
        )
        .eq("is_published", true)
        .order("created_at", { ascending: false })

      if (toursErr) throw toursErr

      const publicTours = (toursData || []).filter((t: any) => {
        const host = t.host
        if (!host) return true
        if (host.is_private) {
          return currentUserId === host.id || localFollowing.has(host.id)
        }
        return true
      }) as Tour[]

      setTours(publicTours)

      // Extract unique places from tours
      const placeCountMap: Record<string, number> = {}
      const placeImageMap: Record<string, string> = {}

      for (const tour of publicTours) {
        const loc = tour.location_name || (tour as any).location
        if (loc && typeof loc === "string") {
          const cleanLoc = loc.trim()
          placeCountMap[cleanLoc] = (placeCountMap[cleanLoc] || 0) + 1
          if (!placeImageMap[cleanLoc] && tour.images && tour.images.length > 0) {
            placeImageMap[cleanLoc] = tour.images[0]
          }
        }
      }

      const extractedPlaces: PlaceItem[] = Object.entries(placeCountMap)
        .map(([name, count]) => ({
          name,
          count,
          imageUrl: placeImageMap[name],
        }))
        .sort((a, b) => b.count - a.count)

      setPlaces(extractedPlaces)

      const { data: hostsData, error: hostsErr } = await supabase
        .from("profiles")
        .select(
          "id, full_name, avatar_url, bio, location, role, host_tier, verified_guide, is_verified, languages, rating, is_private"
        )
        .in("role", ["host", "guide"])
        .limit(100)

      if (hostsErr) throw hostsErr

      const filteredHosts = (hostsData || []).filter((h) => {
        if (h.is_private) {
          return currentUserId === h.id || localFollowing.has(h.id)
        }
        return true
      })

      setHosts(filteredHosts)
    } catch (err: any) {
      logErrorToDatabase("explore_page_fetch", err, {
        currentUserId,
        activeTab,
        searchQuery,
      })
      setError("We couldn't load the tours right now. Please check your connection or try again later.")
    } finally {
      setLoading(false)
    }
  }, [currentUserId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleToggleWishlist = async (tourId: string, currentStatus: boolean) => {
    if (!currentUserId) {
      toast.error("Please log in to save tours to your wishlist")
      navigate("/auth?tab=signin")
      return
    }

    try {
      if (currentStatus) {
        await removeFromWishlist(currentUserId, tourId)
        setWishlistIds((prev) => {
          const next = new Set(prev)
          next.delete(tourId)
          return next
        })
        toast.success("Removed from wishlist")
      } else {
        await addToWishlist(currentUserId, tourId)
        setWishlistIds((prev) => new Set([...prev, tourId]))
        toast.success("Added to wishlist")
      }
    } catch {
      toast.error("Could not update wishlist")
    }
  }

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setActiveTab("tours")
    updateParam("tab", "tours")
    updateParam("q", searchQuery)
    const section = document.getElementById("explore-results")
    section?.scrollIntoView({ behavior: "smooth" })
  }

  const filteredTours = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    const place = selectedPlace.toLowerCase().trim()

    return tours.filter((t) => {
      if (place) {
        const tourLoc = (t.location_name || (t as any).location || "").toLowerCase()
        if (!tourLoc.includes(place)) return false
      }

      if (selectedCategory !== "all") {
        const cat = (t.category || "").toLowerCase()
        const loc = (t.location_name || (t as any).location || "").toLowerCase()
        const title = (t.title || "").toLowerCase()
        const desc = (t.description || "").toLowerCase()

        if (selectedCategory === "live" && t.tour_type !== "virtual") return false
        if (selectedCategory === "safari" && cat !== "nature" && cat !== "adventure") return false
        if (selectedCategory === "food" && cat !== "food") return false
        if (
          selectedCategory === "coastal" &&
          !`${loc} ${title} ${desc}`.match(/coast|diani|mombasa|lamu|watamu|malindi|kilifi|beach/)
        ) {
          return false
        }
        if (selectedCategory === "city" && cat !== "city" && cat !== "culture") return false
      }

      if (q) {
        const title = (t.title || "").toLowerCase()
        const desc = (t.description || "").toLowerCase()
        const cat = (t.category || "").toLowerCase()
        const loc = (t.location_name || (t as any).location || "").toLowerCase()
        const hostName = (t.host?.full_name || "").toLowerCase()
        return (
          title.includes(q) ||
          desc.includes(q) ||
          cat.includes(q) ||
          loc.includes(q) ||
          hostName.includes(q)
        )
      }

      return true
    })
  }, [tours, searchQuery, selectedPlace, selectedCategory])

  const filteredHosts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return hosts

    return hosts.filter((h) => {
      const name = (h.full_name || "").toLowerCase()
      const bio = (h.bio || "").toLowerCase()
      const loc = (h.location || "").toLowerCase()
      const tier = (h.host_tier || "").toLowerCase()
      return name.includes(q) || bio.includes(q) || loc.includes(q) || tier.includes(q)
    })
  }, [hosts, searchQuery])

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return places
    return places.filter((p) => p.name.toLowerCase().includes(q))
  }, [places, searchQuery])

  const clearAllFilters = () => {
    setSearchQuery("")
    setSelectedCategory("all")
    updateParam("q", "")
    updateParam("place", "")
    updateParam("category", "")
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 pb-24">
      {/* ── Dynamic Crossfade Hero Section ─────────────────────────────── */}
      <section className="relative overflow-hidden pt-24 pb-16 sm:pt-32 sm:pb-24">
        {/* Carousel Background */}
        <div className="absolute inset-0 z-0">
          {HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.url}
              src={slide.url}
              alt={slide.alt}
              className={cn(
                "absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out",
                idx === activeSlide ? "opacity-100" : "opacity-0"
              )}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/55 to-[#FAF9F6]" />
        </div>

        {/* Hero Foreground */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-semibold mb-5">
            <Sparkles className="size-3.5 text-[#F4A261]" />
            <span>Verified Kenyan Hosts & Live Video Previews</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white drop-shadow-sm">
            See Kenya. Live. Before You Go.
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-sm sm:text-lg text-white/90 font-medium">
            Discover authentic safaris, coastal getaways, street food walks, and live virtual previews led by trusted local hosts.
          </p>

          {/* Rounded Search Bar */}
          <form
            onSubmit={handleHeroSearchSubmit}
            className="mt-8 max-w-3xl mx-auto bg-white rounded-full p-2 shadow-[0_20px_50px_-15px_rgba(13,111,115,0.35)] border border-slate-200/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="relative flex-1 flex items-center pl-4 pr-2">
              <Search className="size-5 text-[#0D6F73] shrink-0 mr-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  updateParam("q", e.target.value)
                }}
                placeholder="Where in Kenya? (e.g. Maasai Mara, Diani, Nairobi...)"
                className="w-full py-2.5 text-sm sm:text-base bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("")
                    updateParam("q", "")
                  }}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  aria-label="Clear search"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="shrink-0 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold px-7 py-3 text-sm sm:text-base transition-colors cursor-pointer shadow-sm"
            >
              Explore Tours
            </button>
          </form>

          {/* Category Filter Pills */}
          <div className="mt-6 flex items-center justify-center gap-2 flex-wrap">
            {CATEGORY_PILLS.map((pill) => {
              const isActive = selectedCategory === pill.id
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(pill.id)
                    setActiveTab("tours")
                    updateParam("tab", "tours")
                    updateParam("category", pill.id === "all" ? "" : pill.id)
                  }}
                  className={cn(
                    "px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer border",
                    isActive
                      ? "bg-[#F4A261] text-white border-[#F4A261] shadow-md"
                      : "bg-white/90 text-slate-700 border-white/60 hover:bg-white hover:border-[#0D6F73]/40 shadow-xs"
                  )}
                >
                  {pill.label}
                </button>
              )
            })}
          </div>

          {/* Slide Indicators */}
          <div className="mt-6 flex items-center justify-center gap-2" aria-hidden="true">
            {HERO_SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveSlide(idx)}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  idx === activeSlide ? "w-8 bg-[#F4A261]" : "w-2 bg-white/50 hover:bg-white/80"
                )}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── Main Content Container ─────────────────────────────────────── */}
      <div id="explore-results" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 -mt-4 relative z-10">
        {/* ── View Switcher Tabs (Tours, Hosts, Places) ──────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {activeTab === "tours"
                ? "Featured Experiences"
                : activeTab === "hosts"
                ? "Verified Local Hosts"
                : "Top Kenya Destinations"}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Handpicked adventures and trusted guides across Kenya
            </p>
          </div>

          <div className="inline-flex self-start rounded-full bg-white p-1.5 gap-1 shadow-sm border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setActiveTab("tours")
                updateParam("tab", "tours")
              }}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                activeTab === "tours"
                  ? "bg-[#0D6F73] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              )}
            >
              <Compass className="size-4" />
              <span>Tours</span>
              <span
                className={cn(
                  "text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                  activeTab === "tours" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {tours.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("hosts")
                updateParam("tab", "hosts")
              }}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                activeTab === "hosts"
                  ? "bg-[#0D6F73] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              )}
            >
              <Users className="size-4" />
              <span>Hosts</span>
              <span
                className={cn(
                  "text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                  activeTab === "hosts" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {hosts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("places")
                updateParam("tab", "places")
              }}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                activeTab === "places"
                  ? "bg-[#0D6F73] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              )}
            >
              <MapPin className="size-4" />
              <span>Places</span>
              <span
                className={cn(
                  "text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                  activeTab === "places" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {places.length}
              </span>
            </button>
          </div>
        </div>

        {/* ── Active Filter Summary ─────────────────────────────────────── */}
        {(searchQuery || selectedPlace || selectedCategory !== "all") && (
          <div className="flex items-center gap-2 flex-wrap text-xs text-slate-600 bg-white px-4 py-2.5 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="font-semibold text-slate-900">Active Filters:</span>
            {selectedCategory !== "all" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4A261]/15 text-[#c9732c] font-semibold">
                {CATEGORY_PILLS.find((p) => p.id === selectedCategory)?.label}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all")
                    updateParam("category", "")
                  }}
                  className="hover:opacity-75"
                >
                  <X className="size-3" />
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] font-semibold">
                "{searchQuery}"
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("")
                    updateParam("q", "")
                  }}
                  className="hover:opacity-75"
                >
                  <X className="size-3" />
                </button>
              </span>
            )}
            {selectedPlace && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 font-semibold">
                <MapPin className="size-3" />
                {selectedPlace}
                <button
                  type="button"
                  onClick={() => updateParam("place", "")}
                  className="hover:opacity-75"
                >
                  <X className="size-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs text-[#0D6F73] underline ml-auto font-semibold hover:opacity-80 cursor-pointer"
            >
              Reset All
            </button>
          </div>
        )}

        {/* ── Tab 1: Featured Experiences Grid (Option C Airbnb Style) ──── */}
        {activeTab === "tours" && (
          <div className="space-y-6">
            {loading ? (
              <SkeletonTourGrid count={8} />
            ) : error ? (
              <div className="py-12 max-w-lg mx-auto">
                <ErrorState
                  title="Could not load tours"
                  message={error}
                  onRetry={loadData}
                  showSupportButton={true}
                />
              </div>
            ) : filteredTours.length === 0 ? (
              <div className="text-center py-16 px-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm max-w-lg mx-auto space-y-3">
                <Compass className="size-12 mx-auto text-[#0D6F73]/50" />
                <h3 className="text-lg font-bold text-slate-900">No tours matched your search</h3>
                <p className="text-sm text-slate-500">
                  Try adjusting your search terms, category, or location filter to discover more Kenya adventures.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearAllFilters}
                  className="mt-2 rounded-full border-[#0D6F73] text-[#0D6F73] hover:bg-[#0D6F73]/10"
                >
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredTours.map((tour) => {
                  const isWishlisted = wishlistIds.has(tour.id)
                  const imageUrl = tour.images?.[0] || FALLBACK_TOUR_IMAGE
                  const isVerified =
                    tour.host?.is_verified ||
                    tour.host?.verified_guide ||
                    tour.host?.host_tier === "certified_guide"
                  const isLive = tour.tour_type === "virtual"

                  return (
                    <article
                      key={tour.id}
                      onClick={() => navigate(`/tours/${tour.id}`)}
                      className="group bg-white rounded-3xl overflow-hidden border border-slate-200/70 shadow-[0_10px_30px_-10px_rgba(13,111,115,0.12)] hover:shadow-[0_20px_40px_-12px_rgba(13,111,115,0.22)] hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
                    >
                      {/* Photo Container */}
                      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                        <img
                          src={imageUrl}
                          alt={tour.title}
                          loading="lazy"
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />

                        {/* Top-left Badges */}
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          {isVerified && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0D6F73] text-white text-[11px] font-bold shadow-sm">
                              <ShieldCheck className="size-3" />
                              Verified
                            </span>
                          )}
                          {isLive && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4A261] text-white text-[11px] font-bold shadow-sm">
                              <Video className="size-3" />
                              Live
                            </span>
                          )}
                        </div>

                        {/* Top-right Wishlist Heart */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleToggleWishlist(tour.id, isWishlisted)
                          }}
                          aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
                          className="absolute top-3 right-3 size-9 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-slate-700 hover:scale-110 transition-transform shadow-sm cursor-pointer"
                        >
                          <Heart
                            className={cn(
                              "size-4 transition-colors",
                              isWishlisted ? "fill-rose-500 text-rose-500" : "text-slate-600"
                            )}
                          />
                        </button>
                      </div>

                      {/* Card Body */}
                      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="size-3.5 text-[#0D6F73] shrink-0" />
                              <span className="truncate">{tour.location_name || "Kenya"}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 font-bold text-slate-800 shrink-0">
                              <Star className="size-3.5 fill-[#F4A261] text-[#F4A261]" />
                              {(tour.rating || 5.0).toFixed(1)}
                            </span>
                          </div>

                          <h3 className="font-bold text-base text-slate-900 line-clamp-2 group-hover:text-[#0D6F73] transition-colors">
                            {tour.title}
                          </h3>
                        </div>

                        {/* Host & Price Footer */}
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar className="size-7 border border-[#0D6F73]/20 shrink-0">
                              {tour.host?.avatar_url && (
                                <AvatarImage
                                  src={tour.host.avatar_url}
                                  alt={tour.host.full_name || "Host"}
                                />
                              )}
                              <AvatarFallback className="bg-[#0D6F73]/10 text-[#0D6F73] text-[10px] font-bold">
                                {(tour.host?.full_name || "H").slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium text-slate-600 truncate">
                              {tour.host?.full_name || "Local Host"}
                            </span>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-sm font-extrabold text-[#0D6F73]">
                              KES {(tour.price || 0).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Tab 2: Hosts Content ─────────────────────────────────────── */}
        {activeTab === "hosts" && (
          <div className="space-y-6">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="h-64 rounded-3xl bg-white/80 animate-pulse border border-slate-200/70"
                  />
                ))}
              </div>
            ) : filteredHosts.length === 0 ? (
              <div className="text-center py-16 px-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm max-w-lg mx-auto space-y-3">
                <Users className="size-12 mx-auto text-[#0D6F73]/50" />
                <h3 className="text-lg font-bold text-slate-900">No hosts matched your search</h3>
                <p className="text-sm text-slate-500">
                  Try searching by host name, safari specialty, or town.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearAllFilters}
                  className="mt-2 rounded-full border-[#0D6F73] text-[#0D6F73]"
                >
                  Clear Search
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredHosts.map((host) => {
                  const isGuide = host.host_tier === "certified_guide" || host.role === "guide"
                  return (
                    <div
                      key={host.id}
                      className="group flex flex-col justify-between rounded-3xl border border-slate-200/70 bg-white p-6 shadow-[0_10px_30px_-10px_rgba(13,111,115,0.1)] hover:shadow-[0_18px_36px_-12px_rgba(13,111,115,0.2)] transition-all duration-200"
                    >
                      <div className="space-y-4">
                        <div className="flex items-start gap-3.5">
                          <Avatar className="size-14 border-2 border-[#0D6F73]/20 shrink-0">
                            {host.avatar_url && (
                              <AvatarImage src={host.avatar_url} alt={host.full_name || "Host"} />
                            )}
                            <AvatarFallback className="bg-[#0D6F73]/10 text-[#0D6F73] font-bold text-base">
                              {(host.full_name || "H").slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="font-bold text-base text-slate-900 truncate max-w-[180px]">
                                {host.full_name || "Local Host"}
                              </h3>
                              {(host.verified_guide || host.is_verified) && (
                                <span title="Verified Host">
                                  <ShieldCheck className="size-4 text-[#0D6F73] shrink-0" />
                                </span>
                              )}
                            </div>

                            <div className="mt-1 flex items-center gap-1.5">
                              {isGuide ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0D6F73]/10 text-[#0D6F73]">
                                  <Award className="size-3" />
                                  Certified Guide
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F4A261]/15 text-[#c9732c]">
                                  Local Host
                                </span>
                              )}
                            </div>

                            {host.location && (
                              <div className="flex items-center gap-1 text-xs text-slate-500 mt-1.5 truncate">
                                <MapPin className="size-3 shrink-0 text-[#0D6F73]" />
                                <span className="truncate">{host.location}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {host.bio && (
                          <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                            {host.bio}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 text-xs font-semibold rounded-full border-[#0D6F73]/30 text-[#0D6F73] hover:bg-[#0D6F73]/10"
                          onClick={() => navigate(`/hosts/${host.id}`)}
                        >
                          View Profile
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1 text-xs font-semibold rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white gap-1.5"
                          onClick={() => navigate(`/messages?user=${host.id}`)}
                        >
                          <MessageSquare className="size-3.5" />
                          Message
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Tab 3: Places Content ────────────────────────────────────── */}
        {activeTab === "places" && (
          <div className="space-y-6">
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div
                    key={i}
                    className="h-36 rounded-3xl bg-white/80 animate-pulse border border-slate-200/70"
                  />
                ))}
              </div>
            ) : filteredPlaces.length === 0 ? (
              <div className="text-center py-16 px-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm max-w-lg mx-auto space-y-3">
                <MapPin className="size-12 mx-auto text-[#0D6F73]/50" />
                <h3 className="text-lg font-bold text-slate-900">No places matched your search</h3>
                <p className="text-sm text-slate-500">
                  Try searching for Nairobi, Mombasa, Mara, Diani, or Naivasha.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                {filteredPlaces.map((place) => (
                  <div
                    key={place.name}
                    onClick={() => {
                      updateParam("place", place.name)
                      setActiveTab("tours")
                      updateParam("tab", "tours")
                    }}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_10px_25px_-10px_rgba(13,111,115,0.12)] hover:shadow-[0_18px_36px_-12px_rgba(13,111,115,0.22)] transition-all duration-200 cursor-pointer min-h-[150px]"
                  >
                    {place.imageUrl && (
                      <div
                        className="absolute inset-0 bg-cover bg-center opacity-15 group-hover:opacity-25 transition-opacity"
                        style={{ backgroundImage: `url(${place.imageUrl})` }}
                      />
                    )}
                    <div className="relative z-10 flex items-start justify-between">
                      <div className="p-2.5 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73]">
                        <MapPin className="size-5" />
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/95 text-slate-800 border border-slate-200 shadow-2xs">
                        {place.count} {place.count === 1 ? "tour" : "tours"}
                      </span>
                    </div>

                    <div className="relative z-10 mt-4">
                      <h4 className="font-bold text-base text-slate-900 group-hover:text-[#0D6F73] transition-colors">
                        {place.name}
                      </h4>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 font-medium">
                        <span>Explore tours</span>
                        <ArrowRight className="size-3.5 group-hover:translate-x-1 transition-transform text-[#0D6F73]" />
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── "Become a Local Host" CTA Banner ─────────────────────────── */}
        <section className="rounded-3xl bg-[#0D6F73] text-white p-8 sm:p-12 shadow-[0_20px_50px_-15px_rgba(13,111,115,0.4)] relative overflow-hidden">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 size-64 rounded-full bg-[#F4A261]/20 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl space-y-2.5">
              <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider text-[#F4A261]">
                Share Your Kenya
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Become a Local Host on Ausaguide
              </h2>
              <p className="text-sm sm:text-base text-white/85">
                Host live video previews or in-person tours, set your own schedule, and earn directly from travelers around the world.
              </p>
            </div>

            <Link
              to={currentUserId ? "/host/signup" : "/auth?tab=signup"}
              className="shrink-0 inline-flex items-center gap-2 rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-white font-bold px-7 py-3.5 text-sm sm:text-base shadow-lg transition-all hover:scale-[1.02]"
            >
              <span>Start Hosting Today</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
