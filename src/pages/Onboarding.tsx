import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { formatMpesaPhone } from "@/lib/utils"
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

  const [step, setStep] = useState(1)
  const [role, setRole] = useState<Role>(becomeHost ? "host" : "traveler")
  const [travelerStyle, setTravelerStyle] = useState("explorer")
  const [interests, setInterests] = useState<string[]>(["culture", "food"])
  const [budgetStyle, setBudgetStyle] = useState("Moderate")
  const [pace, setPace] = useState("flexible")
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")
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
          .select("role, onboarding_completed, full_name, phone, travel_interests")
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
        if (Array.isArray((profile as any)?.travel_interests) && (profile as any).travel_interests.length > 0) {
          setInterests((profile as any).travel_interests)
        }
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

      let effectiveRole: string = role

      if (user) {
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("role, phone")
          .eq("id", user.id)
          .maybeSingle()

        effectiveRole = existingProfile?.role || "traveler"

        const updates: Record<string, unknown> = {
          travel_interests: interests,
          best_travel_days: pace,
          onboarding_completed: true,
          traveler_onboarding_completed: true,
        }

        const resolvedPhone = phone.trim() || existingProfile?.phone || ""
        if (resolvedPhone) {
          const formattedPhone = formatMpesaPhone(resolvedPhone)
          if (formattedPhone) updates.phone = formattedPhone
        }

        if (fullName.trim()) {
          const nfkcName = fullName.normalize("NFKC").trim()
          const normalizedName = nfkcName.replace(/[^\x00-\x7F]/g, "").trim()
          if (!normalizedName || normalizedName !== nfkcName) {
            toast.error("Please use standard English letters for your name.")
            setSaving(false)
            return
          }
          updates.full_name = normalizedName
        }

        const { error } = await supabase
          .from("profiles")
          .update(updates)
          .eq("id", user.id)

        if (error) throw error

        localStorage.setItem("user_id", user.id)
        localStorage.setItem("user_role", effectiveRole)
        localStorage.setItem("onboarding_completed", "true")
        if (fullName.trim()) localStorage.setItem("user_name", fullName.trim())
      }

      toast.success("Welcome to Ausaguide! Your profile is ready.")
      window.location.href = effectiveRole === "host" ? "/host/dashboard" : "/dashboard"
    } catch (err: any) {
      console.error("Onboarding save failed:", err)
      toast.error(err?.message || "Failed to save onboarding preferences.")
    } finally {
      setSaving(false)
    }
  }

  const stepMeta = [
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
              Step {step} of {TOTAL_STEPS}
            </span>
            <span className="text-[#0D6F73] font-bold">
              {Math.round((step / TOTAL_STEPS) * 100)}% complete
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2" aria-label={`Step ${step} of ${TOTAL_STEPS}`}>
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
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
                  onClick={() => setRole(opt.id as Role)}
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

        {step === 2 && (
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

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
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
