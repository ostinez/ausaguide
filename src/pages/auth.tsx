import { useState, useEffect } from "react"
import { Link, useSearchParams, useNavigate } from "react-router-dom"
import { Mail, Lock, User, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { supabase } from "@/lib/supabase"
import { identifyUser } from "@/lib/posthog"
import { checkRateLimit, getLoginKey } from "@/lib/api/rate-limit"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { validateName, validateEmail, validatePassword, validateConfirmPassword, validateUsername } from "@/lib/validation"
import {
 Card,
 CardContent,
 CardHeader,
} from "@/components/ui/card"
import {
 Tabs,
 TabsContent,
 TabsList,
 TabsTrigger,
} from "@/components/ui/tabs"

function GoogleIcon() {
 return (
 <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
 <path
 d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
 fill="#4285F4"
 />
 <path
 d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
 fill="#34A853"
 />
 <path
 d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
 fill="#FBBC05"
 />
 <path
 d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
 fill="#EA4335"
 />
 </svg>
 )
}


// ── Password strength bar ──────────────────────────────────────────────────
function PasswordStrengthBar({ password }: { password: string }) {
 const score = [
 password.length >= 8,
 /[A-Z]/.test(password),
 /[0-9]/.test(password),
 /[^A-Za-z0-9]/.test(password),
 ].filter(Boolean).length

 const labels = ["", "Weak", "Fair", "Good", "Strong"]
 const colors = ["", "bg-red-500", "bg-orange-400", "bg-yellow-400", "bg-green-500"]
 const textColors = ["", "text-red-400", "text-orange-400", "text-yellow-400", "text-green-400"]
 const widths = ["w-0", "w-1/4", "w-2/4", "w-3/4", "w-full"]

 if (!password) return null

 return (
 <div className="space-y-1 mt-1.5">
 <div className="h-1.5 w-full rounded-full bg-card shadow-modern overflow-hidden">
 <div
 className={`h-full rounded-full transition-all duration-300 ${colors[score]} ${widths[score]}`}
 />
 </div>
 <div className="flex items-center justify-between">
 <p className="text-[10px] text-muted-foreground/60 flex items-center gap-1">
 <ShieldCheck className="size-3" />
 8+ chars, uppercase, numbers &amp; symbols
 </p>
 <p className={`text-[10px] font-semibold ${textColors[score]}`}>{labels[score]}</p>
 </div>
 </div>
 )
}

/** Map Supabase / network error messages to user-friendly strings */
function friendlyAuthError(message: string): string {
 const m = message.toLowerCase()
 if (m.includes("invalid login credentials") || m.includes("invalid credentials"))
 return "Incorrect email or password. Please try again."
 if (m.includes("email not confirmed"))
 return "Please check your inbox and confirm your email before logging in."
 if (m.includes("user already registered") || m.includes("already exists"))
 return "An account with this email already exists. Try logging in instead."
 if (m.includes("weak_password") || m.includes("at least 8"))
 return "Password must be at least 8 characters."
 if (m.includes("rate limit") || m.includes("too many"))
 return "Too many attempts. Please wait a moment and try again."
 if (m.includes("network") || m.includes("fetch"))
 return "Network error — please check your connection and try again."
 return message
}

function SignInForm() {
 const navigate = useNavigate()
 const [showPassword, setShowPassword] = useState(false)
 const [email, setEmail] = useState("")
 const [password, setPassword] = useState("")
 const [error, setError] = useState<string | null>(null)
 const [loading, setLoading] = useState(false)
 const [resetLoading, setResetLoading] = useState(false)
 const [infoMessage, setInfoMessage] = useState<string | null>(null)
 const [showForgotPasswordView, setShowForgotPasswordView] = useState(false)

 const handleResendConfirmation = async () => {
 setError(null)
 setInfoMessage(null)
 let emailToResend = email.trim()
 if (!emailToResend) {
 setError("Please enter your email or username to resend confirmation.")
 return
 }
 setLoading(true)
 try {
 if (!emailToResend.includes("@")) {
 const { data: profileData, error: profileErr } = await supabase
 .from("profiles")
 .select("email")
 .eq("username", emailToResend.toLowerCase())
 .maybeSingle()

 if (profileErr || !profileData?.email) {
 setError("No user found with that username.")
 return
 }
 emailToResend = profileData.email
 }

 const { error: resendError } = await supabase.auth.resend({
 type: 'signup',
 email: emailToResend,
 options: {
 emailRedirectTo: window.location.origin + "/auth/callback",
 }
 })
 if (resendError) throw resendError
 toast.success("Confirmation email resent. Check your inbox.")
 setInfoMessage("Confirmation email resent. Check your inbox.")
 } catch (err: any) {
 setError(friendlyAuthError(err.message))
 } finally {
 setLoading(false)
 }
 }

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault()
 setError(null)
 setInfoMessage(null)
 setLoading(true)

 // Rate limit: 5 attempts per 15 minutes per IP
 let ipAddress = "local"
 try {
 const res = await fetch("https://api.ipify.org?format=json")
 if (res.ok) {
 const data = await res.json()
 if (data && data.ip) ipAddress = data.ip
 }
 } catch (err) {
 console.warn("IP fetch failed, falling back to local identifier", err)
 }

 const rateLimitKey = getLoginKey(ipAddress)
 const limitResult = await checkRateLimit(rateLimitKey, { max: 5, windowMs: 15 * 60 * 1000 })
 if (!limitResult.allowed) {
 const retryAfter = Math.ceil((limitResult.resetAt.getTime() - Date.now()) / 1000)
 console.warn("Rate limit exceeded:", { retryAfter })
 setError("Too many login attempts. Please wait a moment and try again.")
 setLoading(false)
 return
 }

 try {
 let targetEmail = email.trim()

 if (!targetEmail.includes("@")) {
 const { data: profileData, error: profileErr } = await supabase
 .from("profiles")
 .select("email")
 .eq("username", targetEmail.toLowerCase())
 .maybeSingle()

 if (profileErr || !profileData?.email) {
 setError("No user found with that username.")
 setLoading(false)
 return
 }
 targetEmail = profileData.email
 }

 // Call Supabase Auth signInWithPassword
 const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
 email: targetEmail,
 password,
 })

 if (authError) {
 const msg = authError.message.toLowerCase()
 if (msg.includes("confirm") || msg.includes("verified") || msg.includes("verification")) {
 setError("unconfirmed_email")
 } else {
 setError(friendlyAuthError(authError.message))
 }
 return
 }

 if (!authData.user) {
 setError("Login failed — no user session returned. Please try again.")
 return
 }

 // Check if email is confirmed!
 if (authData.user.email_confirmed_at === null) {
 await supabase.auth.signOut()
 setError("unconfirmed_email")
 return
 }

 // Fetch role from profiles table
 // ADMIN BYPASS: check by email (UUID differs between email/password and Google OAuth)
 const ADMIN_EMAIL = 'ausaguides@gmail.com'
 if (authData.user.email?.toLowerCase() === ADMIN_EMAIL) {
  localStorage.setItem("user_role", "admin")
  localStorage.setItem("user_id", authData.user.id)
  localStorage.setItem("onboarding_completed", "true")
  console.log("ADMIN BYPASS TRIGGERED. REDIRECTING TO ADMIN2.")
  navigate("/admin2")
  return
 }

 try {
 const { data: fetchedProfile } = await supabase
 .from("profiles")
 .select("*")
 .eq("id", authData.user.id)
 .maybeSingle()

 const cachedRole = localStorage.getItem("user_role")
 const metadataRole = authData.user.user_metadata?.role as string | undefined
 let profile: any = fetchedProfile
 if (!profile) {
  const initialRole = cachedRole === "admin" ? "admin" : cachedRole || metadataRole || "traveler"
  const { data: newProfile } = await supabase
   .from("profiles")
   .insert({
    id: authData.user.id,
    email: authData.user.email,
    full_name: authData.user.user_metadata?.full_name || "New User",
    role: initialRole,
   })
   .select()
   .single()
  profile = newProfile
 }

 if (profile?.role === "admin") {
  localStorage.setItem("user_id", authData.user.id)
  localStorage.setItem("user_role", "admin")
  localStorage.setItem("onboarding_completed", "true")
  localStorage.setItem("terms_accepted", "true")
  identifyUser(authData.user.id, { email: authData.user.email, role: "admin" })
  navigate("/admin2")
  return
 }

 if (!profile || profile.onboarding_completed !== true) {
  localStorage.setItem("user_id", authData.user.id)
  if (profile?.role) localStorage.setItem("user_role", profile.role)
  navigate("/onboarding")
  return
 }

 const resolvedRole =
  profile.role ||
  (cachedRole === "admin" ? "admin" : cachedRole) ||
  metadataRole ||
  "traveler"

 localStorage.setItem("user_id", authData.user.id)
 localStorage.setItem("user_role", resolvedRole)
 localStorage.setItem("onboarding_completed", "true")
 identifyUser(authData.user.id, { email: authData.user.email, role: resolvedRole })

 if (resolvedRole === "admin") {
  navigate("/admin2")
  return
 }
 if (resolvedRole === "host") {
  navigate("/host/dashboard")
  return
 }
 window.location.href = "/dashboard"
 return
 } catch (err) {
 console.error("Error loading profile role:", err)
 const fallbackRole = localStorage.getItem("user_role") || (authData.user.user_metadata?.role as string | undefined) || "traveler"
 localStorage.setItem("user_id", authData.user.id)
 localStorage.setItem("user_role", fallbackRole)
 localStorage.setItem("onboarding_completed", "true")
 if (fallbackRole === "admin") navigate("/admin2")
 else if (fallbackRole === "host") navigate("/host/dashboard")
 else window.location.href = "/dashboard"
 return
 }

 } catch (err: any) {
 const msg = (err?.message ?? "").toLowerCase()
 if (msg.includes("confirm") || msg.includes("verified") || msg.includes("verification")) {
 setError("unconfirmed_email")
 } else {
 setError(friendlyAuthError(err?.message ?? "Something went wrong. Please try again."))
 }
 } finally {
 setLoading(false)
 }
 }

 const handleGoogleSignIn = async () => {
 setError(null)
 setInfoMessage(null)
 try {
 const { error: authError } = await supabase.auth.signInWithOAuth({
 provider: "google",
 options: {
 redirectTo: window.location.origin + "/auth/callback",
 queryParams: {
 prompt: "select_account"
 }
 },
 })
 if (authError) {
 setError(friendlyAuthError(authError.message))
 }
 } catch (err: any) {
 setError(friendlyAuthError(err?.message ?? "Google authentication failed."))
 }
 }

 if (showForgotPasswordView) {
 return (
 <form
 onSubmit={async (e) => {
 e.preventDefault()
 setError(null)
 setInfoMessage(null)
 if (!email.trim()) {
 setError("Please enter your email address to reset password.")
 return
 }
 setResetLoading(true)
 try {
 const prodResetUrl =
 import.meta.env.PROD
 ? "https://ausaguide.com/reset-password"
 : window.location.origin + "/reset-password"
 const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
 redirectTo: prodResetUrl,
 })
 if (resetErr) throw resetErr
 setInfoMessage("Check your inbox for the reset link.")
 toast.success("Password reset email sent!")
 } catch (err: any) {
 setError(friendlyAuthError(err?.message ?? "Failed to send reset link. Please try again."))
 } finally {
 setResetLoading(false)
 }
 }}
 className="space-y-4"
 >
 <div className="text-center space-y-1">
 <h3 className="text-lg font-bold text-slate-900">Reset Password</h3>
 <p className="text-xs text-slate-500">
 Enter your email and we'll send you a recovery link to set a new password.
 </p>
 </div>

 {error && (
 <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-semibold text-destructive animate-in fade-in">
 <AlertCircle className="size-4 shrink-0 mt-0.5" />
 <span>{error}</span>
 </div>
 )}

 {infoMessage && (
 <div className="flex items-start gap-2 rounded-xl border border-[#0D6F73]/30 bg-[#0D6F73]/10 p-3 text-xs font-semibold text-[#0D6F73] animate-in fade-in">
 <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
 <span>{infoMessage}</span>
 </div>
 )}

 <div className="space-y-2">
 <Label htmlFor="reset-email" className="text-xs font-semibold text-slate-700">Email Address</Label>
 <div className="relative">
 <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
 <Input
 id="reset-email"
 type="email"
 placeholder="you@example.com"
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 className="h-12 rounded-2xl border border-slate-200 bg-white px-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400"
 required
 />
 </div>
 </div>

 <Button type="submit" className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold" disabled={resetLoading}>
 {resetLoading ? <Spinner className="size-4 text-white animate-spin" /> : "Send Link"}
 </Button>

 <div className="text-center">
 <button
 type="button"
 onClick={() => {
 setShowForgotPasswordView(false)
 setError(null)
 setInfoMessage(null)
 }}
 className="text-xs text-primary hover:text-primary/80 transition-colors underline cursor-pointer"
 >
 Back to Log In
 </button>
 </div>
 </form>
 )
 }

 return (
 <form onSubmit={handleSubmit} className="space-y-4">
 {error && (
 <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-semibold text-destructive animate-in fade-in">
 <AlertCircle className="size-4 shrink-0 mt-0.5" />
 {error === "unconfirmed_email" ? (
 <span>
 Please confirm your email before logging in.{" "}
 <button
 type="button"
 onClick={handleResendConfirmation}
 className="underline font-bold text-primary hover:text-primary/80 transition-colors ml-1 focus:outline-none cursor-pointer"
 >
 Resend confirmation?
 </button>
 </span>
 ) : (
 <span>{error}</span>
 )}
 </div>
 )}

 {infoMessage && (
 <div className="flex items-start gap-2 rounded-xl border border-[#0D6F73]/30 bg-carbon-dark shadow-modern-glow border border-brand text-brand hover:bg-carbon/10 p-3 text-xs font-semibold text-[#0D6F73] animate-in fade-in">
 <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
 <span>{infoMessage}</span>
 </div>
 )}

 <div className="space-y-2">
 <Label htmlFor="signin-email" className="text-xs font-semibold text-slate-700">Email or Username</Label>
 <div className="relative">
 <User className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
 <Input
 id="signin-email"
 type="text"
 placeholder="Email or username"
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 className="h-12 rounded-2xl border border-slate-200 bg-white px-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400"
 autoComplete="username"
 required
 />
 </div>
 </div>

 <div className="space-y-2">
 <div className="flex items-center justify-between">
 <Label htmlFor="signin-password" className="text-xs font-semibold text-slate-700">Password</Label>
 <button
 type="button"
 onClick={() => {
 setShowForgotPasswordView(true)
 setError(null)
 setInfoMessage(null)
 }}
 className="text-xs font-semibold text-[#0D6F73] hover:text-[#095457] transition-colors cursor-pointer"
 >
 Forgot password?
 </button>
 </div>
 <div className="relative">
 <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
 <Input
 id="signin-password"
 type={showPassword ? "text" : "password"}
 placeholder="Enter your password"
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 className="h-12 rounded-2xl border border-slate-200 bg-white px-4 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400"
 autoComplete="current-password"
 required
 />
 <button
 type="button"
 onClick={() => setShowPassword((s) => !s)}
 className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
 aria-label={showPassword ? "Hide password" : "Show password"}
 >
 {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
 </button>
 </div>
 </div>

 <Button type="submit" className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold" disabled={loading}>
 {loading ? (
 <Spinner className="size-4 text-white animate-spin" />
 ) : (
 "Log In"
 )}
 </Button>

 <div className="text-center mt-2">
 <button
 type="button"
 onClick={handleResendConfirmation}
 className="text-xs text-slate-500 hover:text-[#0D6F73] transition-colors underline focus:outline-none cursor-pointer"
 >
 Didn't receive the confirmation email? Resend
 </button>
 </div>

 <div className="flex items-center gap-3">
 <Separator className="flex-1" />
 <span className="text-xs text-slate-400">or continue with</span>
 <Separator className="flex-1" />
 </div>

 <Button
 type="button"
 variant="outline"
 onClick={handleGoogleSignIn}
 className="w-full min-h-[48px] rounded-full text-sm font-bold border-slate-200 bg-white hover:bg-slate-50 text-slate-800 gap-2 flex items-center justify-center"
 >
 <GoogleIcon />
 Continue with Google
 </Button>
 </form>
 )
}

