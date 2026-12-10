import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import {
  Backpack,
  Camera,
  CheckCircle,
  Compass,
  Globe,
  Map,
  Plane,
  Sparkles,
  UserCheck,
  Utensils,
  Wallet,
  CalendarDays,
  ArrowLeft,
  ArrowRight,
  Loader2,
  BadgeCheck,
  ShieldCheck,
} from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"

type Role = "traveler" | "host"

interface OptionCard {
  id: string
  title: string
  description: string
  icon: React.ElementType
}

const TOTAL_STEPS = 6

const ROLE_OPTIONS: OptionCard[] = [
  {
    id: "traveler",
    title: "I'm a Traveler",
    description: "Discover live local experiences, book vetted guides, and explore Kenya.",
    icon: Plane,
  },
  {
    id: "host",
    title: "I'm a Local Host",
    description: "Share your city or culture via virtual previews and in-person tours.",
    icon: Compass,
  },
]

const TRAVELER_STYLE_OPTIONS: OptionCard[] = [
  {
    id: "backpacker",
    title: "Backpacker",
    description: "Authentic street spots, matatus, and budget-friendly adventures.",
    icon: Backpack,
  },
  {
    id: "explorer",
    title: "Culture Explorer",
    description: "Deep dives into local history, markets, and community stories.",
    icon: Map,
  },
  {
    id: "creator",
    title: "Visual Storyteller",
    description: "Scenic viewpoints, wildlife photography, and hidden gems.",
    icon: Camera,
  },
  {
    id: "luxury",
    title: "Comfort Seeker",
    description: "Curated private tours, coastal retreats, and seamless logistics.",
    icon: Plane,
  },
]

const INTEREST_OPTIONS: OptionCard[] = [
  { id: "nature", title: "Nature & Wildlife", description: "Parks, safaris, and trails.", icon: Compass },
  { id: "food", title: "Food & Markets", description: "Street food & local kitchens.", icon: Utensils },
  { id: "culture", title: "Culture & Heritage", description: "Museums, art, and towns.", icon: Globe },
  { id: "city", title: "City Walks", description: "Neighborhoods & nightlife.", icon: Map },
]

const BUDGET_OPTIONS: OptionCard[] = [
  { id: "Budget", title: "Strict Budget", description: "Under KSh 3,500 per day", icon: Wallet },
  { id: "Moderate", title: "Balanced", description: "KSh 3,500 – 8,000 per day", icon: Sparkles },
  { id: "Splurge", title: "Worth the Splurge", description: "KSh 8,000+ private experiences", icon: CheckCircle },
]

const PACE_OPTIONS: OptionCard[] = [
  { id: "weekends", title: "Weekend Escapes", description: "Short 2–3 day bursts.", icon: CalendarDays },
  { id: "flexible", title: "Flexible Explorer", description: "Mix of virtual & in-person.", icon: Globe },
  { id: "full_trip", title: "Full Itinerary", description: "Multi-day planned journeys.", icon: Map },
]

