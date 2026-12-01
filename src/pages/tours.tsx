import { useEffect, useState, useCallback } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Search, LayoutGrid, List, Heart, MapPin, Compass, Globe, ShieldCheck, TreePine, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GradientText } from "@/components/ui/GradientText"

import { GlassIcons } from "@/components/ui/GlassIcons"
import { Input } from "@/components/ui/input"
import { SkeletonTourGrid } from "@/components/ui/Skeleton"
import { cn } from "@/lib/utils"
import { fetchTours, incrementTourViews } from "@/lib/api/tours"
import { getRecommendedTours } from "@/lib/recommendations"
import { TourCard } from "@/components/ui/TourCard"
import { ErrorState } from "@/components/ui/ErrorState"
import { logErrorToDatabase } from "@/lib/errorLogger"
import type { Tour } from "@/lib/types"

import {
 getTourFilterTags,
 type FilterTag,
} from "@/lib/tour-utils"
import { fetchWishlist, addToWishlist, removeFromWishlist } from "@/lib/api/wishlist"
import { toast } from "sonner"
import { UrgentMatchModal } from "@/components/ui/UrgentMatchModal"
import {
 Pagination,
 PaginationContent,
 PaginationItem,
 PaginationLink,
 PaginationPrevious,
 PaginationNext,
} from "@/components/ui/pagination"
import { useSEO } from "@/hooks/useSEO"
import { JsonLd } from "@/components/seo/JsonLd"
import { supabase } from "@/lib/supabase"

const FALLBACK_BG_IMAGES = [
  "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=1600&q=80",
  "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=1600&q=80",
  "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1600&q=80",
]

type TypeFilter = "all" | FilterTag
type PriceFilter = "all" | "under4000" | "4000to8000" | "8000plus"



const PRICE_FILTERS: { label: string; value: PriceFilter }[] = [
  { label: "Under KSh 4,000", value: "under4000" },
  { label: "KSh 4,000–8,000", value: "4000to8000" },
  { label: "KSh 8,000+", value: "8000plus" },
]

function matchesPrice(price: number, filter: PriceFilter): boolean {
 if (filter === "all") return true
 if (filter === "under4000") return price < 4000
 if (filter === "4000to8000") return price >= 4000 && price <= 8000
 return price > 8000
}


