import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"

const COUNTRY_CODES = [
  { code: "+254", label: "Kenya (+254)" },
  { code: "+1", label: "USA / Canada (+1)" },
  { code: "+44", label: "UK (+44)" },
  { code: "+27", label: "South Africa (+27)" },
  { code: "+255", label: "Tanzania (+255)" },
  { code: "+256", label: "Uganda (+256)" },
  { code: "+971", label: "UAE (+971)" },
]

const REFERRAL_SOURCES = [
  "TikTok",
  "Instagram",
  "WhatsApp",
  "Friend",
  "Google",
  "Other",
] as const

const BUDGET_STYLES = [
  { id: "Budget", label: "Budget/Backpacker", description: "Under KES 15,000 per tour" },
  { id: "Moderate", label: "Moderate", description: "Balanced local & curated experiences" },
  { id: "Luxury", label: "Luxury", description: "Private, premium & bespoke tours" },
] as const

export default function Onboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [countryCode, setCountryCode] = useState("+254")
  const [phone, setPhone] = useState("")
  const [referralSource, setReferralSource] = useState<string>("TikTok")
  const [budgetStyle, setBudgetStyle] = useState<string>("Moderate")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) navigate("/auth", { replace: true })
    })
  }, [navigate])

  const handleComplete = async () => {
    setSaving(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        toast.error("Please sign in to continue.")
        return
      }

      const cleanPhone = phone.trim().replace(/^0+/, "")
      const fullPhone = cleanPhone ? `${countryCode}${cleanPhone}` : null

      const { error } = await supabase
        .from("profiles")
        .update({
          phone: fullPhone,
          referral_source: referralSource,
          budget_style: budgetStyle,
          onboarding_completed: true,
        } as any)
        .eq("id", user.id)

      if (error) throw error

      localStorage.setItem("user_country_code", countryCode)
      localStorage.setItem("onboarding_completed", "true")
      toast.success("Preferences saved!")
      navigate("/dashboard", { replace: true })
    } catch (err: any) {
      console.error("[Onboarding] Save failed:", err)
      toast.error(err?.message || "Failed to save onboarding preferences.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 px-4 py-12 flex items-center justify-center">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Step {step} of 3</span>
          <span className="text-[#0D6F73] font-bold">{Math.round((step / 3) * 100)}%</span>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                Your Phone Number
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Used for booking updates and M-Pesa checkout.
              </p>
            </div>
            <div className="flex gap-2">
              <select
                aria-label="Country Code"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="712 345 678"
                className="flex-1 h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                How did you hear about us?
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Select where you discovered AusaGuide.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {REFERRAL_SOURCES.map((source) => {
                const selected = referralSource === source
                return (
                  <button
                    key={source}
                    type="button"
                    onClick={() => setReferralSource(source)}
                    className={cn(
                      "min-h-[48px] px-5 rounded-full text-sm font-bold transition-all active:scale-95 cursor-pointer border",
                      selected
                        ? "bg-[#0D6F73] text-white border-[#0D6F73]"
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-[#0D6F73]/50"
                    )}
                  >
                    {source}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                What is your travel budget style?
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                We&apos;ll tailor tour recommendations to your budget.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {BUDGET_STYLES.map((opt) => {
                const selected = budgetStyle === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBudgetStyle(opt.id)}
                    className={cn(
                      "min-h-[48px] p-4 rounded-2xl text-left transition-all active:scale-95 cursor-pointer border flex items-center justify-between",
                      selected
                        ? "bg-[#0D6F73]/10 border-2 border-[#0D6F73]"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                    )}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{opt.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{opt.description}</p>
                    </div>
                    {selected && <CheckCircle2 className="size-5 text-[#0D6F73] shrink-0" />}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={step === 1 || saving}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="min-h-[48px] px-6 rounded-full border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 disabled:opacity-40 active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            Back
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(3, s + 1))}
              className="min-h-[48px] px-8 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold inline-flex items-center gap-2 active:scale-95 transition-transform cursor-pointer"
            >
              Continue
              <ArrowRight className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleComplete}
              className="min-h-[48px] px-8 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60 active:scale-95 transition-transform cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Finish Setup
                  <CheckCircle2 className="size-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
