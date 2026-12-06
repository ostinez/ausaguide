import { useEffect, useRef, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, ImagePlus, Loader2, MapPin, Plus, Video, X } from "lucide-react"
import { toast } from "sonner"
import { fetchTourById, updateTour } from "@/lib/api/tours"
import { uploadImage } from "@/lib/storage"
import type { TourCategory, TourType } from "@/lib/types"
import { cn } from "@/lib/utils"

const CATEGORIES: { value: TourCategory; label: string }[] = [
  { value: "culture", label: "Culture" },
  { value: "food", label: "Food" },
  { value: "adventure", label: "Adventure" },
  { value: "nature", label: "Nature" },
  { value: "city", label: "City Walk" },
  { value: "nightlife", label: "Nightlife" },
]

export default function EditTourPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const coverInputRef = useRef<HTMLInputElement | null>(null)
  const galleryInputRef = useRef<HTMLInputElement | null>(null)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)

  // Tour Fields
  const [coverImage, setCoverImage] = useState<string | null>(null)
  const [galleryImages, setGalleryImages] = useState<string[]>([])
  const [isVirtual, setIsVirtual] = useState(false)
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<TourCategory>("culture")
  const [price, setPrice] = useState("")
  const [duration, setDuration] = useState("2")
  const [maxGuests, setMaxGuests] = useState("10")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [locationName, setLocationName] = useState("Nairobi, Kenya")
  const [description, setDescription] = useState("")
  const [status, setStatus] = useState<"draft" | "published">("published")
  const [existingAvailability, setExistingAvailability] = useState<Record<string, any>>({})

  useEffect(() => {
    if (!id) return
    let active = true

    fetchTourById(id)
      .then((tour) => {
        if (!active) return
        if (!tour) {
          toast.error("Tour not found.")
          navigate("/host/tours", { replace: true })
          return
        }

        const imgs = tour.images ?? []
        const isVirt = tour.tour_type === "virtual"
        const resolvedPrice = isVirt
          ? tour.virtual_price ?? tour.price
          : tour.physical_price ?? tour.price
        const avail = (tour.availability as Record<string, any>) || {}

        setCoverImage(imgs[0] ?? null)
        setGalleryImages(imgs.slice(1))
        setIsVirtual(isVirt)
        setTitle(tour.title || "")
        setCategory(tour.category || "culture")
        setPrice(resolvedPrice ? String(resolvedPrice) : "")
        setDuration(tour.duration_hours ? String(tour.duration_hours) : "2")
        setMaxGuests(tour.max_guests ? String(tour.max_guests) : "10")
        setStartDate(
          tour.start_date ||
            avail.start_date ||
            avail.startDate ||
            avail.date ||
            ""
        )
        setEndDate(tour.end_date || avail.end_date || avail.endDate || "")
        setLocationName(tour.location_name || "Nairobi, Kenya")
        setDescription(tour.description || "")
        setStatus(tour.status || (tour.is_published ? "published" : "draft"))
        setExistingAvailability(avail)
      })
      .catch((err) => {
        console.error("[EditTour] Failed to load tour:", err)
        toast.error("Failed to load tour details.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, navigate])

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setUploadingCover(true)
    try {
      const publicUrl = await uploadImage("tour-images", file, "cover")
      setCoverImage(publicUrl)
      toast.success("Cover photo uploaded!")
    } catch (err: any) {
      console.error("Cover upload failed:", err)
      toast.error(err?.message || "Failed to upload cover photo.")
    } finally {
      setUploadingCover(false)
    }
  }

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ""
    if (files.length === 0) return

    setUploadingGallery(true)
    try {
      const uploaded = await Promise.all(
        files.map((file) => uploadImage("tour-images", file, "photo"))
      )
      setGalleryImages((prev) => [...prev, ...uploaded])
      toast.success(`${uploaded.length} photo${uploaded.length > 1 ? "s" : ""} added!`)
    } catch (err: any) {
      console.error("Gallery upload failed:", err)
      toast.error(err?.message || "Failed to upload gallery photo.")
    } finally {
      setUploadingGallery(false)
    }
  }

  const removeGalleryImage = (idx: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSubmit = async (
    e: React.FormEvent,
    overrideStatus?: "draft" | "published"
  ) => {
    e.preventDefault()
    if (!id) return

    if (!title.trim()) {
      toast.error("Please enter a tour title.")
      return
    }

    const numericPrice = Number(price)
    if (!price || Number.isNaN(numericPrice) || numericPrice <= 0) {
      toast.error("Please enter a valid price in KES.")
      return
    }

    if (!locationName.trim()) {
      toast.error("Please specify a location.")
      return
    }

    const targetStatus = overrideStatus ?? status
    if (targetStatus === "published" && !description.trim()) {
      toast.error("Please add a tour description before publishing.")
      return
    }

    setSubmitting(true)
    const toastId = toast.loading(
      targetStatus === "published" ? "Publishing changes..." : "Saving draft..."
    )
    const tourType: TourType = isVirtual ? "virtual" : "in_person"
    const allImages = [coverImage, ...galleryImages].filter(
      (img): img is string => Boolean(img)
    )

    try {
      await updateTour(id, {
        title: title.trim(),
        description:
          description.trim() ||
          `Join me for ${title.trim()} in ${locationName.trim() || "Kenya"}.`,
        short_description: description.trim().substring(0, 150),
        price: numericPrice,
        physical_price: isVirtual ? 0 : numericPrice,
        virtual_price: isVirtual ? numericPrice : 0,
        currency: "KES",
        duration_hours: Number(duration) || 2,
        max_guests: Math.max(1, Number(maxGuests) || 10),
        location_name: locationName.trim() || "Nairobi, Kenya",
        category,
        tour_type: tourType,
        images: allImages,
        status: targetStatus,
        is_published: targetStatus === "published",
        start_date: startDate || null,
        end_date: endDate || null,
        availability: {
          ...existingAvailability,
          start_date: startDate || null,
          end_date: endDate || null,
          startDate: startDate || null,
          endDate: endDate || null,
          times: existingAvailability.times || ["09:00", "14:00"],
        },
      })

      toast.success(
        targetStatus === "published"
          ? "Tour updated and published!"
          : "Tour draft saved!",
        { id: toastId }
      )
      navigate("/host/tours")
    } catch (err: any) {
      console.error("[EditTour] Failed to update tour:", err)
      toast.error(err?.message || "Failed to update tour. Please try again.", {
        id: toastId,
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center gap-3">
        <Loader2 className="size-8 text-[#0D6F73] animate-spin" />
        <p className="text-sm font-medium text-slate-600">Loading tour details…</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-32 text-slate-900">
      <div className="max-w-2xl mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/host/tours"
              className="min-h-[48px] min-w-[48px] rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors"
              aria-label="Back to My Tours"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Edit Tour
              </h1>
              <p className="text-sm text-slate-600">
                Update your listing details, dates, pricing, and photos.
              </p>
            </div>
          </div>
        </div>

        <form
          id="edit-tour-form"
          onSubmit={(e) => handleSubmit(e, "published")}
          className="space-y-6"
        >
          {/* Photos Section */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Tour Photos</h2>
                <p className="text-xs text-slate-500">
                  Cover image and optional gallery checkpoints.
                </p>
              </div>
            </div>

            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleCoverUpload}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleGalleryUpload}
            />

            {coverImage ? (
              <div className="relative h-64 w-full rounded-3xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={coverImage}
                  alt="Tour cover preview"
                  className="h-full w-full object-cover"
                />
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                    className="min-h-[40px] px-4 rounded-full bg-white/90 text-slate-900 text-xs font-bold shadow-sm hover:bg-white cursor-pointer"
                  >
                    {uploadingCover ? "Uploading..." : "Change Cover"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoverImage(null)}
                    aria-label="Remove cover image"
                    className="min-h-[40px] min-w-[40px] rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => coverInputRef.current?.click()}
                className="w-full bg-slate-100 border-2 border-dashed border-slate-300 hover:border-[#0D6F73] rounded-3xl h-56 flex flex-col items-center justify-center gap-3 text-slate-600 cursor-pointer transition-colors"
              >
                {uploadingCover ? (
                  <>
                    <Loader2 className="size-8 text-[#0D6F73] animate-spin" />
                    <span className="text-sm font-semibold text-slate-700">
                      Uploading photo...
                    </span>
                  </>
                ) : (
                  <>
                    <div className="size-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#0D6F73]">
                      <ImagePlus className="size-6" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold text-slate-900">
                        Tap to upload cover photo
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        JPG, PNG or WEBP • Recommended 16:9
                      </p>
                    </div>
                  </>
                )}
              </button>
            )}

            {/* Gallery Photos */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Additional Photos ({galleryImages.length})
                </span>
                <button
                  type="button"
                  disabled={uploadingGallery}
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D6F73] hover:text-[#095457] cursor-pointer"
                >
                  {uploadingGallery ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Plus className="size-3.5" />
                  )}
                  <span>{uploadingGallery ? "Uploading..." : "Add Photos"}</span>
                </button>
              </div>

              {galleryImages.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {galleryImages.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
                    >
                      <img
                        src={url}
                        alt={`Tour photo ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeGalleryImage(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-1.5 right-1.5 size-7 rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Main Form Card */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
            {/* Virtual vs Physical Toggle Switch */}
            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#FAF9F6] border border-slate-200">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center shrink-0">
                  {isVirtual ? <Video className="size-5" /> : <MapPin className="size-5" />}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {isVirtual ? "Virtual Tour (Live Video)" : "Physical Tour"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isVirtual
                      ? "Stream live via video to travelers worldwide"
                      : "Meet guests in person at your destination"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isVirtual}
                aria-label="Toggle Virtual Tour vs Physical Tour"
                onClick={() => setIsVirtual((prev) => !prev)}
                className={cn(
                  "relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors",
                  isVirtual ? "bg-[#0D6F73]" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block size-6 rounded-full bg-white shadow-sm transition-transform",
                    isVirtual ? "translate-x-6" : "translate-x-0.5"
                  )}
                />
              </button>
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <label
                htmlFor="edit-tour-title"
                className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
              >
                Title
              </label>
              <input
                id="edit-tour-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sunrise Safari & Nairobi Street Food"
                required
                className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>

            {/* Category & Max Guests */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-tour-category"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Category
                </label>
                <select
                  id="edit-tour-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TourCategory)}
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-tour-max-guests"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Max Guests
                </label>
                <input
                  id="edit-tour-max-guests"
                  type="number"
                  min="1"
                  value={maxGuests}
                  onChange={(e) => setMaxGuests(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>
            </div>

            {/* Price & Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-tour-price"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Price (KES)
                </label>
                <input
                  id="edit-tour-price"
                  type="number"
                  min="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="e.g. 2500"
                  required
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-tour-duration"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Duration (Hours)
                </label>
                <input
                  id="edit-tour-duration"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 2"
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>
            </div>

            {/* Start Date & End Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-tour-start-date"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Start Date
                </label>
                <input
                  id="edit-tour-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-tour-end-date"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  End Date
                </label>
                <input
                  id="edit-tour-end-date"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>
            </div>

            {/* Location & Visibility */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-tour-location"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Location
                </label>
                <input
                  id="edit-tour-location"
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Nairobi, Kenya"
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="edit-tour-status"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Visibility
                </label>
                <select
                  id="edit-tour-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "draft" | "published")
                  }
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label
                htmlFor="edit-tour-description"
                className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
              >
                Description
              </label>
              <textarea
                id="edit-tour-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share what makes this experience special..."
                className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>
          </div>
        </form>
      </div>

      {/* Sticky Bottom Actions Bar */}
      <div className="sticky bottom-24 lg:bottom-8 z-40 px-4 mt-6">
        <div className="max-w-2xl mx-auto bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg rounded-3xl py-3 px-4 flex items-center justify-between gap-3">
          <Link
            to="/host/tours"
            className="bg-slate-100 hover:bg-slate-200/80 text-slate-600 rounded-full min-h-[48px] px-6 text-sm font-semibold inline-flex items-center justify-center transition-colors"
          >
            Cancel
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={(e) => handleSubmit(e, "draft")}
              className="bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-full min-h-[48px] px-5 text-sm font-semibold disabled:opacity-60 cursor-pointer transition-colors"
            >
              Save Draft
            </button>

            <button
              type="submit"
              form="edit-tour-form"
              disabled={submitting}
              className="bg-[#0D6F73] hover:bg-[#095457] text-white rounded-full min-h-[48px] px-8 text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer active:scale-95 transition-transform"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