export default function ToursPage() {
  useSEO({
    title: "Explore Local Tours & Experiences in Kenya",
    description:
      "Browse live virtual previews and in-person tours guided by verified local experts across Nairobi, Mombasa, Maasai Mara, and Diani.",
    keywords: "Kenya tours, Nairobi excursions, Maasai Mara safaris, Mombasa cultural walks, Diani beach tours, local guides Kenya, book Kenya experiences",
    url: "https://ausaguide.com/tours",
  })
 const [searchParams] = useSearchParams()
 const navigate = useNavigate()
 const [urgentMatchOpen, setUrgentMatchOpen] = useState(false)

  const [tours, setTours] = useState<Tour[]>([])
  const [bgImages, setBgImages] = useState<string[]>(FALLBACK_BG_IMAGES)
  const [activeBgIndex, setActiveBgIndex] = useState(0)
 const [recommendedTours, setRecommendedTours] = useState<Tour[]>([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState<string | null>(null)
 const [query, setQuery] = useState(searchParams.get("search") ?? "")
 const [typeFilter, setTypeFilter] = useState<TypeFilter>("all")
 const [priceFilter, setPriceFilter] = useState<PriceFilter>("all")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
 const [currentPage, setCurrentPage] = useState(1)
 const [viewMode, setViewMode] = useState<"grid" | "list">(() => {
 const saved = localStorage.getItem("tours_view_mode")
 return (saved === "list" || saved === "grid") ? saved : "grid"
 })

 const glassItems = [
 {
 icon: <Compass size={20} />,
 color: "purple",
 label: "All Tours",
 active: typeFilter === "all",
 onClick: () => setTypeFilter("all"),
 },
    {
      icon: <ShieldCheck size={20} className="text-[#317978]" />,
      color: "teal",
      label: "Recommended",
      active: typeFilter === "recommended",
      onClick: () => setTypeFilter("recommended"),
    },
    {
      icon: <Globe size={20} />,
      color: "blue",
      label: "Virtual",
      active: typeFilter === "virtual",
      onClick: () => setTypeFilter("virtual"),
    },
    {
      icon: <Users size={20} />,
      color: "green",
      label: "In-Person",
      active: typeFilter === "in-person",
      onClick: () => setTypeFilter("in-person"),
    },
    {
      icon: <MapPin size={20} />,
      color: "orange",
      label: "Walking",
      active: typeFilter === "walking",
      onClick: () => setTypeFilter("walking"),
    },
    {
      icon: <Heart size={20} />,
      color: "red",
      label: "Food",
      active: typeFilter === "food",
      onClick: () => setTypeFilter("food"),
    },
    {
      icon: <TreePine size={20} />,
      color: "teal",
      label: "Nature",
      active: typeFilter === "nature",
      onClick: () => setTypeFilter("nature"),
    },
 ]

 const toggleViewMode = (mode: "grid" | "list") => {
 setViewMode(mode)
 localStorage.setItem("tours_view_mode", mode)
 }

 useEffect(() => {
 setCurrentPage(1)
 }, [typeFilter, priceFilter, query])

 const userId = localStorage.getItem("user_id")
 const role = localStorage.getItem("user_role")
 const [wishlist, setWishlist] = useState<Set<string>>(new Set())

 useEffect(() => {
 if (userId && role === "traveler") {
 fetchWishlist(userId)
 .then((items) => {
 setWishlist(new Set(items.map((item) => item.tour_id)))
 })
 .catch(console.error)
 }
 }, [userId, role])
  const loadTours = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [allData, recData] = await Promise.all([
        fetchTours(),
        getRecommendedTours(userId || undefined),
      ])
      setTours(allData)
      setRecommendedTours(recData)
    } catch (err: any) {
      logErrorToDatabase("tours_page_fetch", err, {
        userId,
        selectedCategory,
        selectedLocation,
        priceFilter,
        query,
      })
      setError("We couldn't load the tours right now. Please check your connection or try again later.")
    } finally {
      setLoading(false)
    }
  }, [userId, selectedCategory, selectedLocation, priceFilter, query])

  useEffect(() => {
    loadTours()
  }, [loadTours])

  useEffect(() => {
    async function loadTopBgImages() {
      try {
        const { data } = await supabase
          .from("tours")
          .select("images")
          .not("images", "is", null)
          .order("views_count", { ascending: false })
          .limit(5)

        const urls = (data ?? [])
          .map((t: any) => t.images?.[0])
          .filter((url: unknown): url is string => typeof url === "string" && url.trim().length > 0)

        if (urls.length > 0) {
          setBgImages(urls)
        }
      } catch {
        // Keep fallback images on error
      }
    }
    loadTopBgImages()
  }, [])

  useEffect(() => {
    if (bgImages.length <= 1) return
    const timer = setInterval(() => {
      setActiveBgIndex((prev) => (prev + 1) % bgImages.length)
    }, 8000)
    return () => clearInterval(timer)
  }, [bgImages.length])

 const handleToggleWishlist = async (tourId: string, isWishlisted: boolean) => {
 if (!userId) {
 toast.error("Please log in as a traveler to save tours to your wishlist.")
 navigate("/auth")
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

  const baseTours = typeFilter === "recommended" ? recommendedTours : tours

  const filtered = baseTours.filter((tour) => {
    const tags = getTourFilterTags(tour)
    const matchesType =
      typeFilter === "all" ||
      typeFilter === "recommended" ||
      tags.includes(typeFilter as FilterTag)
    const matchesPriceFilter = matchesPrice(tour.price, priceFilter)
    const matchesQuery =
      query.trim() === "" ||
      tour.title.toLowerCase().includes(query.toLowerCase()) ||
      tour.location_name.toLowerCase().includes(query.toLowerCase())
    const matchesCat = selectedCategory === "all" || tour.category === selectedCategory
    const matchesLoc = selectedLocation === "all" || tour.location_name.toLowerCase().includes(selectedLocation.toLowerCase())
    return matchesType && matchesPriceFilter && matchesQuery && matchesCat && matchesLoc
  })


 const ITEMS_PER_PAGE = 12
 const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
 const displayedTours = filtered.slice(
 (currentPage - 1) * ITEMS_PER_PAGE,
 currentPage * ITEMS_PER_PAGE
 )



  return (
    <div className="relative overflow-hidden min-h-screen bg-[#0D6F73]">
      {/* Dynamic Background Carousel (no dots, no text) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {bgImages.map((src, idx) => (
          <img
            key={`${src}-${idx}`}
            src={src}
            alt=""
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out",
              idx === activeBgIndex ? "opacity-100" : "opacity-0"
            )}
          />
        ))}
        <div className="absolute inset-0 bg-[#0D6F73]/85 backdrop-blur-[2px]" />
      </div>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          "itemListElement": filtered.map((tour, index) => ({
            "@type": "ListItem",
            "position": index + 1,
            "url": `https://ausaguide.com/tours/${tour.id}`,
            "name": tour.title
          }))
        }}
      />
      <div className="relative z-10 px-6 py-10">
        <div className="mx-auto max-w-7xl">
          <h1 className="scroll-m-20 text-4xl font-extrabold tracking-tight text-white">
            <GradientText
              colors={["#B7E6E5", "#317978", "#B7E6E5"]}
              animationSpeed={4}
              yoyo={true}
            >
              Explore Tours
            </GradientText>
          </h1>
          <p className="mt-2 text-base text-[#599D9C]">
            Discover Kenya through the eyes of locals — virtual or in-person.
          </p>

 <div className="flex flex-col gap-3.5 mt-6">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative max-w-md w-full">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tours or destinations..."
                  className="h-12 rounded-2xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:ring-[#0D6F73]"
                  aria-label="Search tours or destinations"
                />
              </div>
              <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
                <Button
                  variant="outline"
                  onClick={() => navigate("/onboarding/interests")}
                  className="min-h-[48px] px-5 rounded-full border-slate-200 bg-white text-slate-800 hover:border-[#0D6F73]/50 text-xs font-bold gap-1.5 shrink-0"
                  title="Personalize travel recommendations"
                >
                  <Compass className="size-3.5 text-[#317978]" />
                  <span className="hidden sm:inline">Interests</span>
                  <span className="sm:hidden">Interests</span>
                </Button>
                <Button
                  onClick={() => setUrgentMatchOpen(true)}
                  className="min-h-[48px] px-6 rounded-full bg-gradient-to-r from-[#0B3037] to-[#0D6F73] hover:from-[#0B3037] hover:to-[#0D6F73] text-white font-bold shadow-lg hover:shadow-[0_4px_16px_rgba(13,111,115,0.3)] shrink-0 transition duration-300 cursor-pointer"
                >
                  <Compass className="size-4 mr-2 animate-pulse" />
                  Find a Host Now
                </Button>
              </div>
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
              <span className="text-xs font-semibold text-white/50 mr-1">Filter by:</span>

              {/* Category Dropdown */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-12 px-4 rounded-2xl text-xs font-semibold bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-[#0D6F73] cursor-pointer"
                aria-label="Filter by Category"
              >
                <option value="all">All Categories</option>
                <option value="nature">Nature & Wildlife</option>
                <option value="culture">Culture & History</option>
                <option value="food">Food & Drink</option>
                <option value="adventure">Adventure & Safari</option>
                <option value="city">City Tours</option>
                <option value="nightlife">Nightlife & Social</option>
              </select>

              {/* Location Dropdown */}
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="h-12 px-4 rounded-2xl text-xs font-semibold bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-[#0D6F73] cursor-pointer"
                aria-label="Filter by Location"
              >
                <option value="all">All Locations</option>
                <option value="Nairobi">Nairobi</option>
                <option value="Mombasa">Mombasa</option>
                <option value="Maasai Mara">Maasai Mara</option>
                <option value="Diani">Diani Beach</option>
                <option value="Nakuru">Nakuru</option>
                <option value="Naivasha">Naivasha</option>
                <option value="Kisumu">Kisumu</option>
                <option value="Amboseli">Amboseli</option>
                <option value="Lamu">Lamu</option>
                <option value="Watamu">Watamu</option>
              </select>

              {/* Price Range Dropdown */}
              <select
                value={priceFilter}
                onChange={(e) => setPriceFilter(e.target.value as PriceFilter)}
                className="h-12 px-4 rounded-2xl text-xs font-semibold bg-white border border-slate-200 text-slate-800 focus:outline-none focus:border-[#0D6F73] cursor-pointer"
                aria-label="Filter by Price Range"
              >
                <option value="all">All Prices</option>
                <option value="under4000">Under KSh 4,000</option>
                <option value="4000to8000">KSh 4,000 – 8,000</option>
                <option value="8000plus">KSh 8,000+</option>
              </select>

              {(selectedCategory !== "all" || selectedLocation !== "all" || priceFilter !== "all" || query) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all")
                    setSelectedLocation("all")
                    setPriceFilter("all")
                    setQuery("")
                  }}
                  className="min-h-[48px] px-4 text-xs text-teal-400 hover:text-teal-300 font-semibold underline underline-offset-2 transition-colors ml-auto sm:ml-0"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
 </div>
 </div>

 <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="flex flex-wrap items-center gap-2">
 <div className="flex flex-wrap gap-2">
 <GlassIcons items={glassItems} className="mb-2" />
 </div>

 <div className="mx-1 hidden h-5 w-px bg-border sm:block" />

 <div className="flex flex-wrap gap-2">
 {PRICE_FILTERS.map((f) => (
 <button
 key={f.value}
 onClick={() =>
 setPriceFilter(priceFilter === f.value ? "all" : f.value)
 }
 className={cn(
 "min-h-[48px] rounded-full border px-5 text-sm font-medium transition-colors",
 priceFilter === f.value
 ? "border-[#0D6F73] bg-[#0D6F73] text-white"
 : "border-slate-200 bg-white text-slate-700 hover:border-[#0D6F73]/60"
 )}
 >
 {f.label}
 </button>
 ))}
 </div>
 </div>

 {/* View Switcher Toggle */}
 <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 self-start sm:self-center shrink-0">
 <button
 onClick={() => toggleViewMode("grid")}
 className={cn(
 "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full p-2 transition-all duration-200 cursor-pointer",
 viewMode === "grid"
 ? "bg-[#0D6F73] text-white shadow-sm"
 : "text-slate-500 hover:text-slate-900"
 )}
 title="Grid View"
 aria-label="Grid View"
 >
 <LayoutGrid className="size-4" />
 </button>
 <button
 onClick={() => toggleViewMode("list")}
 className={cn(
 "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full p-2 transition-all duration-200 cursor-pointer",
 viewMode === "list"
 ? "bg-[#0D6F73] text-white shadow-sm"
 : "text-slate-500 hover:text-slate-900"
 )}
 title="List View"
 aria-label="List View"
 >
 <List className="size-4" />
 </button>
 </div>
 </div>

 {loading ? (
 <div className="mt-8 animate-in fade-in duration-300">
 <SkeletonTourGrid count={12} mobileCount={4} />
 </div>
 ) : error ? (
  <div className="mt-12 animate-in fade-in duration-300">
    <ErrorState
      title="Could not load tours"
      message={error}
      onRetry={loadTours}
      showSupportButton={true}
    />
  </div>
  ) : (
 <>

 <p className="mt-6 text-sm text-muted-foreground">
 {filtered.length} tour{filtered.length !== 1 ? "s" : ""} found
 </p>

 {displayedTours.length > 0 ? (
 <>
 <div className={cn(
 "mt-4 animate-in fade-in duration-300",
 viewMode === "grid"
 ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
 : "flex flex-col gap-6"
 )}>
 {displayedTours.map((tour) => {
 const isWishlisted = wishlist.has(tour.id)
 return (
 <TourCard
 key={tour.id}
 tour={tour}
 viewMode={viewMode}
 isWishlisted={isWishlisted}
 onToggleWishlist={handleToggleWishlist}
 onClick={() => {
 incrementTourViews(tour.id).catch(console.error)
 navigate(`/tours/${tour.id}`)
 }}
 />
 )
 })}
 </div>

 {totalPages > 1 && (
 <div className="mt-12 flex justify-center">
 <Pagination>
 <PaginationContent className="gap-2">
 <PaginationItem>
 <PaginationPrevious
 href="#"
 onClick={(e) => {
 e.preventDefault()
 if (currentPage > 1) setCurrentPage(currentPage - 1)
 }}
 className={cn(
 "cursor-pointer rounded-full border border-border bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground transition-all duration-200",
 currentPage === 1 && "pointer-events-none opacity-50"
 )}
 />
 </PaginationItem>

 {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => (
 <PaginationItem key={pageNumber}>
 <PaginationLink
 href="#"
 isActive={pageNumber === currentPage}
 onClick={(e) => {
 e.preventDefault()
 setCurrentPage(pageNumber)
 }}
 className={cn(
 "cursor-pointer rounded-full w-10 h-10 transition-all duration-200",
 pageNumber === currentPage
 ? "bg-primary text-primary-foreground hover:bg-primary/90 border border-primary shadow-lg shadow-primary/20 scale-105 font-bold"
 : "bg-card text-muted-foreground border border-border hover:border-primary/60 hover:text-foreground"
 )}
 >
 {pageNumber}
 </PaginationLink>
 </PaginationItem>
 ))}

 <PaginationItem>
 <PaginationNext
 href="#"
 onClick={(e) => {
 e.preventDefault()
 if (currentPage < totalPages) setCurrentPage(currentPage + 1)
 }}
 className={cn(
 "cursor-pointer rounded-full border border-border bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground transition-all duration-200",
 currentPage === totalPages && "pointer-events-none opacity-50"
 )}
 />
 </PaginationItem>
 </PaginationContent>
 </Pagination>
 </div>
 )}
 </>
 ) : (
 <div className="mt-16 flex flex-col items-center gap-3 text-center">
 <p className="text-lg font-semibold text-foreground">No tours found</p>
 <p className="text-sm text-muted-foreground">
 Try adjusting your filters or search query.
 </p>
 <Button
 variant="outline"
 onClick={() => {
 setTypeFilter("all")
 setPriceFilter("all")
 setQuery("")
 }}
 >
 Clear filters
 </Button>
 </div>
 )}
 </>
 )}
 </div>
 <UrgentMatchModal isOpen={urgentMatchOpen} onClose={() => setUrgentMatchOpen(false)} />
 </div>
 )
}