export function SignUpForm() {
 const [name, setName] = useState("")
 const [email, setEmail] = useState("")
 const [username, setUsername] = useState("")
 const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "invalid">("idle")
 const [usernameMessage, setUsernameMessage] = useState<string | null>(null)
 const [password, setPassword] = useState("")
 const [confirmPassword, setConfirmPassword] = useState("")
 const [showPassword, setShowPassword] = useState(false)
 const [showConfirmPassword, setShowConfirmPassword] = useState(false)
 const [subscribeNewsletter, setSubscribeNewsletter] = useState(false)
 const [agreedToTerms, setAgreedToTerms] = useState(false)
 const [error, setError] = useState<string | null>(null)
 const [infoMessage, setInfoMessage] = useState<string | null>(null)
 const [loading, setLoading] = useState(false)
 const [resendLoading, setResendLoading] = useState(false)
 const [resendCountdown, setResendCountdown] = useState(0)
 const [showResendButton, setShowResendButton] = useState(false)

 const handleUsernameBlur = async () => {
  const trimmed = username.trim().toLowerCase()
  if (!trimmed) {
   setUsernameStatus("idle")
   setUsernameMessage(null)
   return
  }
  const valErr = validateUsername(trimmed)
  if (valErr) {
   setUsernameStatus("invalid")
   setUsernameMessage(valErr)
   return
  }
  setUsernameStatus("checking")
  try {
   const { data, error: queryErr } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", trimmed)
    .maybeSingle()

   if (queryErr && queryErr.code !== "PGRST116") {
    throw queryErr
   }

   if (data) {
    setUsernameStatus("taken")
    setUsernameMessage("Username is already taken")
   } else {
    setUsernameStatus("available")
    setUsernameMessage("Username is available")
   }
  } catch (err) {
   console.error("Username check error:", err)
   setUsernameStatus("idle")
   setUsernameMessage(null)
  }
 }

 // Resend Countdown Timer Effect
 useEffect(() => {
 if (resendCountdown <= 0) return
 const timer = setInterval(() => {
 setResendCountdown((prev) => prev - 1)
 }, 1000)
 return () => clearInterval(timer)
 }, [resendCountdown])

 const handleResendVerification = async () => {
 setError(null)
 setInfoMessage(null)
 const emailToResend = email.trim()
 if (!emailToResend) {
 setError("Please enter your email address to resend the verification email.")
 return
 }
 const emailErr = validateEmail(emailToResend)
 if (emailErr) {
 setError(emailErr)
 return
 }

 setResendLoading(true)
 try {
 const { error: resendError } = await supabase.auth.resend({
 type: 'signup',
 email: emailToResend,
 options: {
 emailRedirectTo: window.location.origin + "/auth/callback",
 }
 })
 if (resendError) throw resendError
 toast.success("Verification email resent. Please check your inbox.")
 setInfoMessage("Verification email resent. Please check your inbox.")
 setResendCountdown(30)
 } catch (err: any) {
 console.error("Resend error:", err)
 setError("We couldn't send the email. Please check your email address and try again.")
 } finally {
 setResendLoading(false)
 }
 }

 async function handleSubmit(e: React.FormEvent) {
 e.preventDefault()
 setError(null)
 setInfoMessage(null)
 setShowResendButton(false)

 // Form validation: ensure all fields are filled
 if (!name.trim() || !email.trim() || !username.trim() || !password || !confirmPassword) {
 setError("All fields are required.")
 return
 }

 // Normalize & strip non-ASCII characters to prevent Unicode clone spoofing
 const nfkcName = name.normalize("NFKC").trim()
 const normalizedName = nfkcName.replace(/[^\x00-\x7F]/g, "").trim()
 const nfkcUser = username.normalize("NFKC").trim().toLowerCase()
 const normalizedUsername = nfkcUser.replace(/[^\x00-\x7F]/g, "").trim()

 if (!normalizedName || normalizedName !== nfkcName || !normalizedUsername || normalizedUsername !== nfkcUser) {
   const msg = "Please use standard English letters for your name."
   setError(msg)
   toast.error(msg)
   return
 }

 const nameErr = validateName(normalizedName)
 if (nameErr) { setError(nameErr); return }
 const emailErr = validateEmail(email)
 if (emailErr) { setError(emailErr); return }
 const userErr = validateUsername(normalizedUsername)
 if (userErr) { setError(userErr); return }
 const passErr = validatePassword(password)
 if (passErr) { setError(passErr); return }
 const confirmErr = validateConfirmPassword(password, confirmPassword)
 if (confirmErr) { setError(confirmErr); return }

 if (!agreedToTerms) {
   setError("You must agree to the Terms of Service and Privacy Policy to continue.")
   return
 }

 setLoading(true)

 // Safety Timeout: re-enable button after 20 seconds to prevent getting stuck
 const safetyTimeoutId = setTimeout(() => {
 setLoading(false)
 setError("The signup request timed out. Please check your network and try again.")
 }, 20000)

 try {
 // Check if email already exists in profiles
 const { data: existingEmail } = await supabase
 .from("profiles")
 .select("id")
 .eq("email", email.trim().toLowerCase())
 .maybeSingle()

 if (existingEmail) {
 clearTimeout(safetyTimeoutId)
 setError("This email is already registered. Please log in instead.")
 setLoading(false)
 return
 }

 const { data: existingUser } = await supabase
 .from("profiles")
 .select("id")
 .eq("username", normalizedUsername)
 .maybeSingle()

 if (existingUser) {
 clearTimeout(safetyTimeoutId)
 setError("This username is already taken.")
 setLoading(false)
 return
 }

 const { data: signUpData, error: authError } = await supabase.auth.signUp({
 email: email.trim(),
 password,
 options: {
 emailRedirectTo: window.location.origin + "/auth/callback",
 data: {
 full_name: normalizedName,
 username: normalizedUsername,
 role: null,
 newsletter_opt_in: subscribeNewsletter,
 terms_agreed: true,
 terms_accepted: true,
 terms_agreed_at: new Date().toISOString(),
 },
 },
 })

 if (authError) throw authError

 if (signUpData.user) {
 localStorage.setItem("terms_agreed", "true")
 localStorage.setItem("terms_accepted", "true")
 localStorage.setItem(`terms_agreed_${signUpData.user.id}`, "true")
 // Update newsletter_opt_in on the profiles row (created by DB trigger)
 let retries = 3
 while (retries-- > 0) {
 const { error: prefErr } = await supabase
 .from("profiles")
 .update({ newsletter_opt_in: subscribeNewsletter })
 .eq("id", signUpData.user.id)
 if (!prefErr) break
 await new Promise((r) => setTimeout(r, 600))
 }
 clearTimeout(safetyTimeoutId)
 toast.success("Account created successfully! Please confirm your email.")
 setInfoMessage(`We've sent a verification email to ${email.trim()}. It may take up to 2 minutes to arrive. Please check your spam folder if you don't see it.`)
 
 // Start 2 minute timer before showing the resend button
 setTimeout(() => {
 setShowResendButton(true)
 }, 120000)

 // Preserve email for easy resending, clear other fields
 setName("")
 setUsername("")
 setPassword("")
 setConfirmPassword("")
 } else {
 throw new Error("Registration failed — no user returned.")
 }
 } catch (err: any) {
 clearTimeout(safetyTimeoutId)
 console.error("SignUp error details:", err)
 setError(friendlyAuthError(err?.message ?? "Registration failed. Please check your email and details and try again."))
 } finally {
 clearTimeout(safetyTimeoutId)
 setLoading(false)
 }
 }

 return (
 <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
 {error && (
 <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-semibold text-destructive animate-in fade-in">
 <AlertCircle className="size-4 shrink-0 mt-0.5" />
 <span>
 {error === "This email is already registered. Please log in instead." ? (
 <>
 This email is already registered. Please{" "}
 <Link to="/auth?tab=signin" className="underline font-bold text-white hover:text-white/80">
 log in instead
 </Link>
 .
 </>
 ) : (
 error
 )}
 </span>
 </div>
 )}

 {infoMessage && (
 <div className="space-y-2 animate-in fade-in">
 <div className="flex items-start gap-2 rounded-xl border border-[#0D6F73]/30 bg-carbon-dark shadow-modern-glow border border-brand text-brand hover:bg-carbon/10 p-3 text-xs font-semibold text-[#0D6F73]">
 <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
 <span>{infoMessage}</span>
 </div>
 {showResendButton && (
 <div className="flex justify-start px-1">
 <button
 type="button"
 disabled={resendLoading || resendCountdown > 0}
 onClick={handleResendVerification}
 className="text-xs font-bold text-[#0D6F73] hover:underline cursor-pointer flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline"
 >
 {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : "Didn't receive the email? Resend Email"}
 </button>
 </div>
 )}
 </div>
 )}

 <div className="space-y-2">
 <Label htmlFor="signup-name" className="text-xs font-semibold text-slate-700">Full name</Label>
 <div className="relative">
 <User className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
 <Input
 id="signup-name"
 type="text"
 placeholder="Your name"
 className="h-12 rounded-2xl border border-slate-200 bg-white px-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400"
 value={name}
 onChange={(e) => setName(e.target.value)}
 autoComplete="off"
 required
 />
 </div>
 </div>

 <div className="space-y-2">
 <Label htmlFor="signup-username" className="text-xs font-semibold text-slate-700">Username</Label>
 <div className="relative">
 <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">@</span>
 <Input
 id="signup-username"
 type="text"
 placeholder="username"
 className={cn(
  "h-12 rounded-2xl border border-slate-200 bg-white px-4 pl-8 pr-10 text-sm text-slate-900 placeholder:text-slate-400",
  usernameStatus === "available" && "border-emerald-500 focus-visible:ring-emerald-500/30",
  (usernameStatus === "taken" || usernameStatus === "invalid") && "border-destructive focus-visible:ring-destructive/30"
 )}
 value={username}
 onChange={(e) => {
  setUsername(e.target.value.toLowerCase())
  setUsernameStatus("idle")
  setUsernameMessage(null)
 }}
 onBlur={handleUsernameBlur}
 autoComplete="off"
 required
 minLength={3}
 maxLength={20}
 />
 <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
  {usernameStatus === "checking" && (
   <Spinner className="size-4 animate-spin text-muted-foreground" />
  )}
  {usernameStatus === "available" && (
   <CheckCircle2 className="size-4 text-emerald-500" />
  )}
  {(usernameStatus === "taken" || usernameStatus === "invalid") && (
   <AlertCircle className="size-4 text-destructive" />
  )}
 </div>
 </div>
 {usernameStatus === "available" && (
  <p className="text-[11px] font-medium text-emerald-500 flex items-center gap-1 animate-in fade-in">
   <CheckCircle2 className="size-3" />
   {usernameMessage || "Username is available"}
  </p>
 )}
 {(usernameStatus === "taken" || usernameStatus === "invalid") && (
  <p className="text-[11px] font-medium text-destructive flex items-center gap-1 animate-in fade-in">
   <AlertCircle className="size-3" />
   {usernameMessage || "Username is already taken"}
  </p>
 )}
 {usernameStatus === "idle" && (
  <p className="text-[10px] text-muted-foreground/60">
   Lowercase letters, numbers, and underscores only (e.g. john_doe)
  </p>
 )}
 </div>

 <div className="space-y-2">
 <Label htmlFor="signup-email" className="text-xs font-semibold text-slate-700">Email</Label>
 <div className="relative">
 <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
 <Input
 id="signup-email"
 type="email"
 placeholder="you@example.com"
 className="h-12 rounded-2xl border border-slate-200 bg-white px-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400"
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 autoComplete="off"
 required
 />
 </div>
 </div>

 <div className="space-y-2">
 <Label htmlFor="signup-password" className="text-xs font-semibold text-slate-700">Password</Label>
 <div className="relative">
 <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
 <Input
 id="signup-password"
 type={showPassword ? "text" : "password"}
 placeholder="Min 8 characters"
 className="h-12 rounded-2xl border border-slate-200 bg-white px-4 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400"
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 required
 />
 <button
 type="button"
 onClick={() => setShowPassword((s) => !s)}
 className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
 aria-label={showPassword ? "Hide password" : "Show password"}
 >
 {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
 </button>
 </div>
 <PasswordStrengthBar password={password} />
 </div>

 <div className="space-y-2">
 <Label htmlFor="signup-confirm-password" className="text-xs font-semibold text-slate-700">Confirm password</Label>
 <div className="relative">
 <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
 <Input
 id="signup-confirm-password"
 type={showConfirmPassword ? "text" : "password"}
 placeholder="Re-enter your password"
 className="h-12 rounded-2xl border border-slate-200 bg-white px-4 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400"
 value={confirmPassword}
 onChange={(e) => setConfirmPassword(e.target.value)}
 required
 />
 <button
 type="button"
 onClick={() => setShowConfirmPassword((s) => !s)}
 className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
 aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
 >
 {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
 </button>
 </div>
 </div>

 <div className="flex items-center gap-2.5 py-1">
 <input
 id="signup-newsletter"
 type="checkbox"
 checked={subscribeNewsletter}
 onChange={(e) => setSubscribeNewsletter(e.target.checked)}
 className="rounded border-border text-primary focus:ring-primary size-4 accent-[#0D6F73] cursor-pointer"
 />
 <Label htmlFor="signup-newsletter" className="text-xs font-normal text-muted-foreground select-none cursor-pointer">
 Newsletter updates — I'd like to receive updates, exclusive deals, and news from Ausaguide
 </Label>
 </div>

 <div className="flex items-start gap-2.5 py-1">
 <input
 id="signup-terms"
 type="checkbox"
 required
 checked={agreedToTerms}
 onChange={(e) => setAgreedToTerms(e.target.checked)}
 className="rounded border-border text-primary focus:ring-primary size-4 mt-0.5 accent-[#0D6F73] cursor-pointer"
 />
 <Label htmlFor="signup-terms" className="text-xs font-normal text-muted-foreground select-none cursor-pointer leading-relaxed">
 I agree to the{" "}
 <Link
 to="/terms"
 target="_blank"
 rel="noopener noreferrer"
 className="text-primary hover:text-primary/80 underline underline-offset-2 font-medium"
 >
 Terms of Service
 </Link>{" "}
 and{" "}
 <Link
 to="/privacy"
 target="_blank"
 rel="noopener noreferrer"
 className="text-primary hover:text-primary/80 underline underline-offset-2 font-medium"
 >
 Privacy Policy
 </Link>
 .
 </Label>
 </div>

 <Button type="submit" className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer" disabled={loading || !agreedToTerms}>
 {loading ? (
 <span className="flex items-center gap-2">
 <Spinner className="size-4 text-white animate-spin" />
 Sending verification email...
 </span>
 ) : (
 <>
 Continue
 <ArrowRight className="size-4" />
 </>
 )}
 </Button>
 </form>
 )
}

export default function AuthPage() {
 const navigate = useNavigate()
 const [searchParams, setSearchParams] = useSearchParams()
 const becomeHost = searchParams.get("become-host") === "true"
 const activeTab = becomeHost || searchParams.get("tab") === "signup" ? "signup" : "signin"

 const handleTabChange = (val: string) => {
 setSearchParams(becomeHost ? { tab: val, "become-host": "true" } : { tab: val }, { replace: true })
 }

 // Fix 1 — Bounce already-authenticated users to their role-correct dashboard.
 // This prevents a logged-in user from seeing the login form and stops the
 // redirect loop caused by Google OAuth landing back on /auth.
 useEffect(() => {
 async function redirectIfAuthenticated() {
 try {
 const { data: { session } } = await supabase.auth.getSession()
 if (!session?.user) return

 const ADMIN_EMAIL = "ausaguides@gmail.com"
 if (session.user.email?.toLowerCase() === ADMIN_EMAIL) {
  localStorage.setItem("user_role", "admin")
  localStorage.setItem("user_id", session.user.id)
  localStorage.setItem("onboarding_completed", "true")
  navigate("/admin2", { replace: true })
  return
 }

 // Session exists — fetch role and onboarding flags from profiles
 const { data: profile } = await supabase
 .from("profiles")
 .select("id, role, full_name, avatar_url, is_verified, host_status, banned, onboarding_completed, terms_accepted")
 .eq("id", session.user.id)
 .maybeSingle()

 const role = profile?.role
 localStorage.setItem("user_id", session.user.id)
 if (role === "admin") {
  localStorage.setItem("user_role", "admin")
  localStorage.setItem("onboarding_completed", "true")
  localStorage.setItem("terms_accepted", "true")
  navigate("/admin2", { replace: true })
  return
 }
 if (role) {
 localStorage.setItem("user_role", role)
 localStorage.setItem("onboarding_completed", "true")
 } else {
 localStorage.removeItem("user_role")
 }

 if (!profile || (profile as any).onboarding_completed !== true) {
  navigate("/onboarding", { replace: true })
  return
 }

 if (role === "admin") navigate("/admin2", { replace: true })
 else if (role === "host") navigate("/host/dashboard", { replace: true })
 else window.location.href = "/dashboard"
 } catch {
 // No session or error — stay on login page
 }
 }
 redirectIfAuthenticated()
 }, [navigate])



 return (
 <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4 py-24">
 {/* Ambient glow */}
 <div className="pointer-events-none fixed inset-0 overflow-hidden">
 <div className="absolute -top-40 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-[#0D6F73]/5 blur-3xl" />
 </div>

 <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-2">
          <Link to="/" className="flex items-center gap-3 group">
            <img loading="lazy" decoding="async"
              src="/logo-primary.png"
              alt="Ausaguide"
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl block object-contain transition-transform group-hover:scale-105"
            />
            <span className="text-2xl font-black tracking-tight text-slate-900 font-headline">
              Ausaguide
            </span>
          </Link>
 <p className="text-sm text-slate-500">
 Discover Kenya through local eyes
 </p>
 <div className="mt-2 text-xs font-semibold text-[#0D6F73] px-3 py-1 rounded-full bg-[#0D6F73]/10 border border-[#0D6F73]/20 inline-block">
 Early access — testing in progress
 </div>
 </div>

 <Card className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80">
 <Tabs value={activeTab} onValueChange={handleTabChange}>
 <CardHeader className="p-0 pb-6">
 {becomeHost && (
 <div className="mb-4 rounded-2xl border border-[#0D6F73]/20 bg-[#0D6F73]/10 p-4 text-center animate-in fade-in">
 <p className="text-sm font-semibold text-[#0D6F73]">
 Sign up to become a host and share your world with travelers.
 </p>
 </div>
 )}
 <TabsList className="w-full min-h-[48px] rounded-full p-1 bg-slate-100">
 <TabsTrigger value="signin" className="flex-1 min-h-[40px] rounded-full font-bold">
 Log In
 </TabsTrigger>
 <TabsTrigger
 value="signup"
 className="flex-1 min-h-[40px] rounded-full font-bold"
 >
 Sign Up
 </TabsTrigger>
 </TabsList>
 </CardHeader>

 <CardContent className="p-0">
 <TabsContent value="signin" className="mt-0">
 <SignInForm />
 </TabsContent>
 <TabsContent value="signup" className="mt-0">
 <SignUpForm />
 </TabsContent>
 </CardContent>
 </Tabs>
 </Card>
 </div>
 </div>
 )
}
