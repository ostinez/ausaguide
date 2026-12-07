import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { formatMpesaPhone } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function HostOnboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [saving, setSaving] = useState(false)

  // Step 1: Host Bio & Location
  const [bio, setBio] = useState("")
  const [location, setLocation] = useState("Nairobi, Kenya")

  // Step 2: M-Pesa Payout & Business Name
  const [mpesaPhone, setMpesaPhone] = useState("")
  const [businessName, setBusinessName] = useState("")

  useEffect(() => {
    async function loadExisting() {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.user) {
        navigate("/auth", { replace: true })
        return
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("bio, location, mpesa_phone, phone, business_name, onboarding_completed, role")
        .eq("id", session.user.id)
        .maybeSingle()

      if (profile?.role === "host" && profile?.onboarding_completed) {
        navigate("/host/dashboard", { replace: true })
        return
      }
      if (profile?.bio) setBio(profile.bio)
      if (profile?.location) setLocation(profile.location)
      if (profile?.mpesa_phone || profile?.phone) {
        setMpesaPhone(profile.mpesa_phone || profile.phone || "")
      }
      if ((profile as any)?.business_name) setBusinessName((profile as any).business_name)
    }
    loadExisting()
  }, [navigate])

  const handleNext = () => {
    if (step === 1) {
      if (!bio.trim() || !location.trim()) {
        toast.error("Please enter your host bio and location.")
        return
      }
      setStep(2)
      return
    }
    if (step === 2) {
      if (!mpesaPhone.trim()) {
        toast.error("Please enter your M-Pesa payout phone number.")
        return
      }
      setStep(3)
    }
  }

  const handleComplete = async () => {
    setSaving(true)
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.user) {
        navigate("/auth", { replace: true })
        return
      }

      const formattedPhone = formatMpesaPhone(mpesaPhone)
      if (formattedPhone.length < 12) {
        toast.error("Please enter a valid M-Pesa phone number (e.g., 0712345678).")
        setSaving(false)
        return
      }
      const { error } = await supabase
        .from("profiles")
        .update({
          bio: bio.trim(),
          location: location.trim(),
          mpesa_phone: formattedPhone,
          phone: formattedPhone,
          business_name: businessName.trim() || null,
          onboarding_completed: true,
        } as any)
        .eq("id", session.user.id)

      if (error) throw error

      localStorage.setItem("user_role", "host")
      toast.success("You're officially a Host on AusaGuide!")
      navigate("/host/dashboard", { replace: true })
    } catch (err: any) {
      console.error("[HostOnboarding] save error:", err)
      toast.error(err?.message || "Failed to save host profile.")
    } finally {
      setSaving(false)
    }
  }

  const progressPct = (step / 3) * 100

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl space-y-6">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>Host Setup · Step {step} of 3</span>
            <span className="text-[#0D6F73] dark:text-teal-400">{Math.round(progressPct)}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0D6F73] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 space-y-6">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                  Tell travelers about yourself
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Share your local story and where you guide experiences.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="host-location" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Location
                  </Label>
                  <Input
                    id="host-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Nairobi, Kenya"
                    className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="host-bio" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Host Bio
                  </Label>
                  <textarea
                    id="host-bio"
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="What makes your tours unforgettable?"
                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                  M-Pesa Payout Details
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Enter the M-Pesa number where you&rsquo;ll receive your 80% tour payouts.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="host-mpesa" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    M-Pesa Phone Number
                  </Label>
                  <Input
                    id="host-mpesa"
                    type="tel"
                    value={mpesaPhone}
                    onChange={(e) => setMpesaPhone(e.target.value)}
                    placeholder="0712 345 678"
                    className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Enter your M-Pesa number (e.g., 0712345678). We will automatically format it.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="host-business" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Business / Brand Name (Optional)
                  </Label>
                  <Input
                    id="host-business"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Nairobi Street Walks"
                    className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="text-center space-y-5 py-4">
              <div className="size-16 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                <Sparkles className="size-7" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                  You&rsquo;re ready to host!
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Your past traveler bookings are safely preserved, and your Host workspace is ready.
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 p-4 text-left text-xs space-y-1.5">
                <p><strong className="text-slate-900 dark:text-white">Location:</strong> <span className="text-slate-600 dark:text-slate-300">{location}</span></p>
                <p><strong className="text-slate-900 dark:text-white">M-Pesa Payout:</strong> <span className="text-slate-600 dark:text-slate-300">{mpesaPhone}</span></p>
                {businessName && (
                  <p><strong className="text-slate-900 dark:text-white">Brand:</strong> <span className="text-slate-600 dark:text-slate-300">{businessName}</span></p>
                )}
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2">
            {step > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                disabled={saving}
                className="min-h-[48px] rounded-full px-6 text-xs font-bold"
              >
                <ArrowLeft className="size-4 mr-1.5" />
                Back
              </Button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <Button
                type="button"
                onClick={handleNext}
                className="min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white px-7 text-xs font-bold"
              >
                Continue
                <ArrowRight className="size-4 ml-1.5" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleComplete}
                disabled={saving}
                className="min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white px-7 text-xs font-bold"
              >
                {saving ? (
                  <>
                    <Loader2 className="size-4 animate-spin mr-1.5" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4 mr-1.5" />
                    Go to Host Dashboard
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
