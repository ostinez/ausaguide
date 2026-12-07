import { useEffect, useState, useCallback } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Search, LayoutGrid, List } from "lucide-react"
import { Button } from "@/components/ui/button"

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
  const [, setBgImages] = useState<string[]>(FALLBACK_BG_IMAGES)
 const [recommendedTours, setRecommendedTours] = useState<Tour[]>([])
 const [loading, setLoading] = useState(true)
 const [loadingMore, setLoadingMore] = useState(false)
 const [hasMore, setHasMore] = useState(false)
 const [error, setError] = useState<string | null>(null)
 const [query, setQuery] = useState(searchParams.get("search") ?? "")
 const [debouncedQuery, setDebouncedQuery] = useState(query)

 useEffect(() => {
   const timer = setTimeout(() => {
     setDebouncedQuery(query)
   }, 150)
   return () => clearTimeout(timer)
 }, [query])
 const [typeFilter, setTypeFilter] = useState<TypeFilter>("all")
 const [priceFilter, setPriceFilter] = useState<PriceFilter>("all")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedLocation, setSelectedLocation] = useState<string>("all")
 const [currentPage, setCurrentPage] = useState(1)
 const [viewMode, setViewMode] = useState<"grid" | "list">(() => {
 const saved = localStorage.getItem("tours_view_mode")
 return (saved === "list" || saved === "grid") ? saved : "grid"
 })

 const toggleViewMode = (mode: "grid" | "list") => {
 setViewMode(mode)
 localStorage.setItem("tours_view_mode", mode)
 }

 useEffect(() => {
 setCurrentPage(1)
 }, [typeFilter, priceFilter, debouncedQuery])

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
        fetchTours({ offset: 0, limit: 20 }),
        getRecommendedTours(userId || undefined),
      ])
      setTours(allData)
      setHasMore(allData.length === 20)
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

  const handleLoadMoreTours = async () => {
    if (loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      const nextTours = await fetchTours({ offset: tours.length, limit: 20 })
      setTours((prev) => {
        const existingIds = new Set(prev.map((t) => t.id))
        return [...prev, ...nextTours.filter((t) => !existingIds.has(t.id))]
      })
      setHasMore(nextTours.length === 20)
    } catch (err) {
      console.error("Failed to load more tours:", err)
      toast.error("Failed to load more tours.")
    } finally {
      setLoadingMore(false)
    }
  }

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
      debouncedQuery.trim() === "" ||
      tour.title.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
      tour.location_name.toLowerCase().includes(debouncedQuery.toLowerCase())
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
    <div className="relative overflow-hidden min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white">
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
      <div className="relative z-10 px-4 sm:px-6 py-8 sm:py-10">
        <div className="mx-auto max-w-7xl">
          <h1 className="scroll-m-20 text-4xl font-black tracking-tight text-slate-900 dark:text-white">
            Explore Tours
          </h1>
          <p className="mt-2 text-base text-slate-500 dark:text-slate-400">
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
                  className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-[#0D6F73]"
                  aria-label="Search tours or destinations"
                />
              </div>
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">Filter by:</span>

              {/* Category Dropdown */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-12 px-4 rounded-2xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#0D6F73] cursor-pointer"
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
                className="h-12 px-4 rounded-2xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#0D6F73] cursor-pointer"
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
                className="h-12 px-4 rounded-2xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#0D6F73] cursor-pointer"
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
                  className="min-h-[48px] px-4 text-xs text-[#0D6F73] dark:text-teal-400 hover:underline font-semibold underline-offset-2 transition-colors ml-auto sm:ml-0 cursor-pointer"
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
          <div className="flex flex-wrap gap-2">
            {PRICE_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() =>
                  setPriceFilter(priceFilter === f.value ? "all" : f.value)
                }
                className={cn(
                  "min-h-[48px] rounded-full border px-5 text-sm font-medium transition-colors cursor-pointer",
                  priceFilter === f.value
                    ? "border-[#0D6F73] bg-[#0D6F73] text-white"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#0D6F73]/60"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* View Switcher Toggle */}
          <div className="flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start sm:self-center shrink-0">
            <button
              onClick={() => toggleViewMode("grid")}
              className={cn(
                "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full p-2 transition-all duration-200 cursor-pointer",
                viewMode === "grid"
                  ? "bg-[#0D6F73] text-white shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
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
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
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
 "mt-4 animate-in fade-in duration-300 momentum-scroll",
 viewMode === "grid"
 ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
 : "flex flex-col gap-6"
 )}>
 {displayedTours.map((tour, index) => {
 const isWishlisted = wishlist.has(tour.id)
 return (
 <div
 key={tour.id}
 className={index < 8 ? "stagger-item" : undefined}
 style={index < 8 ? { animationDelay: `${index * 60}ms` } : undefined}
 >
 <TourCard
 tour={tour}
 viewMode={viewMode}
 isWishlisted={isWishlisted}
 onToggleWishlist={handleToggleWishlist}
 onClick={() => {
 incrementTourViews(tour.id).catch(console.error)
 navigate(`/tours/${tour.id}`)
 }}
 />
 </div>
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

 {hasMore && typeFilter !== "recommended" && (
 <div className="mt-8 flex justify-center">
 <button
 type="button"
 disabled={loadingMore}
 onClick={handleLoadMoreTours}
 className="min-h-[48px] px-8 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white shadow-sm transition-all ease-strong-out active:scale-[0.97] disabled:opacity-60 cursor-pointer"
 >
 {loadingMore ? "Loading..." : "Load More Tours"}
 </button>
 </div>
 )}
 </>
 ) : (
 <div className="mt-10 bg-white dark:bg-slate-900 rounded-3xl py-12 px-6 border border-black/5 dark:border-white/10 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] flex flex-col items-center gap-3 text-center">
 <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
 No tours match your search. Try adjusting your filters or explore other categories.
 </p>
 <Button
 variant="outline"
 className="min-h-[48px] px-6 rounded-full"
 onClick={() => {
 setTypeFilter("all")
 setPriceFilter("all")
 setSelectedCategory("all")
 setSelectedLocation("all")
 setQuery("")
 }}
 >
 Clear Filters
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


