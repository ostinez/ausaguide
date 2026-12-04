import { useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { ArrowLeft, ImagePlus, Loader2, MapPin, Video, X } from "lucide-react"
import { toast } from "sonner"
import { createTour } from "@/lib/api/tours"
import { supabase } from "@/lib/supabase"
import { uploadImage } from "@/lib/storage"
import type { TourType } from "@/lib/types"
import { cn } from "@/lib/utils"

export default function NewTourPage() {
  const navigate = useNavigate()
  const hostId = localStorage.getItem("user_id") || ""
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [coverImage, setCoverImage] = useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [isVirtual, setIsVirtual] = useState(false)
  const [title, setTitle] = useState("")
  const [price, setPrice] = useState("")
  const [duration, setDuration] = useState("2")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [locationName, setLocationName] = useState("Nairobi, Kenya")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setUploadingImage(true)
    try {
      const publicUrl = await uploadImage("tour-images", file, "cover")
      setCoverImage(publicUrl)
      toast.success("Cover image uploaded!")
    } catch (err: any) {
      console.error("Cover upload failed:", err)
      toast.error(err?.message || "Failed to upload cover image.")
    } finally {
      setUploadingImage(false)
    }
  }

  const handleClear = () => {
    setCoverImage(null)
    setIsVirtual(false)
    setTitle("")
    setPrice("")
    setDuration("2")
    setStartDate("")
    setEndDate("")
    setLocationName("Nairobi, Kenya")
    setDescription("")
  }

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault()
    const { data: authData } = await supabase.auth.getUser()
    const resolvedHostId = authData.user?.id || hostId
    if (!resolvedHostId) {
      toast.error("Please log in as a host to publish a tour.")
      navigate("/auth")
      return
    }
    if (!title.trim()) {
      toast.error("Please enter a tour title.")
      return
    }
    const numericPrice = Number(price)
    if (!price || Number.isNaN(numericPrice) || numericPrice <= 0) {
      toast.error("Please enter a valid price in KES.")
      return
    }

    setSubmitting(true)
    const toastId = toast.loading("Publishing tour...")
    const tourType: TourType = isVirtual ? "virtual" : "in_person"

    try {
      const payload = {
        host_id: resolvedHostId,
        title: title.trim(),
        description:
          description.trim() ||
          `Join me for ${title.trim()} in ${locationName.trim() || "Kenya"}.`,
        price: numericPrice,
        physical_price: isVirtual ? 0 : numericPrice,
        virtual_price: isVirtual ? numericPrice : 0,
        currency: "KES",
        duration_hours: Number(duration) || 2,
        max_guests: 10,
        location_name: locationName.trim() || "Nairobi, Kenya",
        category: "culture" as const,
        tour_type: tourType,
        images: coverImage ? [coverImage] : [],
        highlights: [],
        status: "published" as const,
        start_date: startDate || null,
        end_date: endDate || null,
        availability: startDate
          ? { start_date: startDate, end_date: endDate || null, times: ["09:00", "14:00"] }
          : { days: ["Mon", "Wed", "Fri", "Sat"], times: ["09:00", "14:00"] },
        tags: [],
        meeting_point: null,
        guest_requirements: null,
        what_to_bring: null,
        latitude: -1.2921,
        longitude: 36.8219,
      }
      console.log("Submitting payload:", payload)
      await createTour(payload)

      toast.success("Tour published successfully!", { id: toastId })
      navigate("/host/dashboard")
    } catch (err: any) {
      console.error("Failed to publish tour:", err)
      toast.error(err?.message || "Failed to publish tour. Please try again.", { id: toastId })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-32">
      <div className="max-w-2xl mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/host/dashboard"
              className="min-h-[48px] min-w-[48px] rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors"
              aria-label="Back to Host Dashboard"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Create Tour
              </h1>
              <p className="text-sm text-slate-600">
                Publish a new experience in under a minute.
              </p>
            </div>
          </div>
        </div>

        <form id="create-tour-form" onSubmit={handlePublish} className="space-y-6">
          {/* Top Section: Large Image Upload Placeholder */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageUpload}
          />

          {coverImage ? (
            <div className="relative h-64 w-full rounded-3xl overflow-hidden border border-slate-200 bg-white">
              <img
                src={coverImage}
                alt="Tour cover preview"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setCoverImage(null)}
                aria-label="Remove cover image"
                className="absolute top-3 right-3 min-h-[48px] min-w-[48px] rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={uploadingImage}
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-slate-100 border-2 border-dashed border-slate-300 hover:border-[#0D6F73] rounded-3xl h-64 flex flex-col items-center justify-center gap-3 text-slate-600 cursor-pointer transition-colors"
            >
              {uploadingImage ? (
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

          {/* Main Form Card */}
          <div className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 space-y-5">
            {/* Virtual vs Physical Toggle Switch */}
            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#FAF9F6] border border-slate-200/80">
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
                htmlFor="tour-title"
                className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
              >
                Title
              </label>
              <input
                id="tour-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sunrise Safari & Nairobi Street Food"
                required
                className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>

            {/* Price & Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="tour-price"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Price (KES)
                </label>
                <input
                  id="tour-price"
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
                  htmlFor="tour-duration"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Duration (Hours)
                </label>
                <input
                  id="tour-duration"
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
                  htmlFor="tour-start-date"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  Start Date
                </label>
                <input
                  id="tour-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="tour-end-date"
                  className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                >
                  End Date
                </label>
                <input
                  id="tour-end-date"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>
            </div>

            {/* Location */}
            <div className="space-y-1.5">
              <label
                htmlFor="tour-location"
                className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
              >
                Location
              </label>
              <input
                id="tour-location"
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Nairobi, Kenya"
                className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label
                htmlFor="tour-description"
                className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
              >
                Description
              </label>
              <textarea
                id="tour-description"
                rows={3}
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
        <div className="max-w-2xl mx-auto bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-lg rounded-3xl py-3 px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleClear}
            disabled={submitting}
            className="bg-slate-100 hover:bg-slate-200/80 text-slate-600 rounded-full min-h-[48px] px-6 text-sm font-semibold cursor-pointer transition-colors"
          >
            Clear
          </button>

          <button
            type="submit"
            form="create-tour-form"
            disabled={submitting}
            className="bg-[#0D6F73] hover:bg-[#095457] text-white rounded-full min-h-[48px] px-8 text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Publishing...</span>
              </>
            ) : (
              <span>Publish</span>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
