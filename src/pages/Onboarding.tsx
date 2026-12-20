import { useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Camera,
  Check,
  Compass,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

type RoleOption = "traveler" | "host"
type HostTierOption = "local_host" | "certified_guide"
type BudgetOption = "Budget" | "Moderate" | "Luxury"

interface OnboardingDraft {
  step: number
  role: RoleOption
  fullName: string
  avatarUrl: string
  countryCode: string
  phone: string
  travelInterests: string[]
  budgetStyle: BudgetOption | ""
  referralSource: string
  hostStatus: HostTierOption
  traLicenseNumber: string
  termsAccepted: boolean
}

const DRAFT_STORAGE_KEY = "ausaguide_onboarding_draft"

const COUNTRY_CODES = [
  { code: "+254", label: "🇰🇪 +254 (Kenya)" },
  { code: "+1", label: "🇺🇸 +1 (US/CA)" },
  { code: "+44", label: "🇬🇧 +44 (UK)" },
  { code: "+27", label: "🇿🇦 +27 (South Africa)" },
  { code: "+255", label: "🇹🇿 +255 (Tanzania)" },
  { code: "+256", label: "🇺🇬 +256 (Uganda)" },
  { code: "+971", label: "🇦🇪 +971 (UAE)" },
]

const INTEREST_OPTIONS = [
  "Safari & Wildlife",
  "Beach & Coast",
  "Food & Markets",
  "Culture & History",
  "Mountains & Hiking",
  "City & Nightlife",
  "Wellness & Retreats",
  "Photography",
]

const BUDGET_OPTIONS: { value: BudgetOption; subtitle: string }[] = [
  { value: "Budget", subtitle: "Smart & local-first" },
  { value: "Moderate", subtitle: "Balanced comfort" },
  { value: "Luxury", subtitle: "Curated & premium" },
]

const REFERRAL_OPTIONS = [
  "TikTok",
  "Instagram",
  "WhatsApp",
  "Friend/Family",
  "Google",
  "Other",
]

const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1523805009345-7448845a9e53?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1489392191049-fc10c97e64b6?auto=format&fit=crop&w=1200&q=80",
]

const DEFAULT_DRAFT: OnboardingDraft = {
  step: 1,
  role: "traveler",
  fullName: "",
  avatarUrl: "",
  countryCode: "+254",
  phone: "",
  travelInterests: [],
  budgetStyle: "",
  referralSource: "",
  hostStatus: "local_host",
  traLicenseNumber: "",
  termsAccepted: false,
}

function withTimeout<T>(promise: PromiseLike<T>, ms = 15000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Request timed out. Please check your connection and try again."))
    }, ms)
    Promise.resolve(promise)
      .then((val) => {
        clearTimeout(timer)
        resolve(val)
      })
      .catch((err) => {
        clearTimeout(timer)
        reject(err)
      })
  })
}