export default function Onboarding() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const becomeHost = searchParams.get("become-host") === "true"

  const [step, setStep] = useState(becomeHost ? 2 : 1)
  const [role, setRole] = useState<Role>(becomeHost ? "host" : "traveler")
  const [hostTier, setHostTier] = useState<"local_host" | "certified_guide">("local_host")
  const [traLicenseNumber, setTraLicenseNumber] = useState("")
  const [travelerStyle, setTravelerStyle] = useState("explorer")
  const [interests, setInterests] = useState<string[]>(["culture", "food"])
  const [budgetStyle, setBudgetStyle] = useState("Moderate")
  const [pace, setPace] = useState("flexible")
  const [fullName, setFullName] = useState("")
  const [_phone, setPhone] = useState("")
  const [saving, setSaving] = useState(false)

  const [checkingGuard, setCheckingGuard] = useState(true)

  useEffect(() => {
    let active = true

    async function checkOnboardingStatus() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          if (active) setCheckingGuard(false)
          return
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("role, onboarding_completed, full_name, phone")
          .eq("id", user.id)
          .maybeSingle()

        if (!active) return

        if (profile?.onboarding_completed === true || Boolean(profile?.role)) {
          const targetRole = profile?.role || localStorage.getItem("user_role")
          navigate(
            targetRole === "admin"
              ? "/admin2"
              : targetRole === "host"
              ? "/host/dashboard"
              : "/dashboard",
            { replace: true }
          )
          return
        }

        if (profile?.role === "host" || profile?.role === "traveler") {
          setRole(profile.role)
        }
        const metaName = profile?.full_name || user.user_metadata?.full_name || ""
        if (metaName) setFullName(metaName)
        const metaPhone = profile?.phone || user.phone || user.user_metadata?.phone || ""
        if (metaPhone) setPhone(metaPhone)
      } catch (err) {
        console.error("Onboarding guard check error:", err)
      } finally {
        if (active) setCheckingGuard(false)
      }
    }

    checkOnboardingStatus()
    return () => {
      active = false
    }
  }, [navigate])

  const toggleInterest = (id: string) => {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleComplete = async () => {
    setSaving(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (role === "host" && hostTier === "certified_guide" && !traLicenseNumber.trim()) {
        toast.error("Please enter your TRA License Number to apply as a Certified Guide.")
        setSaving(false)
        return
      }

      if (!user) {
        toast.error("Please sign in to complete onboarding.")
        return
      }

      let effectiveRole: string = role
      let updatePayload: Record<string, unknown>

      if (role === "host") {
        effectiveRole = "host"
        updatePayload = {
          role: "host",
          onboarding_completed: true,
          traveler_onboarding_completed: true,
          ...(hostTier ? { host_status: "local_host" } : {}),
          tra_license_number:
            hostTier === "certified_guide" && traLicenseNumber.trim()
              ? traLicenseNumber.trim()
              : null,
        }
      } else {
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle()

        effectiveRole = existingProfile?.role || "traveler"
        updatePayload = {
          role: effectiveRole,
          onboarding_completed: true,
          traveler_onboarding_completed: true,
          ...(traLicenseNumber.trim()
            ? { tra_license_number: traLicenseNumber.trim() }
            : {}),
        }
      }

      try {
        const { error } = await supabase
          .from("profiles")
          .update(updatePayload as any)
          .eq("id", user.id)

        if (error) {
          console.error("Profiles update error:", error)
          toast.error(error.message)
          return
        }
      } catch (updateErr: any) {
        console.error("Profiles update error:", updateErr)
        toast.error(updateErr?.message || "Failed to save onboarding preferences.")
        return
      }

      localStorage.setItem("user_id", user.id)
      localStorage.setItem("user_role", effectiveRole)
      localStorage.setItem("onboarding_completed", "true")
      if (fullName.trim()) localStorage.setItem("user_name", fullName.trim())

      toast.success("Welcome to Ausaguide! Your profile is ready.")
      window.location.href = effectiveRole === "host" ? "/host/dashboard" : "/dashboard"
    } catch (err: any) {
      console.error("Onboarding save failed:", err)
      toast.error(err?.message || "Failed to save onboarding preferences.")
    } finally {
      setSaving(false)
    }
  }

  const handleSkipOnboarding = async () => {
    setSaving(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { error } = await supabase
          .from("profiles")
          .update({
            onboarding_completed: true,
            traveler_onboarding_completed: true,
          })
          .eq("id", user.id)

        if (error) {
          console.warn("Skip onboarding DB update warning:", error)
        }
        localStorage.setItem("user_id", user.id)
      }

      if (!localStorage.getItem("user_role")) {
        localStorage.setItem("user_role", "traveler")
      }
      localStorage.setItem("onboarding_completed", "true")
      window.location.href = "/dashboard"
    } catch (err) {
      console.error("Skip onboarding error:", err)
      localStorage.setItem("onboarding_completed", "true")
      window.location.href = "/dashboard"
    } finally {
      setSaving(false)
    }
  }

  const isHostTierStep = role === "host" && step === 2
  const displayTotalSteps = role === "host" ? 2 : TOTAL_STEPS

  const stepMeta = isHostTierStep
    ? {
        title: "What kind of Host are you?",
        subtitle: "Choose how you want to host experiences on AusaGuide.",
      }
    : [
        {
          title: "How will you use Ausaguide?",
          subtitle: "Choose your primary workspace. You can always explore experiences either way.",
        },
        {
          title: "What kind of traveler are you?",
          subtitle: "We tailor tour recommendations and community feeds to your travel style.",
        },
        {
          title: "Pick your favorite experiences",
          subtitle: "Select one or more categories you enjoy most.",
        },
        {
          title: "What is your typical trip budget?",
          subtitle: "Helps us highlight tours and budget breakdowns that match your plans.",
        },
        {
          title: "How do you like to pace your trips?",
          subtitle: "Let us know when you usually travel or join live virtual tours.",
        },
        {
          title: "Confirm your profile details",
          subtitle: "Add your display name to finish setting up your account.",
        },
      ][step - 1]

  if (checkingGuard) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <Loader2 className="size-8 text-[#0D6F73] animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] px-4 py-12 sm:py-16 flex items-center justify-center">
      <div className="w-full max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 space-y-8">
        {/* Top Progress Bar */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>
              Step {step} of {displayTotalSteps}
            </span>
            <div className="flex items-center gap-3">
              <span className="text-[#0D6F73] font-bold">
                {Math.round((step / displayTotalSteps) * 100)}% complete
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={handleSkipOnboarding}
                className="text-xs font-semibold text-slate-400 hover:text-slate-700 underline underline-offset-2 cursor-pointer transition-colors"
              >
                Skip for now
              </button>
            </div>
          </div>

          <div
            className={cn("grid gap-2", role === "host" ? "grid-cols-2" : "grid-cols-6")}
            aria-label={`Step ${step} of ${displayTotalSteps}`}
          >
            {Array.from({ length: displayTotalSteps }).map((_, idx) => (
              <div
                key={idx}
                className={cn(
                  "h-1.5 rounded-full transition-colors duration-300",
                  idx < step ? "bg-[#0D6F73]" : "bg-slate-200"
                )}
              />
            ))}
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {stepMeta.title}
          </h1>
          <p className="text-sm text-slate-500">{stepMeta.subtitle}</p>
        </div>

        {/* Step Content */}
        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ROLE_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const selected = role === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const nextRole = opt.id as Role
                    setRole(nextRole)
                    if (nextRole === "host") {
                      setStep(2)
                    }
                  }}
                  className={cn(
                    "relative p-6 rounded-2xl flex flex-col items-center gap-3 text-center cursor-pointer transition-all",
                    selected
                      ? "bg-[#0D6F73]/5 border-2 border-[#0D6F73]"
                      : "bg-white border border-slate-200 hover:border-slate-300"
                  )}
                >
                  {selected && (
                    <CheckCircle className="size-5 text-[#0D6F73] absolute top-4 right-4" />
                  )}
                  <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
                    <Icon className="size-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold text-slate-900">{opt.title}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{opt.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {isHostTierStep && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setHostTier("local_host")}
                className={cn(
                  "relative p-6 rounded-2xl flex flex-col items-center gap-3 text-center cursor-pointer transition-all",
                  hostTier === "local_host"
                    ? "bg-[#0D6F73]/5 border-2 border-[#0D6F73]"
                    : "bg-white border border-slate-200 hover:border-slate-300"
                )}
              >
                <span className="absolute top-4 right-4 size-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center">
                  <BadgeCheck className="size-4 text-slate-400" />
                </span>
                <div className="size-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center">
                  <Compass className="size-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-slate-900">Local Host</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Virtual tours only. Start immediately.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setHostTier("certified_guide")}
                className={cn(
                  "relative p-6 rounded-2xl flex flex-col items-center gap-3 text-center cursor-pointer transition-all",
                  hostTier === "certified_guide"
                    ? "bg-blue-500/5 border-2 border-blue-500"
                    : "bg-white border border-slate-200 hover:border-slate-300"
                )}
              >
                <span className="absolute top-4 right-4 size-6 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
                  <BadgeCheck className="size-4 text-blue-500" />
                </span>
                <div className="size-12 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <ShieldCheck className="size-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-slate-900">Certified Guide</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Physical tours. Requires TRA verification.
                  </p>
                </div>
              </button>
            </div>

            {hostTier === "certified_guide" && (
              <div className="space-y-2 p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80">
                <label
                  htmlFor="tra-license-number"
                  className="block text-xs font-semibold text-slate-700 uppercase tracking-wide"
                >
                  TRA License Number
                </label>
                <input
                  id="tra-license-number"
                  type="text"
                  value={traLicenseNumber}
                  onChange={(e) => setTraLicenseNumber(e.target.value)}
                  placeholder="e.g. TRA-KG-12345"
                  className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
                <p className="text-[11px] text-slate-500">
                  You&apos;ll start with Local Host access while our admin team verifies your TRA license.
                </p>
              </div>
            )}
          </div>
        )}

        {!isHostTierStep && step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TRAVELER_STYLE_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const selected = travelerStyle === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTravelerStyle(opt.id)}
                  className={cn(
                    "relative p-6 rounded-2xl flex flex-col items-center gap-3 text-center cursor-pointer transition-all",
                    selected
                      ? "bg-[#0D6F73]/5 border-2 border-[#0D6F73]"
                      : "bg-white border border-slate-200 hover:border-slate-300"
                  )}
                >
                  {selected && (
                    <CheckCircle className="size-5 text-[#0D6F73] absolute top-4 right-4" />
                  )}
                  <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
                    <Icon className="size-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold text-slate-900">{opt.title}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{opt.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {INTEREST_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const selected = interests.includes(opt.id)
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleInterest(opt.id)}
                  className={cn(
                    "relative p-6 rounded-2xl flex flex-col items-center gap-3 text-center cursor-pointer transition-all",
                    selected
                      ? "bg-[#0D6F73]/5 border-2 border-[#0D6F73]"
                      : "bg-white border border-slate-200 hover:border-slate-300"
                  )}
                >
                  {selected && (
                    <CheckCircle className="size-5 text-[#0D6F73] absolute top-4 right-4" />
                  )}
                  <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
                    <Icon className="size-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold text-slate-900">{opt.title}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{opt.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {step === 4 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {BUDGET_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const selected = budgetStyle === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBudgetStyle(opt.id)}
                  className={cn(
                    "relative p-6 rounded-2xl flex flex-col items-center gap-3 text-center cursor-pointer transition-all",
                    selected
                      ? "bg-[#0D6F73]/5 border-2 border-[#0D6F73]"
                      : "bg-white border border-slate-200 hover:border-slate-300"
                  )}
                >
                  {selected && (
                    <CheckCircle className="size-5 text-[#0D6F73] absolute top-4 right-4" />
                  )}
                  <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
                    <Icon className="size-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold text-slate-900">{opt.title}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{opt.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {step === 5 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {PACE_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const selected = pace === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPace(opt.id)}
                  className={cn(
                    "relative p-6 rounded-2xl flex flex-col items-center gap-3 text-center cursor-pointer transition-all",
                    selected
                      ? "bg-[#0D6F73]/5 border-2 border-[#0D6F73]"
                      : "bg-white border border-slate-200 hover:border-slate-300"
                  )}
                >
                  {selected && (
                    <CheckCircle className="size-5 text-[#0D6F73] absolute top-4 right-4" />
                  )}
                  <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
                    <Icon className="size-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-bold text-slate-900">{opt.title}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{opt.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-slate-200/80 flex items-center gap-4">
              <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center shrink-0">
                <UserCheck className="size-6" />
              </div>
              <div className="text-sm">
                <p className="font-bold text-slate-900 capitalize">
                  {role} Account • {budgetStyle} Budget
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Style: {travelerStyle} • {interests.length} interests selected
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="onboarding-name"
                className="block text-xs font-semibold text-slate-500 uppercase tracking-wide"
              >
                Full Name
              </label>
              <input
                id="onboarding-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Sarah Wanjiku"
                className="w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>
          </div>
        )}

        {/* Bottom Navigation */}
        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100">
          <button
            type="button"
            disabled={step === 1 || saving}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-900 min-h-[48px] px-6 rounded-full font-bold text-sm inline-flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ArrowLeft className="size-4" />
            <span>Back</span>
          </button>

          {step < displayTotalSteps ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(displayTotalSteps, s + 1))}
              className="bg-[#0D6F73] hover:bg-[#095457] text-white min-h-[48px] px-8 rounded-full font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <span>Continue</span>
              <ArrowRight className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleComplete}
              className="bg-[#0D6F73] hover:bg-[#095457] text-white min-h-[48px] px-8 rounded-full font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer transition-colors"
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <span>Finish Setup</span>
                  <CheckCircle className="size-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
