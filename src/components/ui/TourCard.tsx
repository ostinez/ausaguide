import { memo } from "react"
import { useNavigate } from "react-router-dom"
import { Clock, Heart, BadgeCheck, MapPin, Star, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { SpotlightCard } from "@/components/ui/SpotlightCard"
import { BorderGlow } from "./BorderGlow"
import TiltedCard from "./TiltedCard"
import type { Tour } from "@/lib/types"
import { cn } from "@/lib/utils"
import { DirectMessageButton } from "@/components/common/DirectMessageButton"
import { VerificationBadge } from "@/components/common/VerificationBadge"
import {
 formatTourPrice,
 getHostInitials,
 formatViews,
 getTourImage,
  optimizeImageUrl,
} from "@/lib/tour-utils"
import { incrementTourViews } from "@/lib/api/tours"

interface TourCardProps {
 tour: Tour
 isWishlisted: boolean
 onToggleWishlist: (tourId: string, isWishlisted: boolean) => void
 onClick?: () => void
 viewMode?: "grid" | "list"
}

export const TourCard = memo(function TourCard({ tour, isWishlisted, onToggleWishlist, onClick, viewMode = "grid" }: TourCardProps) {
 const navigate = useNavigate()
 const typeLabel = tour.tour_type === "virtual" ? "Virtual" : "In-Person"
 const typeColor =
 tour.tour_type === "virtual"
 ? "bg-primary/20 text-primary border-primary/30"
 : "bg-teal/20 text-teal border-teal/30"
 const hostName = tour.host?.full_name ?? "Local Host"
 const hostInitials = getHostInitials(hostName)
 const tourImage = optimizeImageUrl(getTourImage(tour), 600, 80)
  const hostAvatar = optimizeImageUrl(tour.host?.avatar_url ?? "", 96, 80)

  const prefetchTour = () => {
    // Prefetch tour detail chunk & assets on hover/touch
    import("@/pages/tour-detail")
  }

  const defaultClick = () => {
    incrementTourViews(tour.id).catch(console.error)
    navigate(`/tours/${tour.id}`, { state: { initialTour: tour } })
  }

 const isList = viewMode === "list"

 return (
    <BorderGlow
      glowColor="183 70 25"
      borderRadius={18}
      className="w-full h-full"
    >
      <SpotlightCard
        spotlightColor="rgba(13, 111, 115, 0.12)"
        className={cn(
          "tour-card group flex cursor-pointer overflow-hidden rounded-2xl border border-border bg-card shadow-modern text-card-foreground h-full w-full hover:border-brand/40 transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          isList ? "flex-col sm:flex-row h-auto sm:h-52" : "flex-col"
        )}
 onClick={onClick || defaultClick}
 onPointerEnter={prefetchTour}
 onPointerDown={prefetchTour}
 tabIndex={0}
 role="button"
 aria-label={`View details for tour: ${tour.title}`}
 onKeyDown={(e) => {
 if (e.key === "Enter" || e.key === " ") {
 e.preventDefault();
 if (onClick) onClick();
 else defaultClick();
 }
 }}
 >
 <div
 className={cn(
 "relative bg-muted shrink-0 overflow-hidden",
 isList ? "w-full sm:w-[280px] h-48 sm:h-full" : "h-48"
 )}
 >
 <TiltedCard
 imageSrc={tourImage}
 altText={tour.title}
 containerHeight="100%"
 containerWidth="100%"
 imageHeight="100%"
 imageWidth="100%"
 scaleOnHover={1.05}
 rotateAmplitude={8}
 showMobileWarning={false}
 showTooltip={false}
 displayOverlayContent={true}
 overlayContent={
 <>
 <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
 <span
 className={cn(
 "absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-xs font-semibold z-10",
 typeColor
 )}
 >
 {typeLabel}
 </span>

 <button
 type="button"
 onClick={(e) => {
 e.stopPropagation()
 e.preventDefault()
 onToggleWishlist(tour.id, isWishlisted)
 }}
 className={cn(
 "absolute right-3 top-3 z-20 flex size-8 items-center justify-center rounded-full border border-border/40 bg-background/60 transition-all hover:bg-background cursor-pointer",
 isWishlisted ? "text-rose-500 hover:text-rose-600" : "text-muted-foreground hover:text-foreground"
 )}
 >
 <Heart className={cn("size-4", isWishlisted && "fill-current")} />
 </button>

 <span className="absolute right-14 top-3 z-10 flex items-center gap-1 rounded-full border border-border/40 bg-background/60 px-2.5 py-0.5 text-xs text-foreground ">
 <Clock className="size-3" />
 {tour.duration_hours}h
 </span>

 {tour.host_id === "11111111-1111-1111-1111-111111111101" && (
 <span className="absolute left-3 bottom-3 z-10 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow">
 Featured Tour
 </span>
 )}
 </>
 }
 />
 {/* Only render avatar here in List mode where it is fully inside */}
 {isList && (
 <div className="absolute z-10 bottom-3 left-4">
 <Avatar className="size-10 border-2 border-card shadow-md">
 <AvatarImage src={hostAvatar} alt={hostName} className="object-cover" />
 <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
 {hostInitials}
 </AvatarFallback>
 </Avatar>
 </div>
 )}
 </div>

 <div className={cn("flex flex-1 flex-col gap-3 px-4 pb-4 relative", isList ? "pt-4" : "pt-8")}>
 {/* Grid mode avatar: placed outside the overflow-hidden image wrapper, overlapping it perfectly */}
 {!isList && (
 <div className="absolute -top-7 left-4 z-20">
 <Avatar className="size-12 border-2 border-card shadow-md hover:scale-105 transition-transform duration-200">
 <AvatarImage src={hostAvatar} alt={hostName} className="object-cover" />
 <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
 {hostInitials}
 </AvatarFallback>
 </Avatar>
 </div>
 )}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center flex-wrap gap-1.5 min-w-0">
            <span className="text-xs font-medium text-muted-foreground truncate">{hostName}</span>
            <VerificationBadge
              status={
                tour.host?.host_status ??
                (tour.host?.verified_guide ? "certified_guide" : "local_host")
              }
              size="sm"
            />
            {(tour.host?.host_status === "certified_guide" || tour.host?.verified_guide) ? (
              <span className="text-[10px] bg-blue-500/10 border border-blue-500/30 text-blue-500 rounded-full px-2 py-0.5 font-bold flex items-center gap-1 shrink-0">
                Certified Guide
              </span>
            ) : (
              <span className="text-[10px] bg-slate-500/10 border border-slate-400/30 text-slate-500 dark:text-slate-300 rounded-full px-2 py-0.5 font-bold shrink-0">
                Local Host
              </span>
            )}
          </div>
          {tour.host_id && (
            <DirectMessageButton
              hostId={tour.host_id}
              hostName={hostName}
              tourId={tour.id}
              variant="icon"
              className="size-7 min-h-[28px] min-w-[28px] shrink-0"
            />
          )}
        </div>

 <h3 className={cn("line-clamp-2 font-semibold leading-snug text-foreground transition-colors group-hover:text-primary", isList ? "text-lg" : "text-base")}>
 {tour.title}
 </h3>

 <div className="flex items-center gap-1 text-xs text-muted-foreground">
 <MapPin className="size-3 shrink-0" />
 {tour.location_name}
 </div>

 <div className="flex-1" />

 <div className={cn("flex flex-col sm:flex-row justify-between pt-2 gap-3 sm:gap-4", isList ? "items-stretch sm:items-end" : "items-stretch sm:items-center")}>
 <div className="flex flex-col gap-1">
 <div className="flex flex-wrap items-center gap-1">
 <span className="flex items-center gap-1">
 <Star className="size-3.5 fill-primary text-primary" />
 <span className="text-sm font-semibold text-foreground">
 {tour.rating.toFixed(1)}
 </span>
 </span>
 <span className="text-xs text-muted-foreground">
 ({tour.review_count})
 </span>
 <span className="mx-1 text-muted-foreground/30">·</span>
 <span className="text-xs text-muted-foreground">
 {formatViews(tour.views || 0)}
 </span>
 </div>
 <div className="flex flex-col gap-0.5">
 {tour.physical_price !== undefined || tour.virtual_price !== undefined ? (
 <div className="text-xs text-muted-foreground flex flex-col gap-0.5">
 {tour.physical_price !== undefined && (
 <div>
 In-Person:{" "}
 <span className="font-bold text-foreground">
 {formatTourPrice(tour.physical_price, tour.currency)}
 </span>
 </div>
 )}
 {tour.virtual_price !== undefined && (
 <div>
 Virtual:{" "}
 <span className="font-bold text-foreground">
 {formatTourPrice(tour.virtual_price, tour.currency)}
 </span>
 </div>
 )}
 </div>
 ) : (
 <span className="text-sm font-bold text-foreground whitespace-nowrap">
 {formatTourPrice(tour.price, tour.currency)}{" "}
 <span className="text-xs font-normal text-muted-foreground">/ person</span>
 </span>
 )}
 </div>
 </div>

 <Button size="sm" className="gap-1 rounded-full shrink-0 w-full sm:w-auto min-h-[48px] sm:min-h-[36px]">
 View Tour
 <ArrowRight className="size-3.5" />
 </Button>
 </div>
 </div>
 </SpotlightCard>
 </BorderGlow>
 )
})
