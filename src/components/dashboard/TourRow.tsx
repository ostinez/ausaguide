import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Pencil,
  Trash2,
  MapPin,
  DollarSign,
  ShieldCheck,
  Users,
  Eye,
  Clock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { Tour, Booking } from "@/lib/types"
import { deleteTour, updateTour } from "@/lib/api/tours"
import { toast } from "sonner"

export function TourRow({
  tour,
  bookings = [],
  onRefresh,
}: {
  tour: Tour
  bookings?: Booking[]
  onRefresh?: () => void
}) {
  const navigate = useNavigate()
  const [updating, setUpdating] = useState(false)

  const bookingsCount = bookings.filter((b) => b.tour_id === tour.id).length
  const mockViews = tour.views || 0

  const handleTogglePublish = async () => {
    setUpdating(true)
    const newStatus = tour.status === "published" ? "draft" : "published"
    try {
      await updateTour(tour.id, { status: newStatus })
      toast.success(newStatus === "published" ? "Tour published successfully!" : "Tour saved to drafts.")
      if (onRefresh) onRefresh()
    } catch (err) {
      console.error(err)
      toast.error("Failed to toggle status.")
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete "${tour.title}"?`)) return
    setUpdating(true)
    try {
      await deleteTour(tour.id)
      toast.success("Tour deleted successfully!")
      if (onRefresh) onRefresh()
    } catch (err) {
      console.error(err)
      toast.error("Failed to delete tour.")
    } finally {
      setUpdating(false)
    }
  }

  const mainImage =
    tour.images && tour.images.length > 0
      ? tour.images[0]
      : "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80"

  const isPublished = tour.status === "published" || tour.is_published

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-card p-4 transition-all duration-300 hover:border-primary/30 hover:shadow-md md:flex-row md:items-center">
      {/* Tour Image */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted md:size-24 shrink-0">
        <img
          loading="lazy"
          decoding="async"
          src={mainImage}
          alt={tour.title}
          className="h-full w-full object-cover"
        />
        <Badge
          variant={isPublished ? "default" : "outline"}
          className={`absolute left-2 top-2 text-[9px] uppercase tracking-wider py-0.5 px-1.5 ${
            isPublished
              ? "bg-teal-500/90 text-white hover:bg-teal border-none"
              : "bg-black/60 text-white "
          }`}
        >
          {isPublished ? "Published" : "Draft"}
        </Badge>
      </div>

      {/* Info details */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h4 className="truncate text-base font-bold text-foreground">
            {tour.title}
          </h4>
          <span className="shrink-0 text-xs font-semibold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md capitalize">
            {tour.category}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="size-3.5" />
            {tour.duration_hours} hours
          </span>
          <span className="flex items-center gap-1">
            <DollarSign className="size-3.5" />
            {tour.currency} {tour.price.toLocaleString()}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate max-w-[150px]">{tour.location_name}</span>
          </span>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-3 gap-2 border-t border-border/40 pt-2.5 mt-2 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1">
            <Users className="size-3.5 text-primary" />
            <span><strong>{bookingsCount}</strong> bookings</span>
          </div>
          <div className="flex items-center gap-1">
            <Eye className="size-3.5 text-teal" />
            <span><strong>{mockViews}</strong> views</span>
          </div>
          <div className="flex items-center gap-1">
            <ShieldCheck className="size-3.5 text-[#317978]" />
            <span><strong>{tour.rating}</strong> ({tour.review_count})</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 border-t border-border/40 pt-3 md:border-none md:pt-0 shrink-0">
        <Button
          size="sm"
          variant="outline"
          className="flex-1 md:flex-initial"
          onClick={() => navigate(`/host/tours/${tour.id}/edit`)}
          disabled={updating}
        >
          <Pencil className="size-3.5 mr-1" />
          Edit
        </Button>

        <Button
          size="sm"
          variant={isPublished ? "outline" : "default"}
          className={`flex-1 md:flex-initial ${
            !isPublished
              ? "bg-teal-500 hover:bg-teal-600 text-white"
              : "hover:bg-accent"
          }`}
          onClick={handleTogglePublish}
          disabled={updating}
        >
          {isPublished ? "Unpublish" : "Publish"}
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="text-destructive hover:bg-destructive/10"
          onClick={handleDelete}
          disabled={updating}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}
