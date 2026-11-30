import { useState, useEffect, useRef } from "react"
import { useNavigate, Link } from "react-router-dom"
import { motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Stepper } from "@/components/ui/Stepper"
import { supabase } from "@/lib/supabase"
import { validateName, validateUsername } from "@/lib/validation"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { OnboardingInterests } from "@/components/auth/OnboardingInterests"
import { 
 Loader2, 
 Sparkles, 
 ShieldCheck,
 UserCheck, 
 RefreshCw, 
 Search, 
 Compass, 
 Home, 
 ArrowRight,
 PartyPopper,
 Check,
 Smartphone
} from "lucide-react"


// ── Types ──────────────────────────────────────────────
type Role = "traveler" | "host"

// ── Confetti particle ──────────────────────────────────
interface Particle {
 id: number
 x: number
 y: number
 color: string
 size: number
 rotation: number
 delay: number
}

function useConfetti(active: boolean): Particle[] {
 const [particles, setParticles] = useState<Particle[]>([])
 useEffect(() => {
 if (!active) return
 const colors = ["#0D6F73", "#0D6F73", "#FFD700", "#FF6B6B", "#4ECDC4", "#a78bfa", "#34d399"]
 setParticles(
 Array.from({ length: 48 }, (_, i) => ({
 id: i,
 x: Math.random() * 100,
 y: Math.random() * 100,
 color: colors[i % colors.length],
 size: 6 + Math.random() * 8,
 rotation: Math.random() * 360,
 delay: Math.random() * 0.8,
 }))
 )
 }, [active])
 return particles
}

// ── Step 1: Welcome ─────────────────────────────────────
function StepWelcome({ onNext }: { onNext: () => void }) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col items-center text-center gap-6 py-4 px-2 w-full">
      {/* Ausaguide logo */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 14 }}
        className="select-none flex items-center justify-center py-2"
      >
        <img loading="lazy" decoding="async"
          src="/logo-primary.png"
          alt="Ausaguide Logo"
          className="h-16 sm:h-20 w-auto object-contain drop-shadow-md"
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5 }}
        className="space-y-3"
      >
        <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight flex items-center justify-center gap-2 flex-wrap">
          Welcome to Ausaguide!
          <Sparkles className="size-5 text-primary shrink-0 animate-bounce" />
        </h1>
        <p className="text-sm sm:text-base text-primary font-bold tracking-wide">
          Be a Local. Share Your World.
        </p>
        <p className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed break-words">
          You're about to join a community of real local hosts and curious global travellers. Let's set you up.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.4 }}
        className="space-y-4"
      >
        <Button
          id="onboarding-welcome-next"
          size="lg"
          onClick={onNext}
          className="rounded-full px-8 bg-primary hover:bg-primary/90 text-primary-foreground border-0 font-bold shadow-md transition-all duration-300 flex items-center gap-2 w-full sm:w-auto justify-center"
        >
          Let's get started
          <ArrowRight className="size-4" />
        </Button>
        <p className="text-xs text-muted-foreground">
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/auth")}
            className="text-primary font-bold hover:underline cursor-pointer"
          >
            Log in
          </button>
        </p>
      </motion.div>
    </div>
  )
}

// ── Step 2: Choose Role ──────────────────────────────────
interface RoleCard {
  id: Role
  title: string
  subtitle: string
  description: string
  color: string
}

const ROLE_CARDS: RoleCard[] = [
  {
    id: "traveler",
    title: "Traveler",
    subtitle: "Explore Kenya live with locals",
    description: "Book immersive tours, meet real locals, and experience authentic culture.",
    color: "border-primary bg-primary/10",
  },
  {
    id: "host",
    title: "Host",
    subtitle: "Share your world and earn",
    description: "Turn your local knowledge into income. Share Kenya's hidden gems.",
    color: "border-primary bg-primary/10",
  },
]

