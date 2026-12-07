import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { CheckCircle2, ArrowRight, ArrowLeft, Sparkles, Loader2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { formatMpesaPhone } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

const INTEREST_OPTIONS = [
  { id: "Safari", label: "Safari & Wildlife" },
  { id: "Beach", label: "Beach & Coastal" },
  { id: "Culture", label: "Culture & History" },
  { id: "Food", label: "Food & Markets" },
]

export default function TravelerOnboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)

  // Step 1: Profile Info
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")

  // Step 2: Travel Interests
  const [interests, setInterests] = useState<string[]>([])

  // Step 3: Travel Preferences
  const [bestDays, setBestDays] = useState("Weekends")
  const [budgetStyle, setBudgetStyle] = useState("Moderate")

  useEffect(() => {
    async function loadExisting() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        navigate("/auth", { replace: true })
        return
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, phone, travel_interests, best_travel_days, traveler_onboarding_completed")
        .eq("id", session.user.id)
        .maybeSingle()

      if (profile?.traveler_onboarding_completed) {
        navigate("/dashboard", { replace: true })
        return
      }
      const metaName = profile?.full_name || session.user.user_metadata?.full_name || ""
      if (metaName) setFullName(metaName)
      const metaPhone = profile?.phone || session.user.phone || session.user.user_metadata?.phone || ""
      if (metaPhone) setPhone(metaPhone)
      if (Array.isArray(profile?.travel_interests)) setInterests(profile.travel_interests)
      if (profile?.best_travel_days) setBestDays(profile.best_travel_days)
    }
    loadExisting()
  }, [navigate])

  const toggleInterest = (id: string) => {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleNext = () => {
    if (step === 1 && !fullName.trim()) {
      toast.error("Please enter your full name.")
      return
    }
    if (step === 2 && interests.length === 0) {
      toast.error("Please select at least one travel interest.")
      return
    }
    setStep((s) => Math.min(4, s + 1))
  }

  const handleComplete = async () => {
    setSaving(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        navigate("/auth", { replace: true })
        return
      }

      const formattedPhone = phone.trim() ? formatMpesaPhone(phone) : null

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: formattedPhone,
          travel_interests: interests,
          best_travel_days: bestDays,
          traveler_onboarding_completed: true,
        } as any)
        .eq("id", session.user.id)

      if (error) throw error

      localStorage.setItem("user_name", fullName.trim())
      toast.success("Welcome to AusaGuide! Your travel profile is ready.")
      navigate("/dashboard", { replace: true })
    } catch (err: any) {
      console.error("[TravelerOnboarding] save error:", err)
      toast.error(err?.message || "Failed to save onboarding details.")
    } finally {
      setSaving(false)
    }
  }

  const progressPct = (step / 4) * 100

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl space-y-6">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Traveler Setup · Step {step} of 4</span>
            <span className="text-[#0D6F73]">{Math.round(progressPct)}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0D6F73] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Clean White Card */}
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-[0_10px_30px_-10px_rgba(13,111,115,0.10)] p-6 sm:p-8 space-y-6">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900">
                  Tell us about yourself
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Let&apos;s personalize your AusaGuide traveler profile.
                </p>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="onb-name" className="text-xs font-bold text-slate-700">
                    Full Name
                  </Label>
                  <Input
                    id="onb-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Amina Mohamed"
                    className="rounded-2xl bg-[#FAF9F6] border-slate-200 h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="onb-phone" className="text-xs font-bold text-slate-700">
                    Phone Number
                  </Label>
                  <Input
                    id="onb-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0712 345 678"
                    className="rounded-2xl bg-[#FAF9F6] border-slate-200 h-11"
                  />
                  <p className="text-[11px] text-slate-500">
                    Enter your M-Pesa number (e.g., 0712345678). We will automatically format it.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900">
                  What are your travel interests?
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Select one or more experiences you love exploring.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {INTEREST_OPTIONS.map((opt) => {
                  const selected = interests.includes(opt.id)
                  return (
                    <label
                      key={opt.id}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border p-4 cursor-pointer transition-all",
                        selected
                          ? "border-[#0D6F73] bg-[#0D6F73]/8 text-[#0D6F73]"
                          : "border-slate-200 bg-[#FAF9F6] text-slate-700 hover:border-[#0D6F73]/40"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleInterest(opt.id)}
                        className="accent-[#0D6F73] size-4 rounded"
                      />
                      <span className="text-sm font-bold">{opt.label}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900">
                  Your travel preferences
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  We use this to recommend the perfect tours and budgets for you.
                </p>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="onb-days" className="text-xs font-bold text-slate-700">
                    Best days to travel
                  </Label>
                  <select
                    id="onb-days"
                    value={bestDays}
                    onChange={(e) => setBestDays(e.target.value)}
                    className="w-full h-11 rounded-2xl border border-slate-200 bg-[#FAF9F6] px-4 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                  >
                    <option value="Weekends">Weekends</option>
                    <option value="Weekdays">Weekdays</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="onb-budget" className="text-xs font-bold text-slate-700">
                    Budget Style
                  </Label>
                  <select
                    id="onb-budget"
                    value={budgetStyle}
                    onChange={(e) => setBudgetStyle(e.target.value)}
                    className="w-full h-11 rounded-2xl border border-slate-200 bg-[#FAF9F6] px-4 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                  >
                    <option value="Strict">Strict</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Splurge">Splurge</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="text-center space-y-4 py-4">
              <div className="mx-auto size-16 rounded-3xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
                <Sparkles className="size-8" />
              </div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">
                You&apos;re all set, {fullName.split(" ")[0] || "Explorer"}!
              </h1>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                Your interests ({interests.join(", ") || "All"}) and {bestDays.toLowerCase()} travel schedule are saved.
              </p>
              <div className="pt-2">
                <Button
                  type="button"
                  onClick={handleComplete}
                  disabled={saving}
                  className="rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold px-8 h-12 shadow-md"
                >
                  {saving ? (
                    <>
                      <Loader2 className="size-4 mr-2 animate-spin" />
                      Completing Setup...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-4 mr-2" />
                      Complete Setup
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            {step > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="rounded-full border-slate-200 text-slate-700"
              >
                <ArrowLeft className="size-4 mr-1.5" />
                Back
              </Button>
            ) : (
              <div />
            )}

            {step < 4 && (
              <Button
                type="button"
                onClick={handleNext}
                className="rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold px-6"
              >
                Continue
                <ArrowRight className="size-4 ml-1.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