export default function OnboardingPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string>("")
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [draft, setDraft] = useState<OnboardingDraft>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY)
      if (raw) {
        return { ...DEFAULT_DRAFT, ...JSON.parse(raw) }
      }
    } catch {
      // ignore malformed draft
    }
    return DEFAULT_DRAFT
  })

  // Persist draft to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
    } catch {
      // ignore storage quota errors
    }
  }, [draft])

  // Load authenticated user & prefill name/avatar if empty
  useEffect(() => {
    let active = true
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || !active) return
      setUserId(user.id)
      setUserEmail(user.email || "")
      const metaName =
        (user.user_metadata?.full_name as string | undefined) ||
        (user.user_metadata?.name as string | undefined) ||
        ""
      const metaAvatar = (user.user_metadata?.avatar_url as string | undefined) || ""
      setDraft((prev) => ({
        ...prev,
        fullName: prev.fullName || metaName,
        avatarUrl: prev.avatarUrl || metaAvatar,
      }))
    }
    loadUser()
    return () => {
      active = false
    }
  }, [])

  const totalSteps = 4
  const progressPercent = Math.round((draft.step / totalSteps) * 100)

  const initials = useMemo(() => {
    const parts = draft.fullName.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return "AG"
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join("")
  }, [draft.fullName])

  const heroMeta = useMemo(() => {
    switch (draft.step) {
      case 1:
        return {
          title: "Welcome to AusaGuide",
          subtitle: "Choose how you want to experience Kenya and beyond.",
          image: HERO_IMAGES[0],
        }
      case 2:
        return {
          title: "Tell us about you",
          subtitle: "Your name and contact details help personalize your journey.",
          image: HERO_IMAGES[1],
        }
      case 3:
        return draft.role === "host"
          ? {
              title: "Choose your Host Tier",
              subtitle: "Start with virtual experiences or verify your TRA license.",
              image: HERO_IMAGES[2],
            }
          : {
              title: "Tailor your adventures",
              subtitle: "Pick your interests and travel style for smarter recommendations.",
              image: HERO_IMAGES[2],
            }
      default:
        return {
          title: "Ready for takeoff",
          subtitle: "Review your setup and accept our terms to enter.",
          image: HERO_IMAGES[3],
        }
    }
  }, [draft.step, draft.role])

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!userId) {
      toast.error("Please wait for your session to load.")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB.")
      return
    }

    setUploadingAvatar(true)
    try {
      const ext = file.name.split(".").pop() || "jpg"
      const filePath = `${userId}/avatar-${Date.now()}.${ext}`
      const { error: uploadError } = await withTimeout(
        supabase.storage.from("avatars").upload(filePath, file, { upsert: true })
      )
      if (uploadError) throw uploadError

      const { data: publicData } = supabase.storage.from("avatars").getPublicUrl(filePath)
      setDraft((prev) => ({ ...prev, avatarUrl: publicData.publicUrl }))
      toast.success("Profile photo uploaded!")
    } catch (err: any) {
      console.error("Avatar upload error:", err)
      toast.error(err?.message || "Could not upload photo. You can continue with initials.")
    } finally {
      setUploadingAvatar(false)
    }
  }

  const toggleInterest = (interest: string) => {
    setDraft((prev) => {
      const exists = prev.travelInterests.includes(interest)
      return {
        ...prev,
        travelInterests: exists
          ? prev.travelInterests.filter((i) => i !== interest)
          : [...prev.travelInterests, interest],
      }
    })
  }

  const handleNext = () => {
    if (draft.step === 2) {
      if (!draft.fullName.trim()) {
        toast.error("Please enter your full name.")
        return
      }
      if (draft.role === "host" && !draft.phone.trim()) {
        toast.error("Phone number is required for Hosts.")
        return
      }
    }
    if (draft.step === 3 && draft.role === "host") {
      if (draft.hostStatus === "certified_guide" && !draft.traLicenseNumber.trim()) {
        toast.error("Please enter your TRA License Number for Certified Guide.")
        return
      }
    }
    setDraft((prev) => ({ ...prev, step: Math.min(totalSteps, prev.step + 1) }))
  }

  const handleBack = () => {
    setDraft((prev) => ({ ...prev, step: Math.max(1, prev.step - 1) }))
  }

  const handleComplete = async () => {
    if (!draft.termsAccepted) {
      toast.error("Please agree to the Terms of Service and Privacy Policy.")
      return
    }
    if (!userId) {
      toast.error("Session expired. Please sign in again.")
      return
    }

    setSubmitting(true)
    try {
      const formattedPhone = draft.phone.trim()
        ? `${draft.countryCode}${draft.phone.trim().replace(/^0+/, "")}`
        : null

      const payload: Record<string, any> = {
        full_name: draft.fullName.trim(),
        avatar_url: draft.avatarUrl || null,
        phone: formattedPhone,
        role: draft.role,
        host_status: draft.role === "host" ? draft.hostStatus : "none",
        tra_license_number:
          draft.role === "host" && draft.hostStatus === "certified_guide"
            ? draft.traLicenseNumber.trim()
            : null,
        travel_interests: draft.travelInterests,
        budget_style: draft.budgetStyle || null,
        referral_source: draft.referralSource || null,
        terms_accepted: true,
        onboarding_completed: true,
        traveler_onboarding_completed: true,
      }

      const { data: updatedProfile, error } = await withTimeout(
        supabase
          .from("profiles")
          .update(payload)
          .eq("id", userId)
          .select("id, role, onboarding_completed")
          .single()
      )

      if (error || !updatedProfile) {
        console.error(error)
        toast.error(error?.message ?? "Could not save onboarding")
        return
      }

      const returnedRole = updatedProfile.role || draft.role

      localStorage.removeItem(DRAFT_STORAGE_KEY)
      localStorage.setItem("onboarding_completed", "true")
      localStorage.setItem("terms_accepted", "true")
      localStorage.setItem(`terms_agreed_${userId}`, "true")
      localStorage.setItem("user_role", returnedRole)

      toast.success("Welcome to AusaGuide!")
      window.location.href =
        returnedRole === "host"
          ? "/host/dashboard"
          : returnedRole === "admin"
            ? "/admin2"
            : "/dashboard"
    } catch (err: any) {
      console.error("Onboarding completion error:", err)
      toast.error(err?.message || "Could not complete setup. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl">
        {/* Top Progress Bar */}
        <div className="mb-4 px-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
            <span>Step {draft.step} of {totalSteps}</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0D6F73] transition-all duration-300 motion-reduce:transition-none"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Layered 3D-style Stacked Card */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -inset-x-3 -bottom-3 top-6 rounded-3xl bg-[#0D6F73]/10 dark:bg-[#0D6F73]/20 -z-10"
          />

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xl overflow-hidden">
            {/* Vibrant Hero Panel */}
            <div className="relative h-44 sm:h-52 w-full overflow-hidden">
              <img
                src={heroMeta.image}
                alt={heroMeta.title}
                className="h-full w-full object-cover transition-transform duration-300 motion-reduce:transition-none"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent" />
              <div
                aria-hidden="true"
                className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[#0D6F73]/40 blur-2xl"
              />
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-medium mb-2 border border-white/20">
                  <Sparkles className="size-3.5" />
                  <span>AusaGuide Setup</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{heroMeta.title}</h1>
                <p className="text-sm text-white/85 mt-1">{heroMeta.subtitle}</p>
              </div>
            </div>

            {/* Step Content */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* STEP 1: Role Fork */}
              {draft.step === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, role: "traveler" }))}
                    className={cn(
                      "text-left rounded-2xl p-5 border-2 transition-all duration-200 active:scale-95 motion-reduce:transition-none motion-reduce:transform-none min-h-[48px]",
                      draft.role === "traveler"
                        ? "border-[#0D6F73] bg-[#0D6F73]/5 dark:bg-[#0D6F73]/15 shadow-sm"
                        : "border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
                    )}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="size-11 rounded-xl bg-[#0D6F73]/15 text-[#0D6F73] flex items-center justify-center">
                        <Compass className="size-6" />
                      </div>
                      {draft.role === "traveler" && (
                        <span className="size-6 rounded-full bg-[#0D6F73] text-white flex items-center justify-center">
                          <Check className="size-4" />
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold">I&apos;m a Traveler</h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      Discover authentic tours, connect with local guides, and track your trip savings.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, role: "host" }))}
                    className={cn(
                      "text-left rounded-2xl p-5 border-2 transition-all duration-200 active:scale-95 motion-reduce:transition-none motion-reduce:transform-none min-h-[48px]",
                      draft.role === "host"
                        ? "border-[#0D6F73] bg-[#0D6F73]/5 dark:bg-[#0D6F73]/15 shadow-sm"
                        : "border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
                    )}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="size-11 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                        <UserCheck className="size-6" />
                      </div>
                      {draft.role === "host" && (
                        <span className="size-6 rounded-full bg-[#0D6F73] text-white flex items-center justify-center">
                          <Check className="size-4" />
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold">I&apos;m a Host / Guide</h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      Host virtual or physical tours, share local expertise, and earn via M-Pesa.
                    </p>
                  </button>
                </div>
              )}

              {/* STEP 2: Basics */}
              {draft.step === 2 && (
                <div className="space-y-5">
                  {/* Avatar Upload */}
                  <div className="flex items-center gap-4">
                    <div className="relative size-20 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0">
                      {draft.avatarUrl ? (
                        <img
                          src={draft.avatarUrl}
                          alt="Avatar preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-xl font-bold text-[#0D6F73]">{initials}</span>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingAvatar}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-4 min-h-[48px] text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200 active:scale-95 motion-reduce:transition-none"
                      >
                        {uploadingAvatar ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Camera className="size-4" />
                        )}
                        <span>{uploadingAvatar ? "Uploading..." : "Upload Photo (Optional)"}</span>
                      </button>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        JPG or PNG up to 5MB.
                      </p>
                    </div>
                  </div>

                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label htmlFor="full-name" className="text-sm font-semibold">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="full-name"
                      type="text"
                      value={draft.fullName}
                      onChange={(e) => setDraft((prev) => ({ ...prev, fullName: e.target.value }))}
                      placeholder="e.g. Amina Wanjiku"
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950 px-4 min-h-[48px] text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6F73]"
                    />
                  </div>

                  {/* Country Code + Phone */}
                  <div className="space-y-1.5">
                    <label htmlFor="phone-input" className="text-sm font-semibold">
                      Phone Number{" "}
                      {draft.role === "host" ? (
                        <span className="text-red-500">* (Required for Hosts)</span>
                      ) : (
                        <span className="text-slate-400 font-normal">(Optional)</span>
                      )}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <select
                        aria-label="Country code"
                        value={draft.countryCode}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, countryCode: e.target.value }))
                        }
                        className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950 px-3 min-h-[48px] text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6F73]"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        id="phone-input"
                        type="tel"
                        value={draft.phone}
                        onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
                        placeholder="712 345 678"
                        className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950 px-4 min-h-[48px] text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6F73]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3 (Traveler): Preferences */}
              {draft.step === 3 && draft.role === "traveler" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold mb-2.5">Travel Interests</h3>
                    <div className="flex flex-wrap gap-2">
                      {INTEREST_OPTIONS.map((interest) => {
                        const selected = draft.travelInterests.includes(interest)
                        return (
                          <button
                            key={interest}
                            type="button"
                            onClick={() => toggleInterest(interest)}
                            className={cn(
                              "rounded-full px-4 min-h-[48px] text-sm font-medium border transition-all duration-200 active:scale-95 motion-reduce:transition-none",
                              selected
                                ? "bg-[#0D6F73] text-white border-[#0D6F73]"
                                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 hover:border-[#0D6F73]/50"
                            )}
                          >
                            {interest}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold mb-2.5">Budget Style</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {BUDGET_OPTIONS.map((b) => {
                        const selected = draft.budgetStyle === b.value
                        return (
                          <button
                            key={b.value}
                            type="button"
                            onClick={() => setDraft((prev) => ({ ...prev, budgetStyle: b.value }))}
                            className={cn(
                              "rounded-2xl p-3.5 text-left border transition-all duration-200 active:scale-95 min-h-[48px] motion-reduce:transition-none",
                              selected
                                ? "border-[#0D6F73] bg-[#0D6F73]/10 dark:bg-[#0D6F73]/20"
                                : "border-slate-200 dark:border-white/10 hover:border-slate-300"
                            )}
                          >
                            <div className="font-semibold text-sm">{b.value}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {b.subtitle}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold mb-2.5">How did you hear about us?</h3>
                    <div className="flex flex-wrap gap-2">
                      {REFERRAL_OPTIONS.map((source) => {
                        const selected = draft.referralSource === source
                        return (
                          <button
                            key={source}
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({ ...prev, referralSource: source }))
                            }
                            className={cn(
                              "rounded-full px-4 min-h-[48px] text-sm font-medium border transition-all duration-200 active:scale-95 motion-reduce:transition-none",
                              selected
                                ? "bg-[#0D6F73] text-white border-[#0D6F73]"
                                : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 hover:border-[#0D6F73]/50"
                            )}
                          >
                            {source}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3 (Host): Host Tier */}
              {draft.step === 3 && draft.role === "host" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, hostStatus: "local_host" }))
                      }
                      className={cn(
                        "text-left rounded-2xl p-5 border-2 transition-all duration-200 active:scale-95 min-h-[48px] motion-reduce:transition-none",
                        draft.hostStatus === "local_host"
                          ? "border-[#0D6F73] bg-[#0D6F73]/5 dark:bg-[#0D6F73]/15"
                          : "border-slate-200 dark:border-white/10"
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-base">Local Host</span>
                        {draft.hostStatus === "local_host" && (
                          <Check className="size-5 text-[#0D6F73]" />
                        )}
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        Virtual tours only. Start hosting immediately.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, hostStatus: "certified_guide" }))
                      }
                      className={cn(
                        "text-left rounded-2xl p-5 border-2 transition-all duration-200 active:scale-95 min-h-[48px] motion-reduce:transition-none",
                        draft.hostStatus === "certified_guide"
                          ? "border-[#0D6F73] bg-[#0D6F73]/5 dark:bg-[#0D6F73]/15"
                          : "border-slate-200 dark:border-white/10"
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-base flex items-center gap-1.5">
                          <Award className="size-4 text-sky-500" />
                          Certified Guide
                        </span>
                        {draft.hostStatus === "certified_guide" && (
                          <Check className="size-5 text-[#0D6F73]" />
                        )}
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        Physical + Virtual tours. Requires TRA license verification.
                      </p>
                    </button>
                  </div>

                  {draft.hostStatus === "certified_guide" && (
                    <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/50 p-4 space-y-3">
                      <label htmlFor="tra-license" className="block text-sm font-semibold">
                        TRA License Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="tra-license"
                        type="text"
                        value={draft.traLicenseNumber}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, traLicenseNumber: e.target.value }))
                        }
                        placeholder="e.g. TRA/GUIDE/12345"
                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 px-4 min-h-[48px] text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6F73]"
                      />
                      <p className="text-xs text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                        <ShieldCheck className="size-4 shrink-0" />
                        Certified Guide applications are pending admin approval before physical tours go live.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: Terms & Finish */}
              {draft.step === 4 && (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-white/10 p-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Account Type</span>
                      <span className="font-semibold capitalize">{draft.role}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Name</span>
                      <span className="font-semibold">{draft.fullName || userEmail || "—"}</span>
                    </div>
                    {draft.phone && (
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Phone</span>
                        <span className="font-semibold">
                          {draft.countryCode} {draft.phone}
                        </span>
                      </div>
                    )}
                    {draft.role === "host" && (
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Host Tier</span>
                        <span className="font-semibold">
                          {draft.hostStatus === "certified_guide" ? "Certified Guide" : "Local Host"}
                        </span>
                      </div>
                    )}
                  </div>

                  <label className="flex items-start gap-3 cursor-pointer select-none rounded-2xl border border-slate-200 dark:border-white/10 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <input
                      type="checkbox"
                      checked={draft.termsAccepted}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, termsAccepted: e.target.checked }))
                      }
                      className="mt-1 size-5 rounded border-slate-300 text-[#0D6F73] focus:ring-[#0D6F73]"
                    />
                    <span className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      I agree to the{" "}
                      <Link
                        to="/terms"
                        target="_blank"
                        className="text-[#0D6F73] underline font-semibold"
                      >
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link
                        to="/privacy"
                        target="_blank"
                        className="text-[#0D6F73] underline font-semibold"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>
                </div>
              )}

              {/* Pagination Dots + Navigation */}
              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={draft.step === 1 || submitting}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-2xl px-5 min-h-[48px] text-sm font-semibold border border-slate-200 dark:border-white/10 transition-all duration-200 active:scale-95 motion-reduce:transition-none",
                    draft.step === 1 ? "opacity-0 pointer-events-none" : "hover:bg-slate-50 dark:hover:bg-slate-800"
                  )}
                >
                  <ArrowLeft className="size-4" />
                  <span>Back</span>
                </button>

                <div className="flex items-center gap-1.5" aria-label="Step progress">
                  {[1, 2, 3, 4].map((dot) => (
                    <span
                      key={dot}
                      className={cn(
                        "h-2 rounded-full transition-all duration-300 motion-reduce:transition-none",
                        draft.step === dot
                          ? "w-6 bg-[#0D6F73]"
                          : "w-2 bg-slate-300 dark:bg-slate-700"
                      )}
                    />
                  ))}
                </div>

                {draft.step < totalSteps ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#0D6F73] hover:bg-[#0a5a5d] text-white px-6 min-h-[48px] text-sm font-semibold shadow-sm transition-all duration-200 active:scale-95 motion-reduce:transition-none"
                  >
                    <span>Continue</span>
                    <ArrowRight className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleComplete}
                    disabled={!draft.termsAccepted || submitting}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#0D6F73] hover:bg-[#0a5a5d] disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 min-h-[48px] text-sm font-semibold shadow-sm transition-all duration-200 active:scale-95 motion-reduce:transition-none"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        <span>Finishing...</span>
                      </>
                    ) : (
                      <>
                        <span>Finish Setup</span>
                        <Check className="size-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