function StepRole({
  selectedRole,
  onSelect,
  onNext,
}: {
  selectedRole: Role | null
  onSelect: (r: Role) => void
  onNext: () => void
}) {
  return (
    <div className="flex flex-col items-center text-center gap-6 py-4 px-2 w-full max-w-md mx-auto">
      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
          How do you plan to use Ausaguide?
        </h2>
        <p className="text-sm text-muted-foreground">
          Choose your primary role. You can always switch or explore both later.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        {ROLE_CARDS.map((c) => {
          const isSelected = selectedRole === c.id
          return (
            <button
              key={c.id}
              id={`onboarding-role-${c.id}`}
              type="button"
              onClick={() => onSelect(c.id)}
              className={cn(
                "flex flex-col text-left p-5 rounded-2xl border-2 transition-all duration-200 cursor-pointer relative",
                isSelected
                  ? "border-primary bg-primary/10 shadow-md ring-2 ring-primary/20"
                  : "border-border/80 bg-card hover:border-primary/40 hover:bg-muted/50"
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-base text-foreground">{c.title}</span>
                {isSelected && <Check className="size-4 text-primary" />}
              </div>
              <p className="text-xs font-semibold text-primary mb-1">{c.subtitle}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{c.description}</p>
            </button>
          )
        })}
      </div>

      <Button
        id="onboarding-role-next"
        size="lg"
        disabled={!selectedRole}
        onClick={onNext}
        className="rounded-full px-10 bg-primary hover:bg-primary/90 text-primary-foreground border-0 font-bold shadow-md transition-all duration-300 flex items-center gap-2"
      >
        Continue
        <ArrowRight className="size-4" />
      </Button>
    </div>
  )
}

// ── Step 3: Tell Us About You ─────────────────────────────
function StepProfile({
  role,
  userId: propUserId,
  onComplete,
}: {
  role: Role
  userId: string
  onComplete: (name: string, realUserId: string) => void
}) {
  const [name, setName] = useState("")
  const [username, setUsername] = useState("")
  const [location, setLocation] = useState("")
  const [communityBio, setCommunityBio] = useState("")
  const [email, setEmail] = useState("")
  const [userId, setUserId] = useState(propUserId)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function checkUser() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setUserId(user.id)
          setEmail(user.email || "")

          const { data: profile } = await supabase
            .from("profiles")
            .select("id, full_name, username, location, bio")
            .eq("id", user.id)
            .maybeSingle()

          if (profile) {
            setName(profile.full_name || user.user_metadata?.full_name || "")
            setUsername(profile.username || user.user_metadata?.username || "")
            setLocation(profile.location || "")
            setCommunityBio(profile.bio || "")
          } else {
            setName(user.user_metadata?.full_name || "")
            setUsername(user.user_metadata?.username || "")
          }
        }
      } catch (err) {
        console.error("Error checking active session:", err)
      }
    }
    checkUser()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const nameErr = validateName(name)
    if (nameErr) { setError(nameErr); return }
    const userErr = validateUsername(username)
    if (userErr) { setError(userErr); return }
    if (role === "host" && communityBio.trim().length < 10) {
      setError("Please tell us a bit more about your community (at least 10 characters).")
      return
    }

    setLoading(true)
    try {
      // Re-verify auth session to ensure we use the authoritative user ID & email
      const { data: { user: authUser } } = await supabase.auth.getUser()
      const effectiveUserId = authUser?.id || userId || propUserId
      const effectiveEmail = (authUser?.email || email || "").trim().toLowerCase()

      if (!effectiveUserId) {
        setError("Please sign in to save your profile details.")
        setLoading(false)
        return
      }

      // Check if username is taken by anyone else
      const { data: existingUser, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", username.trim().toLowerCase())
        .maybeSingle()

      if (checkError && checkError.code !== "PGRST116") throw checkError
      if (existingUser && existingUser.id !== effectiveUserId) {
        setError("This username is already taken. Please choose another username.")
        setLoading(false)
        return
      }

      // Check if email already belongs to a different profile
      if (effectiveEmail) {
        const { data: existingEmailUser } = await supabase
          .from("profiles")
          .select("id")
          .eq("email", effectiveEmail)
          .maybeSingle()

        if (existingEmailUser && existingEmailUser.id !== effectiveUserId) {
          setError("An account with this email address already exists. Please log in instead.")
          setLoading(false)
          return
        }
      }

      // Check what the existing profile looks like (role, etc.)
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("id", effectiveUserId)
        .maybeSingle()

      const profilePayload: any = {
        id: effectiveUserId,
        full_name: name.trim(),
        username: username.trim().toLowerCase(),
        location: location.trim() || null,
        languages: role === "host" ? ["English", "Swahili"] : ["English"],
        bio: role === "host" ? communityBio.trim() : null,
      }
      if (role === "host") {
        profilePayload.status = "active"
        profilePayload.onboarding_completed = false
        profilePayload.onboarding_step = 3
        profilePayload.host_tier = "local_host"
        profilePayload.host_type = "local_host"
      }
      if (effectiveEmail) {
        profilePayload.email = effectiveEmail
      }

      // Only include `role` if the profile doesn't have one yet.
      // The DB trigger prevent_profile_role_change blocks role changes after initial set.
      if (!existingProfile?.role) {
        profilePayload.role = role
      }

      const { error: upsertError } = await supabase
        .from("profiles")
        .upsert(profilePayload, { onConflict: "id" })

      if (upsertError) throw upsertError

      // Use the effective role (existing or newly set)
      const effectiveRole = existingProfile?.role || role

      // Save role & ID to localStorage
      localStorage.setItem("user_id", effectiveUserId)
      localStorage.setItem("user_role", effectiveRole)

      if (effectiveRole === "host") {
        await supabase
          .from("hosts")
          .upsert(
            {
              user_id: effectiveUserId,
              full_name: name.trim(),
              email: effectiveEmail,
              city: location.trim() || "Nairobi",
              host_type: "local_host",
              status: "approved",
              bio: communityBio.trim() || "New host registered on Ausaguide.",
            },
            { onConflict: "user_id" }
          )
      }

      toast.success("Profile details saved!")
      onComplete(name.trim(), effectiveUserId)
    } catch (err: any) {
      console.error("[StepProfile] Error updating profile:", err)
      const msg = err?.message || err?.details || String(err)
      if (msg.includes("role cannot be changed")) {
        // The role was already set from a previous attempt — just proceed
        toast.success("Profile details saved!")
        const effectiveUserId2 = (await supabase.auth.getUser()).data.user?.id || userId || propUserId
        onComplete(name.trim(), effectiveUserId2)
        return
      } else if (msg.includes("profiles_email_key") || (msg.includes("duplicate key") && msg.includes("email"))) {
        setError("An account with this email address already exists. Please log in or use a different email.")
      } else if (msg.includes("profiles_username_key") || (msg.includes("duplicate key") && msg.includes("username"))) {
        setError("This username is already taken. Please choose another username.")
      } else if (msg.includes("duplicate key") || msg.includes("unique constraint")) {
        setError("An account or profile with these details already exists.")
      } else {
        setError(err.message || "Failed to update profile. Please try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-6 py-4 px-2 w-full max-w-md mx-auto">
      <div className="text-center space-y-2">
        <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
          Tell us about yourself
        </h2>
        <p className="text-sm text-muted-foreground">
          {role === "host"
            ? "Your host profile helps travelers get to know and trust you."
            : "Complete your basic traveler profile to get started."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full space-y-4">
        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive font-medium">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="onboarding-full-name" className="text-xs font-semibold text-foreground">
            Full Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="onboarding-full-name"
            type="text"
            placeholder="e.g. Jane Wanjiku"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="border-border/80 text-foreground placeholder:text-muted-foreground/50 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="onboarding-username" className="text-xs font-semibold text-foreground">
            Username <span className="text-destructive">*</span>
          </Label>
          <Input
            id="onboarding-username"
            type="text"
            placeholder="e.g. janew"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="border-border/80 text-foreground placeholder:text-muted-foreground/50 text-sm"
          />
        </div>

        {role === "host" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="onboarding-location" className="text-xs font-semibold text-foreground">
                Location / City
              </Label>
              <Input
                id="onboarding-location"
                type="text"
                placeholder="e.g. Diani Beach, Kwale County"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="border-border/80 text-foreground placeholder:text-muted-foreground/50 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="onboarding-bio" className="text-xs font-semibold text-foreground">
                About Your Tours & Local Passion <span className="text-destructive">*</span>
              </Label>
              <textarea
                id="onboarding-bio"
                rows={3}
                placeholder="Tell travelers what makes your experiences special..."
                value={communityBio}
                onChange={(e) => setCommunityBio(e.target.value)}
                className="w-full rounded-xl border border-border/80 bg-background p-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </>
        )}

        <div className="pt-2">
          <Button
            id="onboarding-profile-submit"
            type="submit"
            size="lg"
            disabled={loading}
            className="w-full rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md"
          >
            {loading ? <Spinner className="size-4 animate-spin mr-2" /> : null}
            Save Profile & Continue
          </Button>
        </div>
      </form>
    </div>
  )
}

// ── Step 3.5: Identity Verification (Hosts Only) ──────────────
async function extractErrorMessage(err: any): Promise<string> {
  if (!err) return "An unexpected error occurred."
  if (err?.context) {
    try {
      const cloned = typeof err.context.clone === "function" ? err.context.clone() : err.context
      const body = await cloned.json()
      if (body?.error) return body.error
      if (body?.message) return body.message
      if (body?.detail) return body.detail
    } catch {
      try {
        const text = await err.context.text()
        if (text) {
          try {
            const parsed = JSON.parse(text)
            if (parsed.error) return parsed.error
            if (parsed.message) return parsed.message
            if (parsed.detail) return parsed.detail
          } catch {
            return text
          }
        }
      } catch {}
    }
  }
  if (err?.message && err.message !== "Edge Function returned a non-2xx status code") {
    return err.message
  }
  return "Could not connect to identity verification service. Please try again or submit for manual review."
}

export function StepVerifyID({
  userId,
  hostTier,
  onComplete,
}: {
  userId: string
  hostTier?: "certified_guide" | "local_host" | "security" | "local" | null
  onComplete: (isApprovedLocalHost: boolean) => void
}) {
  const [loading, setLoading] = useState(false)
  const [polling, setPolling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dots, setDots] = useState("")
  const [verificationUrl, setVerificationUrl] = useState<string | null>(null)
  const pollingStarted = useRef(false)

  useEffect(() => {
    if (!polling) return
    const interval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "" : d + "."))
    }, 600)
    return () => clearInterval(interval)
  }, [polling])

  async function handleVerificationSuccess(_existingProf?: any) {
    let currentTier = hostTier
    let isGuide = currentTier === "certified_guide"

    try {
      const { data: p } = await supabase
        .from("profiles")
        .select("host_tier, host_type, license_status, tra_number")
        .eq("id", userId)
        .maybeSingle()
      if (p) {
        if (p.host_tier === "certified_guide" || p.host_type === "certified_guide" || p.host_type === "guide" || p.license_status === "pending" || Boolean(p.tra_number)) {
          isGuide = true
        } else if (p.host_tier === "local_host" || p.host_type === "local_host") {
          isGuide = false
        }
      }
    } catch (e) {
      console.warn("Could not query profile tier:", e)
    }

    let isSecurity = currentTier === "security"
    try {
      const { data: p } = await supabase
        .from("profiles")
        .select("host_tier, host_type, requested_tier, license_status, tra_number")
        .eq("id", userId)
        .maybeSingle()
      if (p) {
        if (p.requested_tier === "certified_guide" || p.host_tier === "certified_guide" || p.host_type === "certified_guide" || p.host_type === "guide" || p.license_status === "pending" || Boolean(p.tra_number)) {
          isGuide = true
        } else if (p.requested_tier === "security" || p.host_type === "security") {
          isSecurity = true
        } else if (p.requested_tier === "local" || p.host_tier === "local_host" || p.host_type === "local_host" || p.host_type === "local") {
          isGuide = false
          isSecurity = false
        }
      }
    } catch (e) {
      console.warn("Could not query profile tier:", e)
    }

    if (isGuide || isSecurity) {
      const chosenTier = isSecurity ? "security" : "certified_guide"
      await supabase
        .from("profiles")
        .update({
          id_verified: true,
          verification_status: "verified",
          status: "pending",
          license_status: "pending",
          is_verified: true,
          role: "pending_guide",
          host_tier: chosenTier === "security" ? "security" : "certified_guide",
          host_type: chosenTier,
          requested_tier: chosenTier,
          onboarding_completed: true,
          verification_date: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", userId)

      localStorage.setItem("user_id", userId)
      localStorage.setItem("user_role", "pending_guide")
      onComplete(false)
    } else {
      // Local Host: automatically approved upon Didit ID verification
      await supabase
        .from("profiles")
        .update({
          id_verified: true,
          verification_status: "verified",
          status: "active",
          is_verified: true,
          role: "host",
          host_tier: "local_host",
          host_type: "local",
          requested_tier: "local",
          onboarding_completed: true,
          verification_date: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", userId)

      // Fetch user profile to populate all host details
      const { data: userProf } = await supabase
        .from("profiles")
        .select("full_name, email, bio, location")
        .eq("id", userId)
        .maybeSingle()

      await supabase
        .from("hosts")
        .upsert({
          user_id: userId,
          full_name: userProf?.full_name || "Ausaguide Host",
          email: userProf?.email || "",
          city: userProf?.location || "Nairobi",
          bio: userProf?.bio || "Local host on Ausaguide.",
          host_type: "local_host",
          status: "approved",
        }, { onConflict: "user_id" })

      localStorage.setItem("user_id", userId)
      localStorage.setItem("user_role", "host")
      onComplete(true)
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const isDoneRedirect = params.get("didit_done") === "true"
    // Auto-start polling when we return from Didit redirect.
    if (isDoneRedirect && userId && !pollingStarted.current) {
      pollingStarted.current = true
      startPolling()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  // Check if user is already verified on mount/load
  useEffect(() => {
    let active = true
    async function checkVerification() {
      if (!userId) return
      try {
        const { data, error: err } = await supabase
          .from("profiles")
          .select("id_verified, verification_status, status, host_tier, host_type, license_status, tra_number")
          .eq("id", userId)
          .single()
        if (err) throw err
        if (active && (data?.id_verified || data?.verification_status === "approved" || data?.verification_status === "verified" || data?.status === "active")) {
          toast.success("Identity verified!")
          await handleVerificationSuccess(data)
        }
      } catch (e) {
        console.error("Error during initial verification check:", e)
      }
    }
    checkVerification()
    return () => {
      active = false
    }
  }, [userId])

  async function handleManualReviewFallback() {
    setLoading(true)
    try {
      const { error: updErr } = await supabase
        .from("profiles")
        .update({
          verification_status: "pending_review",
          status: "pending",
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", userId)

      if (updErr) {
        console.error("Error submitting for manual review:", updErr)
      }

      toast.info("Your application has been submitted for manual admin review.")
      localStorage.setItem("user_id", userId)
      localStorage.setItem("user_role", "traveler")
      onComplete(false)
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit for manual review.")
    } finally {
      setLoading(false)
    }
  }

  async function startVerification() {
    setLoading(true)
    setError(null)
    try {
      const redirectUrl = `${window.location.origin}/onboarding?didit_done=true&role=host&user_id=${userId}`

      const { data, error: functionErr } = await supabase.functions.invoke("verify-identity", {
        body: { userId, redirectUrl }
      })

      if (functionErr) {
        const msg = await extractErrorMessage(functionErr)
        throw new Error(msg)
      }
      if (data?.error) {
        throw new Error(data.error)
      }
      if (!data?.url) {
        throw new Error("Verification URL was not returned.")
      }

      setVerificationUrl(data.url)

      const newWindow = window.open(data.url, "_blank")
      if (!newWindow || newWindow.closed || typeof newWindow.closed === "undefined") {
        console.warn("Popup blocked, showing direct link button...")
      }

      setLoading(false)
      startPolling()
    } catch (err: any) {
      const msg = await extractErrorMessage(err)
      setError(msg)
      setLoading(false)
    }
  }

  async function checkStatus() {
    setLoading(true)
    setError(null)
    try {
      const { data, error: functionErr } = await supabase.functions.invoke("verify-identity", {
        body: { userId, action: "check-status" }
      })
      if (functionErr) {
        const msg = await extractErrorMessage(functionErr)
        throw new Error(msg)
      }
      if (data?.error) {
        throw new Error(data.error)
      }

      if (data?.verified || data?.status === "approved" || data?.status === "verified") {
        toast.success("Identity verified successfully!")
        await handleVerificationSuccess()
      } else if (data?.status === "declined") {
        setError("Verification was declined. Please re-check your document and try again.")
      } else if (data?.status === "failed") {
        setError("Something went wrong during verification. Please contact support.")
      } else {
        toast.info("Verification status: " + (data?.status || "started"))
        pollingStarted.current = false
        startPolling()
      }
    } catch (err: any) {
      console.error("Manual status check error:", err)
      const msg = await extractErrorMessage(err)
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  async function startPolling() {
    setPolling(true)
    setError(null)
    let attempts = 0
    const maxAttempts = 120 // 120 * 3s = 360s = 6 minutes

    const interval = setInterval(async () => {
      attempts++
      try {
        const { data, error: queryErr } = await supabase
          .from("profiles")
          .select("id_verified, verification_status, status, host_tier, host_type, license_status, tra_number")
          .eq("id", userId)
          .single()

        if (queryErr) throw queryErr

        if (data?.id_verified || data?.verification_status === "approved" || data?.verification_status === "verified" || data?.status === "active") {
          clearInterval(interval)
          setPolling(false)
          toast.success("Identity verified successfully!")
          await handleVerificationSuccess(data)
          return
        }

        if (data?.verification_status === "declined") {
          clearInterval(interval)
          setPolling(false)
          setError("Verification was declined. Please re-check your document and try again.")
          return
        }

        if (data?.verification_status === "failed") {
          clearInterval(interval)
          setPolling(false)
          setError("Something went wrong during verification. Please contact support.")
          return
        }
      } catch (err) {
        console.error("Polling error:", err)
      }

      if (attempts >= maxAttempts) {
        clearInterval(interval)
        setPolling(false)
        setError("timed_out")
      }
    }, 3000)
  }

  return (
    <div className="flex flex-col items-center text-center gap-6 py-4 px-2 w-full">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 14 }}
        className="flex size-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#0D6F73]/25 via-emerald-500/20 to-[#10b981]/25 border border-emerald-500/30 shadow-xl shadow-emerald-500/10 text-white"
      >
        <ShieldCheck className="size-10 text-emerald-400" />
      </motion.div>

      <div className="space-y-3">
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Let's make sure you're you. (No, we don't want your firstborn).
        </h2>
        <p className="text-sm sm:text-base text-gray-300 max-w-lg mx-auto leading-relaxed">
          We know scanning your ID feels a bit invasive. But in a world of catfish and scammers, this is how we keep Ausaguide safe. We partner with Didit to handle this securely.
        </p>
      </div>

      {/* Trust Bullets to reduce anxiety */}
      <div className="w-full max-w-md mx-auto rounded-2xl bg-[#142928]/80 border border-[#235E5D]/40 p-4 text-left shadow-lg space-y-2.5">
        <div className="flex items-center gap-3">
          <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Check className="size-3.5" />
          </div>
          <span className="text-xs sm:text-sm font-medium text-gray-200">
            We don't sell your data. Ever.
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Check className="size-3.5" />
          </div>
          <span className="text-xs sm:text-sm font-medium text-gray-200">
            Bank-level encryption.
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Check className="size-3.5" />
          </div>
          <span className="text-xs sm:text-sm font-medium text-gray-200">
            We don't store your selfies after verification.
          </span>
        </div>
      </div>

      <div className="text-center -mt-1">
        <Link
          to="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-[#38b2ac] hover:text-[#0D6F73] underline underline-offset-4 font-semibold transition-colors cursor-pointer"
        >
          Read how we protect your data
        </Link>
      </div>

      {/* Error state */}
      {error && !polling && (
        <div className="flex flex-col items-center gap-3 w-full max-w-sm">
          {error === "timed_out" ? (
            <>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-400 w-full text-center">
                Verification is processing — this may take a few seconds. Click below to check again.
              </div>
              <Button
                id="onboarding-verify-check-status"
                size="lg"
                disabled={loading}
                onClick={checkStatus}
                className="rounded-full bg-carbon-dark shadow-modern-glow border border-brand text-brand hover:bg-carbon hover:bg-carbon-dark text-white border-0 font-bold shadow-lg shadow-[#0D6F73]/30 w-full animate-bounce flex items-center justify-center gap-2"
              >
                {loading ? <Spinner className="size-4" /> : <Check className="size-4" />}
                Check My Status
              </Button>
              <Button
                id="onboarding-verify-retry"
                size="lg"
                variant="ghost"
                onClick={startVerification}
                className="rounded-full text-white/60 hover:text-white hover:bg-card shadow-modern font-semibold w-full flex items-center justify-center gap-2"
              >
                Restart Verification <RefreshCw className="size-4" />
              </Button>
            </>
          ) : (
            <>
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-400 w-full text-center leading-relaxed">
                {error}
              </div>

              {verificationUrl && (
                <a
                  href={verificationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full text-center py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  Open Verification Page ↗
                </a>
              )}

              <Button
                id="onboarding-verify-retry"
                size="lg"
                disabled={loading}
                onClick={startVerification}
                className="rounded-full bg-carbon-dark shadow-modern-glow border border-brand text-brand hover:bg-carbon hover:bg-carbon-dark text-white border-0 font-bold shadow-lg shadow-[#0D6F73]/30 w-full flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? <Spinner className="size-4" /> : <>Retry Verification <RefreshCw className="size-4" /></>}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={handleManualReviewFallback}
                className="rounded-full border-white/20 text-white/80 hover:text-white hover:bg-white/10 text-xs py-2 w-full flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserCheck className="size-3.5 text-emerald-400" />
                Continue with Manual Review
              </Button>
              <p className="text-[11px] text-white/40 text-center">
                Our admin team will review and approve your application within 24 hours.
              </p>
            </>
          )}
        </div>
      )}

      <div className="flex flex-col gap-3 w-full max-w-xs">
        {polling ? (
          <div className="flex flex-col items-center gap-3 w-full">
            <Spinner className="size-6 text-[#0D6F73]" />
            <p className="text-sm font-semibold text-[#0D6F73] animate-pulse">
              Verifying your details{dots}
            </p>
            <p className="text-xs text-white/40 max-w-xs mx-auto">
              Please complete verification in the opened window. This page will update automatically when done.
            </p>
            {verificationUrl && (
              <a
                href={verificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#a78bfa] hover:text-[#0D6F73] underline font-semibold transition-colors mt-1"
              >
                Verification page did not open? Click here ↗
              </a>
            )}
            <Button
              id="onboarding-verify-force-check"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={checkStatus}
              className="mt-2 rounded-full border-white/20 text-white hover:bg-card shadow-modern font-semibold text-xs py-1 flex items-center justify-center gap-1.5"
            >
              {loading ? "Checking..." : "Force Check Status"} <Search className="size-3.5" />
            </Button>
          </div>
        ) : (
          !error && (
            <Button
              id="onboarding-verify-start"
              size="lg"
              disabled={loading}
              onClick={startVerification}
              className="rounded-full bg-carbon-dark shadow-modern-glow border border-brand text-brand hover:bg-carbon hover:bg-carbon-dark text-white border-0 font-bold shadow-lg shadow-[#0D6F73]/30 flex items-center justify-center gap-2"
            >
              {loading ? <Spinner className="size-4" /> : "Verify with Didit"} <UserCheck className="size-4" />
            </Button>
          )
        )}

        {import.meta.env.DEV && (
          <button
            onClick={() => handleVerificationSuccess()}
            className="text-xs text-white/30 hover:text-white/60 underline font-semibold transition-colors mt-2"
          >
            Skip Verification (Dev Mode)
          </button>
        )}
      </div>
    </div>
  )
}

function StepHostPayout({
  userId: propUserId,
  onComplete,
}: {
  userId: string
  onComplete: () => void
}) {
  const [mpesaPhone, setMpesaPhone] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadExistingPhone() {
      const { data: { user } } = await supabase.auth.getUser()
      const uid = user?.id || propUserId
      if (!uid) return
      const { data: prof } = await supabase
        .from("profiles")
        .select("mpesa_phone, phone")
        .eq("id", uid)
        .maybeSingle()
      if (prof?.mpesa_phone || prof?.phone) {
        setMpesaPhone((prof as any).mpesa_phone || prof?.phone || "")
      }
    }
    loadExistingPhone()
  }, [propUserId])

  async function handleSavePayout(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const digits = mpesaPhone.trim().replace(/\D/g, "")
    let normalized = digits
    if (digits.startsWith("0") && digits.length === 10) {
      normalized = "254" + digits.slice(1)
    } else if (digits.length === 9 && (digits.startsWith("7") || digits.startsWith("1"))) {
      normalized = "254" + digits
    }

    if (!/^254[17]\d{8}$/.test(normalized)) {
      setError("Enter a valid Kenyan M-Pesa number (e.g. 0712345678 or 254712345678).")
      return
    }

    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const uid = user?.id || propUserId
      if (!uid) {
        setError("Session expired. Please sign in again.")
        return
      }

      const { error: updateErr } = await supabase
        .from("profiles")
        .update({
          mpesa_phone: normalized,
          phone: normalized,
          onboarding_step: 4,
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", uid)

      if (updateErr) throw updateErr

      await supabase
        .from("hosts")
        .update({ phone: normalized } as any)
        .eq("user_id", uid)

      toast.success("M-Pesa payout number saved!")
      onComplete()
    } catch (err: any) {
      console.error("[StepHostPayout] Error saving M-Pesa number:", err)
      setError(err?.message || "Failed to save payout number. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-6 py-4 px-2 w-full max-w-md mx-auto">
      <div className="text-center space-y-2">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#0D6F73]/20 border border-[#0D6F73]/40 text-[#4ECDC4]">
          <Smartphone className="size-7" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
          M-Pesa Payout Details
        </h2>
        <p className="text-sm text-muted-foreground">
          Provide the M-Pesa phone number where you will receive your 80% tour payouts automatically.
        </p>
      </div>

      <form onSubmit={handleSavePayout} className="w-full space-y-4">
        <div className="space-y-2">
          <Label htmlFor="mpesa-payout-phone" className="text-sm font-semibold">
            M-Pesa Phone Number <span className="text-destructive">*</span>
          </Label>
          <Input
            id="mpesa-payout-phone"
            type="tel"
            placeholder="e.g. 0712345678 or 254712345678"
            value={mpesaPhone}
            onChange={(e) => setMpesaPhone(e.target.value)}
            required
          />
          <p className="text-xs text-muted-foreground">
            Ensure this number is registered on M-Pesa. You can update it later in Settings.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-xl font-bold bg-[#0D6F73] hover:bg-[#0D6F73]/90 text-white"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 mr-2 animate-spin" /> Saving Payout Info...
            </>
          ) : (
            <>
              Complete Setup <ArrowRight className="size-4 ml-2" />
            </>
          )}
        </Button>
      </form>
    </div>
  )
}
function StepDone({ name, role }: { name: string; role: Role }) {
 const navigate = useNavigate()
 const particles = useConfetti(true)
 const [navigating, setNavigating] = useState(false)

 const handleNavigate = (path: string) => {
 setNavigating(true)
 navigate(path, { replace: true })
 }

 return (
 <div className="relative flex flex-col items-center text-center gap-6 py-4 px-2 w-full overflow-hidden">
 <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
 {particles.map((p) => (
 <motion.span
 key={p.id}
 className="absolute block rounded-sm"
 style={{
 left: `${p.x}%`,
 top: "-5%",
 width: p.size,
 height: p.size,
 backgroundColor: p.color,
 rotate: p.rotation,
 }}
 animate={{
 y: ["0%", "110vh"],
 rotate: [p.rotation, p.rotation + 360],
 opacity: [1, 0.8, 0],
 }}
 transition={{
 duration: 2.2 + Math.random() * 1.2,
 delay: p.delay,
 ease: "easeIn",
 repeat: 0,
 }}
 />
 ))}
 </div>

 <motion.div
 initial={{ scale: 0, rotate: -30 }}
 animate={{ scale: 1, rotate: 0 }}
 transition={{ type: "spring", stiffness: 220, damping: 12, delay: 0.2 }}
 className="flex size-20 items-center justify-center rounded-full bg-linear-to-br from-[#0D6F73] to-[#0D6F73] shadow-2xl shadow-[#0D6F73]/40 text-white"
 >
 <PartyPopper className="size-10" />
 </motion.div>

 <motion.div
 initial={{ opacity: 0, y: 16 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: 0.4, duration: 0.5 }}
 className="space-y-2"
 >
 <h2 className="text-2xl sm:text-3xl font-black text-white">
 Welcome to Ausaguide, {name}!
 </h2>
 <p className="text-sm text-white/60 max-w-md mx-auto leading-relaxed">
 {role === "host"
 ? "Your host account is active! You can start creating and publishing tours right away. Want a Verified Guide badge? Apply anytime in Settings."
 : "Your adventure starts now. Discover authentic local experiences in Kenya."}
 </p>
 </motion.div>

 <motion.div
 initial={{ opacity: 0, y: 12 }}
 animate={{ opacity: 1, y: 0 }}
 transition={{ delay: 0.6, duration: 0.4 }}
 className="flex flex-col sm:flex-row gap-3"
 >
 {role === "traveler" ? (
 <>
 <Button
 id="onboarding-done-primary"
 size="lg"
 disabled={navigating}
 onClick={() => handleNavigate("/tours")}
 className="rounded-full px-8 bg-linear-to-r from-[#0D6F73] to-[#0D6F73] hover:opacity-90 text-white border-0 font-bold shadow-lg shadow-[#0D6F73]/30 flex items-center justify-center gap-2"
 >
 {navigating ? <Loader2 className="size-4 animate-spin" /> : "Start Exploring"} <Compass className="size-4" />
 </Button>
 <Button
 id="onboarding-done-secondary"
 size="lg"
 variant="outline"
 disabled={navigating}
 onClick={() => handleNavigate("/dashboard")}
 className="rounded-full px-8 border-border text-white/80 hover:bg-white/10 hover:text-white font-semibold"
 >
 Go to Dashboard
 </Button>
 </>
 ) : (
 <>
 <Button
 id="onboarding-done-primary"
 size="lg"
 disabled={navigating}
 onClick={() => handleNavigate("/host-dashboard")}
 className="rounded-full px-8 bg-linear-to-r from-[#0D6F73] to-[#0D6F73] hover:opacity-90 text-white border-0 font-bold shadow-lg shadow-[#0D6F73]/30 flex items-center justify-center gap-2"
 >
 {navigating ? <Loader2 className="size-4 animate-spin" /> : "Start Hosting"} <Home className="size-4" />
 </Button>
 <Button
 id="onboarding-done-secondary"
 size="lg"
 variant="outline"
 disabled={navigating}
 onClick={() => handleNavigate("/tours")}
 className="rounded-full px-8 border-border text-white/80 hover:bg-white/10 hover:text-white font-semibold"
 >
 Explore Tours
 </Button>
 </>
 )}
 </motion.div>
 </div>
 )
}



export default function OnboardingPage() {
 const navigate = useNavigate()
 const [step, setStep] = useState(0)
 const [role, setRole] = useState<Role | null>(() => {
 try {
 const params = new URLSearchParams(window.location.search)
 if (params.get("become-host") === "true") {
 return "host"
 }
 const isBecomeHost = sessionStorage.getItem("become_host") === "true"
 if (isBecomeHost) {
 sessionStorage.removeItem("become_host")
 return "host"
 }
 } catch (e) {
 console.error("Failed to read become_host from sessionStorage:", e)
 }
 return null
 })
 const [completedName, setCompletedName] = useState("")
 const [userId, setUserId] = useState(() => {
 try {
 return crypto.randomUUID()
 } catch {
 return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
 var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
 return v.toString(16);
 });
 }
 })

 // Guard and initialization: sync active Supabase user session
 useEffect(() => {
 const params = new URLSearchParams(window.location.search)
 if (params.get("didit_done") === "true") {
 const uId = params.get("user_id") || ""
 const r = params.get("role") as Role || "host"
 
 setUserId(uId)
 setRole(r)
 setStep(3)
 return
 }

 async function syncSession() {
 try {
 const { data: { user } } = await supabase.auth.getUser()
 if (user) {
 setUserId(user.id)

 // ADMIN BYPASS: If this is the super-admin email, never show onboarding
 const ADMIN_EMAIL = 'ausaguides@gmail.com'
 if (user.email === ADMIN_EMAIL) {
 localStorage.setItem("user_id", user.id)
 localStorage.setItem("user_role", "admin")
 navigate("/admin2", { replace: true })
 return
 }

 const { data: profile } = await supabase
        .from("profiles")
        .select("role, host_tier, host_type, status, is_verified, license_status, tra_number, verified_guide, verification_status, onboarding_completed, onboarding_step, mpesa_phone, phone")
        .eq("id", user.id)
        .maybeSingle()

      if (profile) {
        const isHost = profile.role === "host" || profile.license_status === "pending" || Boolean(profile.tra_number);
        const hasPayoutPhone = Boolean((profile as any).mpesa_phone || profile.phone);
        const isHostOnboarded = isHost && Boolean(profile.onboarding_completed) && hasPayoutPhone;
        const isTravelerOnboarded = profile.role === "traveler" && (profile.onboarding_completed || profile.host_tier === null);
        const isAdminOnboarded = profile.role === "admin";

        const params = new URLSearchParams(window.location.search)
        const isDoneRedirect = params.get("didit_done") === "true"

        if (isAdminOnboarded) {
          localStorage.setItem("user_id", user.id)
          localStorage.setItem("user_role", "admin")
          navigate("/admin2", { replace: true })
          return
        }

        if (isHostOnboarded && !isDoneRedirect) {
          localStorage.setItem("user_id", user.id)
          localStorage.setItem("user_role", "host")
          navigate("/host-dashboard", { replace: true })
          return
        }

        if (isHost && !isHostOnboarded) {
          setRole("host")
          const savedStep = Number((profile as any).onboarding_step || 0)
          if (savedStep >= 2 && savedStep < 4) {
            setStep(savedStep)
          } else {
            setStep(2)
          }
          return
        }

        if (isTravelerOnboarded && !isHost) {
          localStorage.setItem("user_id", user.id)
          localStorage.setItem("user_role", "traveler")
          navigate("/dashboard", { replace: true })
          return
        }
      }
 } else {
 localStorage.removeItem("user_id")
 localStorage.removeItem("user_role")
 }
 } catch (err) {
 console.error("Error syncing session in onboarding:", err)
 }
 }
 syncSession()
 }, [navigate])


 const [, setUserEmail] = useState("")

 // Load email for guide notification
 useEffect(() => {
 supabase.auth.getUser().then(({ data: { user } }) => {
 if (user?.email) setUserEmail(user.email)
 })
 }, [])

 // Stepper steps computed dynamically based on role and tier with gamified metadata
  const steps = [
    {
      label: "Welcome",
      title: "Welcome to Ausaguide",
      tip: "Join over 1,200+ local explorers and vetted Kenyan guides.",
    },
    {
      label: "Role",
      title: "Choose Your Path",
      tip: "Explore as a traveler or earn by sharing your local world.",
    },
    {
      label: "Profile",
      title: "Set Up Profile",
      tip: "Profiles with a verified bio and avatar receive 3x more bookings.",
    },
    ...(role === "host"
      ? [
          {
            label: "Payout",
            title: "M-Pesa Payouts",
            tip: "Add your M-Pesa number so you can receive your 80% tour payouts.",
          },
        ]
      : [
          {
            label: "Interests",
            title: "Pick Travel Vibes",
            tip: "Selecting 3+ interests unlocks instant live matching with local guides.",
          },
        ]),
    {
      label: "Done",
      title: "Ready to Explore!",
      tip: "Your local journey starts now. Discover live authentic Kenya.",
    },
  ]

  return (
    <div className="min-h-screen bg-[#091413] flex flex-col items-center justify-center px-4 py-12 pb-28 md:pb-12 relative overflow-hidden">
      {/* Background glow blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[400px] rounded-full bg-[#0D6F73]/15 blur-[140px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[300px] rounded-full bg-[#10b981]/10 blur-[120px] animate-pulse" style={{ animationDelay: "2s" }} />
      </div>

      <div className="relative z-10 w-full max-w-2xl">
        {/* Card shell */}
        <div className="rounded-3xl border border-[#235E5D]/30 bg-[#0c1a19] shadow-2xl shadow-black/70 p-5 sm:p-8">
 <Stepper steps={steps} currentStep={step}>
 {step === 0 && <StepWelcome onNext={() => setStep(1)} />}

 {step === 1 && (
 <StepRole
 selectedRole={role}
 onSelect={setRole}
 onNext={() => setStep(2)}
 />
 )}

 {step === 2 && (
 <StepProfile
 role={role ?? "traveler"}
 userId={userId}
 onComplete={(name, realUserId) => {
 setCompletedName(name)
 setUserId(realUserId)
 setStep(3)
 }}
 />
 )}

 {role === "host" ? (
 <>
 {step === 3 && (
 <StepHostPayout
 userId={userId}
 onComplete={() => setStep(4)}
 />
 )}
 {step === 4 && (
 <StepDone
 name={completedName || "Explorer"}
 role={role}
 />
 )}
 </>
 ) : (
 <>
 {step === 3 && (
 <div className="py-2">
 <OnboardingInterests
 userId={userId}
 onComplete={async (selectedInterests) => {
  try {
   if (userId) {
    await supabase
     .from("profiles")
     .update({
      interests: selectedInterests,
      onboarding_completed: true,
      role: role || "traveler",
      updated_at: new Date().toISOString()
     } as any)
     .eq("id", userId)
   }
   await supabase.auth.refreshSession()
  } catch (e) {
   console.error("Session refresh error:", e)
  }
  localStorage.setItem("user_id", userId)
  localStorage.setItem("user_role", role || "traveler")
  navigate("/dashboard", { replace: true })
 }}
 onSkip={async () => {
  try {
   if (userId) {
    await supabase
     .from("profiles")
     .update({
      onboarding_completed: true,
      role: role || "traveler",
      updated_at: new Date().toISOString()
     } as any)
     .eq("id", userId)
   }
   await supabase.auth.refreshSession()
  } catch (e) {
   console.error("Session refresh error:", e)
  }
  localStorage.setItem("user_id", userId)
  localStorage.setItem("user_role", role || "traveler")
  navigate("/dashboard", { replace: true })
 }}
 />
 </div>
 )}
 {step === 4 && (
 <StepDone
 name={completedName || "Explorer"}
 role={role ?? "traveler"}
 />
 )}
 </>
 )}
 </Stepper>
 </div>
 </div>
 </div>
 )
}
