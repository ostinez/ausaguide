import { useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  MapPin,
  ShieldAlert,
  Sparkles,
  Video,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { createTour } from "@/lib/api/tours"
import { supabase } from "@/lib/supabase"
import { uploadImage } from "@/lib/storage"
import type { TourType } from "@/lib/types"
import { cn } from "@/lib/utils"

const DRAFT_STORAGE_KEY = "ausaguide_new_tour_draft"

const STEP_LABELS = [
  { step: 1, title: "The Vibe", subtitle: "Cover Photo & Basics" },
  { step: 2, title: "The Experience", subtitle: "Details & Tips" },
  { step: 3, title: "The Money", subtitle: "Pricing & Review" },
] as const

function loadSavedDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function NewTourPage() {
  const navigate = useNavigate()
  const hostId = localStorage.getItem("user_id") || ""
  const hostName = localStorage.getItem("user_name") || "your local host"
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [initialDraft] = useState(() => loadSavedDraft())

  const [step, setStep] = useState<1 | 2 | 3>(() => {
    const s = Number(initialDraft?.step)
    return s === 2 || s === 3 ? s : 1
  })

  // Step 1: The Vibe
  const [coverImage, setCoverImage] = useState<string | null>(initialDraft?.coverImage ?? null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [hostStatus, setHostStatus] = useState<"none" | "local_host" | "certified_guide">("local_host")
  const [isVirtual, setIsVirtual] = useState<boolean>(true)
  const [title, setTitle] = useState<string>(initialDraft?.title ?? "")
  const [locationName, setLocationName] = useState<string>(
    initialDraft?.locationName ?? "Nairobi, Kenya"
  )
  const [startDate, setStartDate] = useState<string>(initialDraft?.startDate ?? "")
  const [endDate, setEndDate] = useState<string>(initialDraft?.endDate ?? "")

  // Step 2: The Experience
  const [meetingPoint, setMeetingPoint] = useState<string>(initialDraft?.meetingPoint ?? "")
  const [whatToBring, setWhatToBring] = useState<string>(initialDraft?.whatToBring ?? "")
  const [guestRequirements, setGuestRequirements] = useState<string>(
    initialDraft?.guestRequirements ?? ""
  )
  const [description, setDescription] = useState<string>(initialDraft?.description ?? "")
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Step 3: The Money
  const [price, setPrice] = useState<string>(initialDraft?.price ?? "")
  const [duration, setDuration] = useState<string>(initialDraft?.duration ?? "2")
  const [submitting, setSubmitting] = useState(false)

  // Fetch host_status on page load to enforce Local Host vs Certified Guide rules
  useEffect(() => {
    let active = true
    async function loadHostStatus() {
      try {
        const { data: authData } = await supabase.auth.getUser()
        const uid = authData.user?.id || hostId
        if (!uid) return
        const { data: profile } = await supabase
          .from("profiles")
          .select("host_status, verified_guide")
          .eq("id", uid)
          .maybeSingle()

        if (!active) return
        const resolvedStatus: "local_host" | "certified_guide" =
          (profile as any)?.host_status === "certified_guide" || (profile as any)?.verified_guide
            ? "certified_guide"
            : "local_host"
        setHostStatus(resolvedStatus)
        if (resolvedStatus !== "certified_guide") {
          setIsVirtual(true)
        } else if (typeof initialDraft?.isVirtual === "boolean") {
          setIsVirtual(initialDraft.isVirtual)
        }
      } catch (err) {
        console.error("[NewTour] host_status fetch error:", err)
      }
    }
    loadHostStatus()
    return () => {
      active = false
    }
  }, [hostId, initialDraft])

  // Show restored draft notice once on mount if a non-empty draft was loaded
  useEffect(() => {
    if (
      initialDraft &&
      (initialDraft.title || initialDraft.description || initialDraft.price || initialDraft.coverImage)
    ) {
      toast.info("Draft restored.")
    }
  }, [initialDraft])

  // Auto-save draft to localStorage (debounced 500ms) as the host types
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            step,
            coverImage,
            isVirtual,
            title,
            locationName,
            startDate,
            endDate,
            meetingPoint,
            whatToBring,
            guestRequirements,
            description,
            price,
            duration,
          })
        )
      } catch {
        // ignore storage quota errors
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [
    step,
    coverImage,
    isVirtual,
    title,
    locationName,
    startDate,
    endDate,
    meetingPoint,
    whatToBring,
    guestRequirements,
    description,
    price,
    duration,
  ])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be less than 5MB.")
      return
    }

    setUploadingImage(true)
    try {
      const publicUrl = await uploadImage("tour-images", file, "cover")
      setCoverImage(publicUrl)
      toast.success("Cover photo uploaded!")
    } catch (err: any) {
      console.error("Cover upload failed:", err)
      toast.error(err?.message || "Failed to upload cover photo.")
    } finally {
      setUploadingImage(false)
    }
  }

  const handleCopyAIPrompt = async () => {
    const promptText = `Write a compelling, 3-paragraph description for a tour in ${
      locationName.trim() || "Kenya"
    }. The tour is ${
      title.trim() || "my local experience"
    }, and the host's name is ${hostName}. Make it sound authentic, highlight local culture, and mention what guests will experience.`

    try {
      await navigator.clipboard.writeText(promptText)
      setCopiedPrompt(true)
      toast.success("AI prompt copied to clipboard!")
      setTimeout(() => setCopiedPrompt(false), 2500)
    } catch {
      toast.error("Could not copy automatically. Please check clipboard permissions.")
    }
  }

  const handleNextStep = () => {
    if (step === 1) {
      if (!title.trim()) {
        toast.error("Please enter a tour title before continuing.")
        return
      }
      setStep(2)
      window.scrollTo({ top: 0, behavior: "smooth" })
      return
    }
    if (step === 2) {
      setStep(3)
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  const handlePrevStep = () => {
    if (step === 3) setStep(2)
    else if (step === 2) setStep(1)
    window.scrollTo({ top: 0, behavior: "smooth" })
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
      setStep(1)
      return
    }
    const numericPrice = Number(price)
    if (!price || Number.isNaN(numericPrice) || numericPrice <= 0) {
      toast.error("Please enter a valid price per person in KES.")
      return
    }

    setSubmitting(true)
    const toastId = toast.loading("Publishing tour...")
    const effectiveIsVirtual = hostStatus !== "certified_guide" ? true : isVirtual
    const tourType: TourType = effectiveIsVirtual ? "virtual" : "in_person"

    try {
      const payload = {
        host_id: resolvedHostId,
        title: title.trim(),
        description:
          description.trim() ||
          `Join me for ${title.trim()} in ${locationName.trim() || "Kenya"}.`,
        price: numericPrice,
        physical_price: effectiveIsVirtual ? 0 : numericPrice,
        virtual_price: effectiveIsVirtual ? numericPrice : 0,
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
        meeting_point: meetingPoint.trim() || null,
        guest_requirements: guestRequirements.trim() || null,
        what_to_bring: whatToBring.trim() || null,
        latitude: -1.2921,
        longitude: 36.8219,
      }

      await createTour(payload)
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY)
      } catch {
        // ignore
      }

      toast.success("Tour published successfully!", { id: toastId })
      navigate("/host/dashboard")
    } catch (err: any) {
      console.error("Failed to publish tour:", err)
      toast.error(err?.message || "Failed to publish tour. Please try again.", { id: toastId })
    } finally {
      setSubmitting(false)
    }
  }

  const currentStepMeta = STEP_LABELS[step - 1]

  return (
    <div className="min-h-screen bg-[#FAF9F6] pb-32 text-slate-900 overflow-x-hidden">
      <div className="max-w-2xl mx-auto px-4 pt-6 sm:pt-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link
            to="/host/dashboard"
            className="min-h-[48px] min-w-[48px] rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:scale-95 transition-transform shrink-0"
            aria-label="Back to Host Dashboard"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Create Tour
            </h1>
            <p className="text-sm text-slate-600 truncate">
              {currentStepMeta.title} · {currentStepMeta.subtitle}
            </p>
          </div>
        </div>

        {/* 3-Step Progress Bar */}
        <div className="bg-white rounded-3xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#0D6F73]">Step {step} of 3</span>
            <span className="text-slate-500">{currentStepMeta.title}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0D6F73] transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>

        <form id="create-tour-form" onSubmit={handlePublish} className="space-y-6">
          {/* ── STEP 1: THE VIBE ──────────────────────────────────────────── */}
          {step === 1 && (
            <div className="space-y-6">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />

              {/* Large 16:9 Cover Photo Drop Zone */}
              {coverImage ? (
                <div className="relative aspect-video w-full rounded-3xl overflow-hidden border border-slate-200 bg-white">
                  <img
                    src={coverImage}
                    alt="Tour cover preview"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setCoverImage(null)}
                    aria-label="Remove cover image"
                    className="absolute top-3 right-3 min-h-[48px] min-w-[48px] rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-video w-full bg-slate-100 border-2 border-dashed border-slate-300 hover:border-[#0D6F73] rounded-3xl flex flex-col items-center justify-center gap-3 text-slate-600 cursor-pointer transition-colors px-4"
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
                          16:9 widescreen · JPG, PNG or WEBP
                        </p>
                      </div>
                    </>
                  )}
                </button>
              )}

              {/* Step 1 Basics Card */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
                {/* Tour Title */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="tour-title"
                    className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                  >
                    Tour Title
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

                {/* Virtual vs Physical Tour Selection */}
                <div className="space-y-3">
                  <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Tour Format
                  </span>

                  {hostStatus !== "certified_guide" && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
                      <span className="flex items-start gap-2">
                        <ShieldAlert className="size-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          🛡️ You are a Local Host. To host physical in-person tours, you must apply for TRA Certification in Settings.
                        </span>
                      </span>
                      <Link
                        to="/host/settings"
                        className="font-bold text-[#0D6F73] hover:underline shrink-0"
                      >
                        Go to Settings →
                      </Link>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setIsVirtual(true)}
                      className={cn(
                        "flex items-center gap-3 p-4 rounded-2xl border text-left transition-all cursor-pointer min-h-[64px]",
                        isVirtual
                          ? "bg-[#0D6F73]/10 border-[#0D6F73] text-slate-900"
                          : "bg-[#FAF9F6] border-slate-200 text-slate-600 hover:border-slate-300"
                      )}
                    >
                      <div className="size-10 rounded-xl bg-[#0D6F73]/15 text-[#0D6F73] flex items-center justify-center shrink-0">
                        <Video className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">Virtual Tour</p>
                        <p className="text-xs text-slate-500">Stream live via video worldwide</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={hostStatus !== "certified_guide"}
                      onClick={() => {
                        if (hostStatus === "certified_guide") {
                          setIsVirtual(false)
                        }
                      }}
                      className={cn(
                        "flex items-center gap-3 p-4 rounded-2xl border text-left transition-all min-h-[64px]",
                        hostStatus !== "certified_guide"
                          ? "bg-slate-100 border-slate-200 opacity-50 cursor-not-allowed"
                          : !isVirtual
                          ? "bg-[#0D6F73]/10 border-[#0D6F73] text-slate-900 cursor-pointer"
                          : "bg-[#FAF9F6] border-slate-200 text-slate-600 hover:border-slate-300 cursor-pointer"
                      )}
                    >
                      <div className="size-10 rounded-xl bg-[#0D6F73]/15 text-[#0D6F73] flex items-center justify-center shrink-0">
                        <MapPin className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">Physical Tour</p>
                        <p className="text-xs text-slate-500">
                          {hostStatus === "certified_guide"
                            ? "Meet guests in person"
                            : "Requires TRA Certification"}
                        </p>
                      </div>
                    </button>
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
              </div>
            </div>
          )}

          {/* ── STEP 2: THE EXPERIENCE ────────────────────────────────────── */}
          {step === 2 && (
            <div className="space-y-6">
              {/* AI Prompt Copier Card */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center shrink-0">
                    <Sparkles className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-base font-extrabold text-slate-900">
                      Need help writing your description?
                    </h2>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Copy a pre-filled AI prompt tailored to your tour title and location, paste it into ChatGPT or Claude, then drop the result below.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyAIPrompt}
                  className="w-full sm:w-auto min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="size-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" />
                      <span>Copy AI Prompt</span>
                    </>
                  )}
                </button>
              </div>

              {/* Experience Details Card */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="tour-description"
                    className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                  >
                    Tour Description
                  </label>
                  <textarea
                    id="tour-description"
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share what makes this experience special..."
                    className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                  />
                </div>

                {/* Progressive Disclosure: Advanced Details */}
                <div className="pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((prev) => !prev)}
                    className="min-h-[48px] text-xs font-bold text-[#0D6F73] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {showAdvanced ? "− Hide advanced details" : "+ Add advanced details (Optional)"}
                  </button>

                  {showAdvanced && (
                    <div className="space-y-5 pt-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="tour-meeting-point"
                          className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                        >
                          Meeting Point
                        </label>
                        <input
                          id="tour-meeting-point"
                          type="text"
                          value={meetingPoint}
                          onChange={(e) => setMeetingPoint(e.target.value)}
                          placeholder="e.g. Outside Nairobi National Museum main gate"
                          className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="tour-what-to-bring"
                          className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                        >
                          What to Bring
                        </label>
                        <textarea
                          id="tour-what-to-bring"
                          rows={3}
                          value={whatToBring}
                          onChange={(e) => setWhatToBring(e.target.value)}
                          placeholder="e.g. Comfortable walking shoes, water bottle, camera..."
                          className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="tour-guest-requirements"
                          className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                        >
                          Guest Requirements
                        </label>
                        <textarea
                          id="tour-guest-requirements"
                          rows={3}
                          value={guestRequirements}
                          onChange={(e) => setGuestRequirements(e.target.value)}
                          placeholder="e.g. Moderate walking pace, suitable for ages 12+..."
                          className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 3: THE MONEY ─────────────────────────────────────────── */}
          {step === 3 && (
            <div className="space-y-6">
              {/* Pricing Card */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="tour-price"
                      className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
                    >
                      Price Per Person (KES)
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
                      className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                    />
                  </div>
                </div>
              </div>

              {/* Summary Review Card */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
                <h2 className="text-base font-extrabold text-slate-900">
                  Review Your Tour
                </h2>

                {coverImage && (
                  <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200">
                    <img
                      src={coverImage}
                      alt={title || "Tour cover"}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-3.5">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Title</p>
                    <p className="font-bold text-slate-900 mt-0.5">{title || "Untitled Tour"}</p>
                  </div>
                  <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-3.5">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Format</p>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {isVirtual ? "Virtual Live Video" : "Physical In-Person"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-3.5">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Location</p>
                    <p className="font-bold text-slate-900 mt-0.5">{locationName || "Nairobi, Kenya"}</p>
                  </div>
                  <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-3.5">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Dates</p>
                    <p className="font-bold text-slate-900 mt-0.5">
                      {startDate
                        ? endDate
                          ? `${startDate} → ${endDate}`
                          : startDate
                        : "Flexible schedule"}
                    </p>
                  </div>
                </div>

                {meetingPoint && (
                  <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-3.5 text-sm">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Meeting Point</p>
                    <p className="text-slate-700 mt-0.5">{meetingPoint}</p>
                  </div>
                )}

                {whatToBring && (
                  <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-3.5 text-sm">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">What to Bring</p>
                    <p className="text-slate-700 mt-0.5 whitespace-pre-wrap">{whatToBring}</p>
                  </div>
                )}

                {guestRequirements && (
                  <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-3.5 text-sm">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">Guest Requirements</p>
                    <p className="text-slate-700 mt-0.5 whitespace-pre-wrap">{guestRequirements}</p>
                  </div>
                )}

                <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/80 p-3.5 text-sm">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Description</p>
                  <p className="text-slate-700 mt-0.5 whitespace-pre-wrap">
                    {description.trim() || "Default description will be generated on publish."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Sticky Bottom Actions Bar */}
      <div className="sticky bottom-24 lg:bottom-8 z-40 px-4 mt-6">
        <div className="max-w-2xl mx-auto bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg rounded-3xl py-3 px-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={handlePrevStep}
              disabled={submitting}
              className="w-full sm:w-auto bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-full min-h-[48px] px-6 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
            >
              <ArrowLeft className="size-4" />
              <span>Back</span>
            </button>
          ) : (
            <Link
              to="/host/dashboard"
              className="w-full sm:w-auto bg-slate-100 hover:bg-slate-200/80 text-slate-600 rounded-full min-h-[48px] px-6 text-sm font-semibold inline-flex items-center justify-center active:scale-95 transition-transform"
            >
              Cancel
            </Link>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="w-full sm:w-auto bg-[#0D6F73] hover:bg-[#095457] text-white rounded-full min-h-[48px] px-8 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
            >
              <span>Continue</span>
              <ArrowRight className="size-4" />
            </button>
          ) : (
            <button
              type="submit"
              form="create-tour-form"
              disabled={submitting}
              className="w-full sm:w-auto bg-[#0D6F73] hover:bg-[#095457] text-white rounded-full min-h-[48px] px-8 text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer active:scale-95 transition-transform"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <span>Publish Tour</span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
