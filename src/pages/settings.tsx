import { useEffect, useState } from "react"
import { useNavigate, Link, useSearchParams } from "react-router-dom"
import { User, Bell, Lock, Tag, CheckCircle2, Shield, DollarSign, MapPin, ExternalLink, ArrowLeft, BadgeCheck, Upload, Clock, Pencil, Trash2, Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { generateBase32Secret, generateBackupCodes, verifyTOTP } from "@/lib/api/totp"
import { cn } from "@/lib/utils"
import { fetchProfileById, updateProfile, updateHostSettings, fetchHostSettings } from "@/lib/api/hosts"
import { Spinner } from "@/components/ui/spinner"
import { PlusSpinner } from "@/components/ui/PlusSpinner"
import { validatePhone } from "@/lib/validation"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { getHostInitials } from "@/lib/tour-utils"
import OtpInput from "@/components/ui/OtpInput"
import { Switch } from "@/components/ui/switch"
import { useTheme } from "@/contexts/ThemeContext"

const INTEREST_OPTIONS = [
 { value: "food", label: "Food & Drink" },
 { value: "nature", label: "Nature & Wildlife" },
 { value: "culture", label: "Culture & History" },
 { value: "adventure", label: "Adventure" },
 { value: "photography", label: "Photography" },
 { value: "wellness", label: "Wellness" },
]

/**
 * SettingsPage Component
 * 
 * Renders the main user dashboard profile control panels.
 * Supports updating personal information (name, bio, languages, phone), social profile links (Instagram, TikTok, etc.),
 * managing notification preferences, enabling/disabling 2-Factor Authentication (2FA via TOTP),
 * payout configuration settings, and GDPR Privacy & Data tools (Export My Data & Delete My Data).
 */
export default function SettingsPage() {
 const { theme, toggleTheme } = useTheme()
 const role = localStorage.getItem("user_role") ?? "traveler"
 const [userId, setUserId] = useState<string | null>(null)
 const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryTab = searchParams.get("tab")
  const defaultTab = queryTab && ["personal", "interests", "notifications", "privacy", "security", "payout", "tours", "verification"].includes(queryTab)
    ? queryTab
    : (queryTab === "profile" ? "personal" : "personal")

  const tabs = [
    { id: "personal", label: "Profile", icon: User },
    { id: "security", label: "Security", icon: Shield },
    { id: "privacy", label: "Privacy", icon: Lock },
  ]

  if (role === "host") {
    tabs.push(
      { id: "interests", label: "Preferences", icon: Tag },
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "verification", label: "Verification", icon: BadgeCheck },
      { id: "payout", label: "Payouts", icon: DollarSign },
      { id: "tours", label: "Tours", icon: MapPin }
    )
  }

  const [activeTab, setActiveTab] = useState(defaultTab)
 const [saved, setSaved] = useState(false)
 const [loading, setLoading] = useState(true)

 // GDPR / CCPA states
 const [exporting, setExporting] = useState(false)
 const [deleting, setDeleting] = useState(false)
 const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
 const [deleteStep, setDeleteStep] = useState<1 | 2>(1)
 const [deleteReason, setDeleteReason] = useState("I'm taking a break from traveling")
 const [becomeHostOpen, setBecomeHostOpen] = useState(false)
 const [requestingHost, setRequestingHost] = useState(false)


 // Personal Info
 const [name, setName] = useState("")
 const [email, setEmail] = useState("")
 const [phone, setPhone] = useState("")
 const [location, setLocation] = useState("")
 const [bio, setBio] = useState("")
 const [languages, setLanguages] = useState("")
 const [hostType, setHostType] = useState("")
 const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
 const [uploadingAvatar, setUploadingAvatar] = useState(false)

 // Social links
 const [tiktok, setTiktok] = useState("")
 const [instagram, setInstagram] = useState("")
 const [facebook, setFacebook] = useState("")
 const [reddit, setReddit] = useState("")

 // Interests (Preferences)
 const [interests, setInterests] = useState<string[]>(["food", "nature"])

 // Notifications
 const [emailNotifs, setEmailNotifs] = useState(true)
 const [inAppNotifs, setInAppNotifs] = useState(true)

 // Privacy
 const [publicProfile, setPublicProfile] = useState(true)
 const [dmPrivacy, setDmPrivacy] = useState<"everyone" | "followers" | "bookings">("everyone")
 const [readReceipts, setReadReceipts] = useState(true)

 // Verification
 const [isVerified, setIsVerified] = useState(false)
 const [isVerifiedGuide, setIsVerifiedGuide] = useState(false)
 const [verificationStatus, setVerificationStatus] = useState<string | null>(null)
 const [verifyLicenceFile, setVerifyLicenceFile] = useState<File | null>(null)
 const [applyingForVerification, setApplyingForVerification] = useState(false)

 // Payout Settings
 const [payoutMethod, setPayoutMethod] = useState("mpesa")
 const [payoutPhone, setPayoutPhone] = useState("")
 const [payoutBankName, setPayoutBankName] = useState("")
 const [payoutAccountNo, setPayoutAccountNo] = useState("")
 const [payoutAccountName, setPayoutAccountName] = useState("")

 // 2FA state
 const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
 const [twoFactorBackupCodes, setTwoFactorBackupCodes] = useState<string[]>([])
 const [tempSecret, setTempSecret] = useState("")
 const [otpCode, setOtpCode] = useState("")
 const [setupMode, setSetupMode] = useState(false)
 const [showBackupCodes, setShowBackupCodes] = useState(false)
 const [verifyLoading, setVerifyLoading] = useState(false)
 const [verifySuccess, setVerifySuccess] = useState(false)
 const [verifyError, setVerifyError] = useState<string | null>(null)

 async function handleStartSetup2FA() {
 const sec = generateBase32Secret()
 setTempSecret(sec)
 setSetupMode(true)
 setOtpCode("")
 setVerifyLoading(false)
 setVerifySuccess(false)
 setVerifyError(null)
 }

 const handleResend2FA = () => {
 const sec = generateBase32Secret()
 setTempSecret(sec)
 setOtpCode("")
 setVerifyError(null)
 setVerifySuccess(false)
 toast.success("Secret key regenerated! Scan the new QR code.")
 }

 async function handleConfirm2FA(codeToVerify?: string) {
 const code = typeof codeToVerify === "string" ? codeToVerify : otpCode
 if (!code || code.length !== 6) {
 setVerifyError("Please enter a 6-digit verification code.")
 return
 }

 setVerifyLoading(true)
 setVerifyError(null)
 setVerifySuccess(false)

 // Premium delay to simulate verification check
 await new Promise((resolve) => setTimeout(resolve, 800))

 try {
 const isValid = await verifyTOTP(tempSecret, code)
 if (!isValid) {
 setVerifyError("Invalid verification code. Please try again.")
 setVerifyLoading(false)
 return
 }

 const backupCodes = generateBackupCodes()
 const { error } = await supabase
 .from("profiles")
 .update({
 two_factor_enabled: true,
 two_factor_secret: tempSecret,
 two_factor_backup_codes: backupCodes,
 })
 .eq("id", userId)

 if (error) throw error

 setVerifySuccess(true)
 setTwoFactorEnabled(true)
 setTwoFactorBackupCodes(backupCodes)
 
 setTimeout(() => {
 setShowBackupCodes(true)
 setSetupMode(false)
 toast.success("2FA enabled successfully!")
 }, 1500)
 } catch (err) {
 console.error(err)
 setVerifyError("Failed to enable 2FA.")
 } finally {
 setVerifyLoading(false)
 }
 }

 async function handleDisable2FA() {
 if (!confirm("Are you sure you want to disable 2FA? This decreases account security.")) return
 try {
 const { error } = await supabase
 .from("profiles")
 .update({
 two_factor_enabled: false,
 two_factor_secret: null,
 two_factor_backup_codes: [],
 updated_at: new Date().toISOString()
 })
 .eq("id", userId)

 if (error) throw error

 setTwoFactorEnabled(false)
 setTwoFactorBackupCodes([])
 setShowBackupCodes(false)
 toast.success("Two-factor authentication disabled.")
 } catch (err) {
 console.error(err)
 toast.error("Failed to disable 2FA.")
 }
 }

 async function handleExportData() {
 if (!userId) return
 setExporting(true)
 try {
 const { data: { session } } = await supabase.auth.getSession()
 const token = session?.access_token
 
 if (!token) {
 throw new Error("No active session. Please log in again.")
 }

 // Call Supabase Edge Function
 const { data, error } = await supabase.functions.invoke("export-user-data", {
 headers: {
 Authorization: `Bearer ${token}`,
 },
 })

 if (error) throw error

 const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
 JSON.stringify(data, null, 2)
 )}`
 const downloadAnchor = document.createElement("a")
 downloadAnchor.setAttribute("href", jsonString)
 downloadAnchor.setAttribute("download", "user-data-export.json")
 document.body.appendChild(downloadAnchor)
 downloadAnchor.click()
 downloadAnchor.remove()
 toast.success("Your data has been successfully exported and downloaded.")
 } catch (err: any) {
 console.error("Data export failed:", err)
 toast.error(err.message || "Failed to export data. Please try again.")
 } finally {
 setExporting(false)
 }
 }

 async function handleRequestBecomeHost() {
 if (!userId) {
 toast.error("Please log in first.")
 return
 }
 setRequestingHost(true)
 try {
 const { error } = await supabase
 .from("host_requests" as any)
 .insert({ user_id: userId, status: "pending" })

 if (error) throw error

 toast.success("Request sent! Admin will review it shortly.")
 setBecomeHostOpen(false)
 } catch (err: any) {
 console.error("Become a Host request failed:", err)
 toast.error(err?.message || "Failed to send host request. Please try again.")
 } finally {
 setRequestingHost(false)
 }
 }

 async function handleDeleteAccount() {
 setDeleting(true)
 try {
 const { data: { session } } = await supabase.auth.getSession()
 const token = session?.access_token

 if (!token) {
 throw new Error("No active session. Please log in again.")
 }

 // Call Supabase Edge Function to delete user from auth.users & purge data
 const { error } = await supabase.functions.invoke("delete-account", {
 headers: {
 Authorization: `Bearer ${token}`,
 },
 })

 if (error) throw error

 // Log the user out, clear local storage, and redirect to homepage
 await supabase.auth.signOut()
 localStorage.clear()
 toast.success("Your account has been permanently deleted.")
 navigate("/")
 window.location.href = "/"
 } catch (err: any) {
 console.error("Account deletion failed:", err)
 toast.error(err.message || "Failed to delete account. Please try again.")
 } finally {
 setDeleting(false)
 setDeleteConfirmOpen(false)
 }
 }

 useEffect(() => {
 async function loadProfile() {
 try {
 const { data: { user } } = await supabase.auth.getUser()
 const activeUserId = user?.id
 if (!activeUserId) {
 setLoading(false)
 return
 }
 setUserId(activeUserId)
 localStorage.setItem("user_id", activeUserId)
 console.log("FETCHING DATA FOR USER ID:", activeUserId)

 // Load profile and host settings in parallel
 const [profileRes, hs] = await Promise.all([
 supabase
 .from("profiles")
 .select("*")
 .eq("id", activeUserId)
 .maybeSingle(),
 fetchHostSettings(activeUserId).catch(() => null), // non-fatal if user is not a host
 ])

 const p = profileRes.data as any
 console.log("FETCHED BOOKINGS:", null)
 console.log("FETCHED PROFILE:", p)

 if (p) {
 setName(p.full_name || "")
 setEmail(p.email || "")
 setPhone(p.phone || "")
 setLocation(p.location || "")
 setBio(p.bio || "")
 setLanguages((p.languages || []).join(", "))
 setHostType(p.host_type || "")
 setTwoFactorEnabled(!!p.two_factor_enabled)
 setTwoFactorBackupCodes(p.two_factor_backup_codes ?? [])
 setAvatarUrl(p.avatar_url || null)
				setIsVerified(!!p.is_verified || ["verified", "approved"].includes((p as any).verification_status))
				setIsVerifiedGuide((p as any).host_status === "certified_guide")
				setVerificationStatus((p as any).verification_status || null)
 setTiktok((p as any).tiktok || "")
 setInstagram((p as any).instagram || "")
 setFacebook((p as any).facebook || "")
 setReddit((p as any).reddit || "")
 setPublicProfile((p as any).is_private === false)
 const savedDmPriv = (p as any).direct_messages_permission || localStorage.getItem(`user_dm_privacy_${activeUserId}`) || "everyone"
 setDmPrivacy(savedDmPriv as "everyone" | "followers" | "bookings")
 const savedReceipts = localStorage.getItem(`user_read_receipts_${activeUserId}`)
 setReadReceipts(savedReceipts !== "false")
 }

 // Load traveler preferences from local storage
 const savedInterests = localStorage.getItem(`traveler_interests_${activeUserId}`)
 if (savedInterests) {
 try {
 setInterests(JSON.parse(savedInterests))
 } catch (e) {
 console.error("Failed to parse interests:", e)
 }
 }

 // Load host payout settings — prefer DB values, fallback to localStorage
 let parsedPayout: Record<string, string> = {}
 try {
 const savedPayout = localStorage.getItem(`host_payout_${userId}`)
 if (savedPayout) parsedPayout = JSON.parse(savedPayout)
 } catch (e) { /* ignore */ }
 setPayoutMethod((p as any)?.payout_method || parsedPayout.method || "mpesa")
 setPayoutPhone((p as any)?.payout_phone || (p as any)?.mpesa_phone || parsedPayout.phone || p?.phone || "")
 setPayoutBankName(parsedPayout.bankName || "")
 setPayoutAccountNo(parsedPayout.accountNo || "")
 setPayoutAccountName(parsedPayout.accountName || "")

 // Populate notification toggles from saved host settings, or keep defaults
 if (hs) {
 const prefs = hs.notification_preferences ?? []
 setEmailNotifs(prefs.includes("email"))
 setInAppNotifs(prefs.includes("in_app"))
 }
 } catch (err) {
 console.error("Failed to load profile settings", err)
 } finally {
 setLoading(false)
 }
 }
 loadProfile()
 }, [userId])

 function toggleInterest(v: string) {
 setInterests((prev) =>
 prev.includes(v) ? prev.filter((i) => i !== v) : [...prev, v]
 )
 }

 async function handleSave(e: React.FormEvent) {
 e.preventDefault()
 if (!userId) return

 // Validate phone if provided (Kenyan format)
 if (phone.trim()) {
 const phoneErr = validatePhone(phone)
 if (phoneErr) {
 toast.error(phoneErr)
 return
 }
 }

 setSaved(true)
 try {
 await updateProfile(userId, {
 full_name: name.trim(),
 phone: phone.trim() || null,
 location: location.trim() || null,
 bio: bio.trim() || null,
 languages: languages.split(",").map((l) => l.trim()).filter(Boolean),
 host_type: hostType || null,
 avatar_url: avatarUrl || null,
 tiktok: tiktok.trim() || null,
 instagram: instagram.trim() || null,
 facebook: facebook.trim() || null,
 reddit: reddit.trim() || null,
 is_private: !publicProfile,
 direct_messages_permission: dmPrivacy,
 // Persist payout details to the database
 ...(role === "host" ? {
 mpesa_phone: payoutPhone.trim() || null,
 payout_method: payoutMethod || "mpesa",
 } : {}),
 })
 localStorage.setItem(`user_dm_privacy_${userId}`, dmPrivacy)
 localStorage.setItem(`user_read_receipts_${userId}`, String(readReceipts))

 const notifs: string[] = []
 if (emailNotifs) notifs.push("email")
 if (inAppNotifs) notifs.push("in_app")
 
 if (role === "host") {
 try {
 const hostSettingsPayload = {
 reminder_time: 30,
 notification_preferences: notifs,
 is_busy: false,
 }
 await updateHostSettings(userId, hostSettingsPayload)
 } catch (hostErr) {
 console.warn("Could not save host notification settings:", hostErr)
 }
 }


 // Save interests and payout details to localStorage
 localStorage.setItem(`traveler_interests_${userId}`, JSON.stringify(interests))
 if (role === "host") {
 localStorage.setItem(`host_payout_${userId}`, JSON.stringify({
 method: payoutMethod,
 phone: payoutPhone,
 bankName: payoutBankName,
 accountNo: payoutAccountNo,
 accountName: payoutAccountName,
 }))
 }

 const p = await fetchProfileById(userId)
 let pct = 0
 if (p) {
 setName(p.full_name || "")
 setEmail(p.email || "")
 setPhone(p.phone || "")
 setLocation(p.location || "")
 setBio(p.bio || "")
 setLanguages((p.languages || []).join(", "))
 setHostType(p.host_type || "")
 setAvatarUrl(p.avatar_url || null)
				setIsVerified(!!p.is_verified || ["verified", "approved"].includes((p as any).verification_status))
				setIsVerifiedGuide((p as any).host_status === "certified_guide")
				setVerificationStatus((p as any).verification_status || null)

 const fields = role === "host" ? ["avatar_url", "bio", "location", "phone", "languages"] : ["avatar_url", "bio", "location"]
 const missing = fields.filter((key) => {
 const val = (p as any)[key]
 if (Array.isArray(val)) return val.length === 0
 return !val || String(val).trim() === ""
 })
 pct = Math.round(((fields.length - missing.length) / fields.length) * 100)
 }

 toast.success("Profile updated successfully", {
 description: `Your profile is now ${pct}% complete.`
 })

 // Dispatch custom event to notify banners to update
 window.dispatchEvent(new Event("profile-updated"))
 } catch (err) {
 console.error("Error saving settings", err)
 if (err instanceof Error && err.message === 'AUTH_REQUIRED') {
 toast.error("Your session has expired. Please log in again.")
 navigate("/login")
 return
 }
 toast.error("Failed to update profile settings.")
 } finally {
 setTimeout(() => setSaved(false), 3000)
 }
 }

 if (loading) {
 return (
 <div className="flex min-h-[60vh] items-center justify-center bg-[#FAF9F6] dark:bg-slate-950">
 <PlusSpinner size={52} />
 </div>
 )
 }

 return (
 <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white pb-16">
 <div className="mx-auto max-w-4xl">
 {/* Header */}
 <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
  <Link
   to="/dashboard"
   className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center self-start rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-all text-slate-700 dark:text-slate-200 -ml-2 sm:ml-0"
   title="Back to Dashboard"
   aria-label="Back to Dashboard"
  >
   <ArrowLeft className="size-5" />
  </Link>
  <div className="min-w-0">
   <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
    Account Settings
   </h1>
   <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
    Manage your profile, security, and privacy
   </p>
  </div>
 </div>

 <div className="space-y-6">
 {/* Appearance Card */}
 <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 flex flex-row items-center justify-between gap-4">
  <div className="flex items-center gap-3 max-w-[70%] min-w-0">
   <div className="size-10 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center shrink-0">
    {theme === "dark" ? <Moon className="size-5" /> : <Sun className="size-5" />}
   </div>
   <div className="min-w-0">
    <h2 className="text-base font-bold text-slate-900 dark:text-white">Appearance</h2>
    <p className="text-xs text-slate-500 dark:text-slate-400">
     Switch between Light Mode and Dark Mode
    </p>
   </div>
  </div>
  <div className="flex items-center gap-2 shrink-0">
   <span className="hidden sm:inline text-xs font-semibold text-slate-600 dark:text-slate-300">
    {theme === "dark" ? "Dark Mode" : "Light Mode"}
   </span>
   <Switch
    checked={theme === "dark"}
    onCheckedChange={toggleTheme}
    aria-label="Toggle Dark Mode"
    className="shrink-0"
   />
  </div>
 </div>

 {/* Content Panel */}
 <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800/80">
 {/* Horizontal Tabs inside the main card */}
 <nav className="flex items-center gap-2 overflow-x-auto whitespace-nowrap border-b border-slate-100 dark:border-slate-800 pb-4 mb-6" aria-label="Settings sections">
 {tabs.map((tab) => (
 <button
 key={tab.id}
 type="button"
 onClick={() => setActiveTab(tab.id)}
 className={cn(
 "inline-flex items-center gap-2 min-h-[48px] shrink-0 whitespace-nowrap rounded-full px-4 py-3 text-sm font-semibold transition-colors cursor-pointer",
 activeTab === tab.id
 ? "bg-[#0D6F73] text-white shadow-sm font-bold"
 : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
 )}
 >
 <tab.icon className="size-4" />
 {tab.label}
 </button>
 ))}
 </nav>

 {activeTab === "personal" && (
 <div className="space-y-5">
 <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Personal Information</h2>
              {isVerified && (
                <span
                  id="settings-identity-verified-badge"
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                >
                  Identity Verified ✓
                </span>
              )}
            </div>
 
 <div className="flex flex-col items-center justify-center pb-4 border-b border-slate-100">
   <div className="relative size-28">
     <Avatar className="size-full border-4 border-[#FAF9F6] shadow-md">
       {avatarUrl ? (
         <img loading="lazy" decoding="async" src={avatarUrl} alt={name} className="h-full w-full object-cover" />
       ) : (
         <AvatarFallback className="bg-[#0D6F73]/15 text-2xl font-bold text-[#0D6F73]">
           {getHostInitials(name)}
         </AvatarFallback>
       )}
     </Avatar>
     {uploadingAvatar && (
       <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
         <Spinner className="size-6 text-white" />
       </div>
     )}
     <label
       title="Change profile photo"
       className="absolute bottom-0 right-0 size-8 rounded-full bg-slate-700 hover:bg-slate-800 text-white flex items-center justify-center shadow-md ring-2 ring-white cursor-pointer transition-all"
     >
       <Pencil className="size-3.5" />
       <input
         type="file"
         accept="image/*"
         className="hidden"
         onChange={async (e) => {
           const file = e.target.files?.[0]
           if (!file || !userId) return
           setUploadingAvatar(true)
           try {
             const ext = file.name.split(".").pop() || "jpg"
             const path = `${userId}/avatar-${Date.now()}.${ext}`
             console.log("[Avatar Upload] Starting upload:", { bucket: "avatars", path, userId, fileType: file.type, fileSize: file.size })
             const { error: uploadErr } = await supabase.storage
               .from("avatars")
               .upload(path, file, { upsert: true })
             if (uploadErr) throw uploadErr
             const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path)
             setAvatarUrl(pub.publicUrl)
             await updateProfile(userId, { avatar_url: pub.publicUrl })
             console.log("[Avatar Upload] Profile avatar_url updated:", { userId, avatar_url: pub.publicUrl })
             toast.success("Profile photo updated!")
             window.dispatchEvent(new Event("profile-updated"))
           } catch (err) {
             console.error("Avatar upload failed:", err)
             toast.error("Failed to upload profile photo.")
           } finally {
             setUploadingAvatar(false)
           }
         }}
       />
     </label>
   </div>
   <p className="text-xs text-slate-400 mt-3">Click the pencil icon to update your photo</p>
 </div>

 <div className="grid gap-4 sm:grid-cols-2">
 <div className="space-y-1.5">
 <Label htmlFor="settings-name" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Full Name</Label>
 <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-[#0D6F73]/30" />
 </div>
 <div className="space-y-1.5">
 <Label htmlFor="settings-email" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Email</Label>
 <Input id="settings-email" type="email" value={email} disabled className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 text-sm bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed" />
 </div>
 <div className="space-y-1.5">
 <Label htmlFor="settings-phone" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Phone</Label>
 <Input id="settings-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+254 700 000 000" className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-[#0D6F73]/30" />
 </div>
 <div className="space-y-1.5">
 <Label htmlFor="settings-location" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Location</Label>
 <Input id="settings-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Nairobi, Kenya" className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-[#0D6F73]/30" />
 </div>
 <div className="space-y-1.5">
 <Label htmlFor="settings-languages" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Languages (comma-separated)</Label>
 <Input id="settings-languages" value={languages} onChange={(e) => setLanguages(e.target.value)} placeholder="English, Swahili" className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-[#0D6F73]/30" />
 </div>
 {role === "host" && (
 <div className="space-y-1.5">
 <Label htmlFor="settings-host-type" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Host Type</Label>
 <select
 id="settings-host-type"
 value={hostType}
 onChange={(e) => setHostType(e.target.value)}
 className="h-12 w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
 >
 <option value="local_host">Local Host</option>
 <option value="certified_guide">Certified Guide</option>
 </select>
 </div>
 )}
 <div className="space-y-1.5 sm:col-span-2">
 <Label htmlFor="settings-bio" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Bio</Label>
 <textarea
 id="settings-bio"
 value={bio}
 onChange={(e) => setBio(e.target.value)}
 placeholder="Tell us about yourself..."
 rows={4}
 className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-white min-h-[120px] focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
 />
 </div>

 {/* Social Links */}
 <div className="sm:col-span-2 space-y-3">
 <Label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">Social Links</Label>
 <p className="text-xs text-slate-500 dark:text-slate-400 -mt-1">Add your social profiles (TikTok, Instagram, Facebook, Reddit).</p>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 {[
 { id: "settings-tiktok", label: "TikTok", placeholder: "https://tiktok.com/@yourhandle", value: tiktok, set: setTiktok },
 { id: "settings-instagram", label: "Instagram", placeholder: "https://instagram.com/yourhandle", value: instagram, set: setInstagram },
 { id: "settings-facebook", label: "Facebook", placeholder: "https://facebook.com/yourpage", value: facebook, set: setFacebook },
 { id: "settings-reddit", label: "Reddit", placeholder: "https://reddit.com/u/yourhandle", value: reddit, set: setReddit },
 ].map(({ id, label, placeholder, value, set }) => (
 <div key={id} className="space-y-1">
 <Label htmlFor={id} className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">{label}</Label>
 <Input
 id={id}
 type="text"
 placeholder={placeholder}
 value={value}
 onChange={(e) => set(e.target.value)}
 className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-[#0D6F73]/30"
 />
 </div>
 ))}
 </div>
 </div>
 </div>
 </div>
 )}

 {activeTab === "interests" && (
 <div className="space-y-5">
 <h2 className="text-lg font-bold text-foreground">Your Interests</h2>
 <p className="text-sm text-muted-foreground">Select the types of experiences you enjoy most.</p>
 <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
 {INTEREST_OPTIONS.map((opt) => (
 <button
 key={opt.value}
 type="button"
 onClick={() => toggleInterest(opt.value)}
 className={cn(
 "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all",
 interests.includes(opt.value)
 ? "border-primary bg-primary/10 text-primary"
 : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
 )}
 >
 {opt.label}
 </button>
 ))}
 </div>
 </div>
 )}

 {activeTab === "notifications" && (
 <div className="space-y-5">
 <h2 className="text-lg font-bold text-foreground">Notification Preferences</h2>
 <div className="space-y-4">
 {[
 { id: "email-notifs", label: "Email Notifications", desc: "Receive booking updates and offers by email", value: emailNotifs, set: setEmailNotifs },
 { id: "inapp-notifs", label: "In-App Notifications", desc: "Get real-time alerts within the app", value: inAppNotifs, set: setInAppNotifs },
 ].map((item) => (
 <div key={item.id} className="flex items-start justify-between rounded-xl border border-border/50 bg-card shadow-modern px-5 py-4">
 <div>
 <p className="text-sm font-semibold text-foreground">{item.label}</p>
 <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
 </div>
 <button
 type="button"
 onClick={() => item.set(!item.value)}
 className={cn(
 "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
 item.value ? "bg-primary" : "bg-muted"
 )}
 >
 <span
 className={cn(
 "pointer-events-none inline-block size-5 rounded-full bg-white shadow-lg transition-transform duration-200",
 item.value ? "translate-x-5" : "translate-x-0"
 )}
 />
 </button>
 </div>
 ))}
 </div>
 </div>
 )}

 {activeTab === "privacy" && (
 <div className="space-y-5">
 <h2 className="text-lg font-bold text-foreground">Privacy & Data Settings</h2>
 
 {/* Public Profile toggle */}
 <div className="flex items-start justify-between rounded-xl border border-border/50 bg-card shadow-modern px-5 py-4">
 <div>
 <p className="text-sm font-semibold text-foreground">
 {role === "host" ? "Public Host Profile" : publicProfile ? "Public Account" : "Private Account"}
 </p>
 <p className="text-xs text-muted-foreground mt-0.5">
 {role === "host"
 ? "Host accounts are always public so travelers can discover and book your tours."
 : publicProfile
 ? "Anyone can follow you and view your posts and journals."
 : "Only approved travel buddies can see your posts and travel journals."}
 </p>
 </div>
 {role !== "host" ? (
 <Switch
 checked={publicProfile}
 onCheckedChange={async (nextPublic) => {
 setPublicProfile(nextPublic)
 if (userId) {
 try {
 await supabase.from("profiles").update({ is_private: !nextPublic }).eq("id", userId)
 toast.success(
 nextPublic
 ? "Account is now Public. Posts and journals are visible to all travelers."
 : "Account is now Private. Posts and journals are only visible to approved travel buddies."
 )
 } catch (err) {
 console.error("Failed to update privacy:", err)
 }
 }
 }}
 />
 ) : (
 <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
 Always Public
 </span>
 )}
 </div>

 {/* Direct Messaging Permissions */}
 <div className="rounded-xl border border-border/50 bg-card shadow-modern p-5 space-y-3">
 <div>
 <p className="text-sm font-semibold text-foreground">Direct Messaging Privacy</p>
 <p className="text-xs text-muted-foreground mt-0.5">
 Control who can initiate new direct conversations with you.
 </p>
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
 {[
 { id: "everyone", label: "Everyone", desc: "Any registered traveler or host on Ausaguide" },
 { id: "followers", label: "Connections Only", desc: "People you follow & approved travel buddies" },
 { id: "bookings", label: "Bookings Only", desc: "Users with active or confirmed tours" },
 ].map((opt) => (
 <button
 key={opt.id}
 type="button"
 onClick={async () => {
 setDmPrivacy(opt.id as any)
 if (userId) {
 localStorage.setItem(`user_dm_privacy_${userId}`, opt.id)
 try {
 await supabase.from("profiles").update({ direct_messages_permission: opt.id } as any).eq("id", userId)
 } catch {}
 toast.success(`Direct message privacy set to: ${opt.label}`)
 }
 }}
 className={cn(
 "flex flex-col text-left p-3.5 rounded-xl border text-xs transition-all cursor-pointer",
 dmPrivacy === opt.id
 ? "border-primary bg-primary/10 text-primary font-semibold ring-1 ring-primary"
 : "border-border/70 hover:border-primary/40 bg-card text-foreground"
 )}
 >
 <span className="font-bold text-sm text-foreground">{opt.label}</span>
 <span className="text-[11px] text-muted-foreground mt-1 leading-relaxed">{opt.desc}</span>
 </button>
 ))}
 </div>
 </div>

 {/* WhatsApp-Style Read Receipts Toggle */}
 <div className="flex items-start justify-between rounded-xl border border-border/50 bg-card shadow-modern px-5 py-4">
 <div>
 <p className="text-sm font-semibold text-foreground">Read Receipts</p>
 <p className="text-xs text-muted-foreground mt-0.5">
 Show double blue checkmarks when you have read messages.
 </p>
 </div>
 <button
 type="button"
 onClick={() => {
 const next = !readReceipts
 setReadReceipts(next)
 if (userId) {
 localStorage.setItem(`user_read_receipts_${userId}`, String(next))
 toast.success(next ? "Read receipts enabled" : "Read receipts disabled")
 }
 }}
 className={cn(
 "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
 readReceipts ? "bg-primary" : "bg-muted"
 )}
 >
 <span
 className={cn(
 "pointer-events-none inline-block size-5 rounded-full bg-white shadow-lg transition-transform duration-200",
 readReceipts ? "translate-x-5" : "translate-x-0"
 )}
 />
 </button>
 </div>

 {/* GDPR Tools */}
 <div className="rounded-xl border border-border/60 bg-muted/10 p-5 space-y-4">
 <div>
 <h3 className="text-sm font-semibold text-foreground">Personal Data Management (GDPR / CCPA)</h3>
 <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
 Manage your data and privacy preferences. You can request a download of all your accumulated data or request complete deletion of your account.
 </p>
 </div>
 <div className="flex flex-col sm:flex-row gap-3 pt-2">
 <Button 
 type="button" 
 onClick={handleExportData} 
 disabled={exporting}
 className="text-xs w-full sm:w-auto"
 >
 {exporting ? "Exporting Data..." : "Export My Data"}
 </Button>
 <Button 
 type="button" 
 variant="destructive" 
 onClick={() => setDeleteConfirmOpen(true)} 
 className="text-xs w-full sm:w-auto"
 >
 Delete My Data
 </Button>
 </div>
 </div>

 {/* Deletion confirmation modal */}
 {deleteConfirmOpen && (
 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
 <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
 {deleteStep === 1 ? (
 <>
 <div className="space-y-1">
 <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Step 1 of 2</span>
 <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Why are you leaving?</h3>
 <p className="text-xs text-slate-500 dark:text-slate-400">
 Help us improve AusaGuide before you permanently delete your account.
 </p>
 </div>
 <div className="space-y-2">
 {[
 "I'm taking a break from traveling",
 "Privacy or data concerns",
 "Didn't find the tours I was looking for",
 "Other reason",
 ].map((reason) => (
 <label
 key={reason}
 className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/60 cursor-pointer"
 >
 <input
 type="radio"
 name="delete-reason"
 checked={deleteReason === reason}
 onChange={() => setDeleteReason(reason)}
 className="accent-[#0D6F73] size-4"
 />
 <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{reason}</span>
 </label>
 ))}
 </div>
 <div className="flex justify-end gap-3 pt-1">
 <Button
 type="button"
 variant="outline"
 onClick={() => { setDeleteConfirmOpen(false); setDeleteStep(1) }}
 className="min-h-[48px] rounded-full text-xs"
 >
 Cancel
 </Button>
 <Button
 type="button"
 variant="destructive"
 onClick={() => setDeleteStep(2)}
 className="min-h-[48px] rounded-full text-xs bg-red-600 hover:bg-red-700 text-white"
 >
 Continue
 </Button>
 </div>
 </>
 ) : (
 <div className="text-center space-y-5">
 <div className="size-16 rounded-full bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
 <Trash2 className="size-7" />
 </div>
 <div className="space-y-2">
 <span className="text-[11px] font-bold uppercase tracking-wider text-red-500">Step 2 of 2 · Permanent Action</span>
 <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Delete Account?</h3>
 <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
 Are you sure? This will permanently erase your profile, bookings, messages, posts, and travel journals.
 </p>
 </div>
 <div className="flex justify-center gap-3 pt-1">
 <Button
 type="button"
 variant="outline"
 onClick={() => { setDeleteConfirmOpen(false); setDeleteStep(1) }}
 disabled={deleting}
 className="flex-1 min-h-[48px] rounded-full text-xs"
 >
 Cancel
 </Button>
 <Button
 type="button"
 variant="destructive"
 onClick={handleDeleteAccount}
 disabled={deleting}
 className="flex-1 min-h-[48px] rounded-full text-xs bg-red-600 hover:bg-red-700 text-white"
 >
 {deleting ? "Deleting..." : "Confirm"}
 </Button>
 </div>
 </div>
 )}
 </div>
 </div>
 )}
 </div>
 )}

 {activeTab === "security" && (
 <div className="space-y-6">
 <div className="flex items-center gap-3 border-b border-border/40 pb-4">
 <Shield className="size-5 text-primary" />
 <div>
 <h2 className="text-lg font-bold text-foreground">Security Settings</h2>
 <p className="text-xs text-muted-foreground">Manage your two-factor authentication and account security.</p>
 </div>
 </div>

 {/* 2FA Status */}
 <div className="rounded-xl border border-border/60 bg-muted/20 p-5 space-y-4">
 <div className="flex items-center justify-between">
 <div>
 <h3 className="text-sm font-semibold text-foreground">Two-Factor Authentication (2FA)</h3>
 <p className="text-xs text-muted-foreground mt-0.5">
 Secure your account using an authenticator app (Google Authenticator, Microsoft Authenticator, etc.)
 </p>
 </div>
 <Badge variant={twoFactorEnabled ? "default" : "secondary"}>
 {twoFactorEnabled ? "Enabled" : "Disabled"}
 </Badge>
 </div>

 {!twoFactorEnabled && !setupMode && (
 <Button type="button" onClick={handleStartSetup2FA} className="text-xs">
 Enable 2FA
 </Button>
 )}

 {twoFactorEnabled && (
 <Button type="button" variant="destructive" onClick={handleDisable2FA} className="text-xs">
 Disable 2FA
 </Button>
 )}
 </div>

 {/* 2FA Setup Mode */}
 {setupMode && (
 <div className="rounded-xl border border-border/60 bg-muted/20 p-5 space-y-5">
 <h3 className="text-sm font-semibold text-foreground">Configure Authenticator App</h3>
 <p className="text-xs text-muted-foreground leading-relaxed">
 1. Scan this QR code or manually enter the secret key in your authenticator app.
 </p>

 <div className="flex flex-col sm:flex-row items-center gap-6 justify-center py-2 bg-card shadow-modern rounded-lg p-4">
 {/* QR Code */}
 <div className="bg-white p-2.5 rounded-lg shrink-0">
 <img loading="lazy" decoding="async"
 src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
 `otpauth://totp/Ausaguide:${email}?secret=${tempSecret}&issuer=Ausaguide`
 )}`}
 alt="2FA QR Code"
 className="size-[150px]"
 />
 </div>

 {/* Secret Key text */}
 <div className="space-y-2 text-center sm:text-left flex-1">
 <p className="text-xs font-semibold text-foreground uppercase tracking-wider">Secret Key</p>
 <div className="flex items-center justify-center sm:justify-start gap-2">
 <code className="bg-background border border-border px-2.5 py-1 rounded text-xs select-all text-primary font-mono tracking-widest break-all">
 {tempSecret}
 </code>
 </div>
 <p className="text-[11px] text-muted-foreground leading-relaxed">
 Issuer: Ausaguide <br />
 Account: {email}
 </p>
 </div>
 </div>

 <div className="space-y-2.5 border-t border-border/40 pt-4">
 <Label htmlFor="verification-code" className="text-xs font-semibold text-foreground">
 2. Verify Code
 </Label>
 <p className="text-xs text-muted-foreground">
 Enter the 6-digit verification code generated by your app:
 </p>
 <OtpInput
 value={otpCode}
 onChange={setOtpCode}
 onComplete={handleConfirm2FA}
 onResend={handleResend2FA}
 loading={verifyLoading}
 success={verifySuccess}
 error={verifyError}
 />
 </div>
 </div>
 )}

 {/* Backup Codes Display */}
 {showBackupCodes && twoFactorBackupCodes.length > 0 && (
 <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5 space-y-4">
 <h3 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
 <Shield className="size-4 text-amber-500" /> Save Your Backup Recovery Codes
 </h3>
 <p className="text-xs text-muted-foreground leading-relaxed">
 If you lose your authenticator app device, you can use these backup codes to log in to your account.
 Each backup code is single-use only. Save them in a secure place.
 </p>
 <div className="grid grid-cols-2 gap-2 max-w-sm py-2">
 {twoFactorBackupCodes.map((code, idx) => (
 <code key={idx} className="bg-background border border-border px-3 py-1.5 rounded text-xs font-mono tracking-widest text-center select-all">
 {code}
 </code>
 ))}
 </div>
 </div>
 )}
 </div>
 )}


 {activeTab === "payout" && (
 <div className="space-y-6">
 <div className="flex items-center gap-3 border-b border-border/40 pb-4">
 <DollarSign className="size-5 text-primary" />
 <div>
 <h2 className="text-lg font-bold text-foreground">Payout Settings</h2>
 <p className="text-xs text-muted-foreground">Configure how you receive your tour earnings.</p>
 </div>
 </div>

 <div className="space-y-4">
 <div className="space-y-1.5">
 <Label htmlFor="payout-method">Payout Method</Label>
 <select
 id="payout-method"
 value={payoutMethod}
 onChange={(e) => setPayoutMethod(e.target.value)}
 className="flex h-12 w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
 >
 <option value="mpesa">M-Pesa (Mobile Money)</option>
 <option value="bank">Bank Transfer</option>
 </select>
 </div>

                 {/* Explanatory Banner */}
                <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-4 space-y-1">
                  <p className="text-xs font-semibold text-teal-300">Ausaguide Host Payout Policy</p>
                  <p className="text-xs text-white/90 leading-relaxed font-medium">
                    This is the M-Pesa number where we will send your 80% earnings. Ensure it is registered to your name.
                  </p>
                </div>

                {/* Login Phone reference */}
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Account Login Phone:</span>
                  <span className="font-semibold text-white">{phone || "Not set in Profile"}</span>
                </div>

                {payoutMethod === "mpesa" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="payout-phone">Payout M-Pesa Phone Number (if different from login phone)</Label>
                    <Input
                      id="payout-phone"
                      type="tel"
                      value={payoutPhone}
                      onChange={(e) => setPayoutPhone(e.target.value)}
                      placeholder="+254 700 000 000"
                      required
                      className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      This is the M-Pesa number where we will send your 80% earnings. Ensure it is registered to your name. If left blank, your account phone will be used.
                    </p>
                  </div>
                ) : (
 <div className="grid gap-4 sm:grid-cols-2">
 <div className="space-y-1.5 sm:col-span-2">
 <Label htmlFor="payout-bank">Bank Name</Label>
 <Input
 id="payout-bank"
 value={payoutBankName}
 onChange={(e) => setPayoutBankName(e.target.value)}
 placeholder="e.g. KCB Bank Kenya"
 required
 className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white"
 />
 </div>
 <div className="space-y-1.5">
 <Label htmlFor="payout-acc-no">Account Number</Label>
 <Input
 id="payout-acc-no"
 value={payoutAccountNo}
 onChange={(e) => setPayoutAccountNo(e.target.value)}
 placeholder="Bank account number"
 required
 className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white"
 />
 </div>
 <div className="space-y-1.5">
 <Label htmlFor="payout-acc-name">Account Holder Name</Label>
 <Input
 id="payout-acc-name"
 value={payoutAccountName}
 onChange={(e) => setPayoutAccountName(e.target.value)}
 placeholder="Full name on bank record"
 required
 className="h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white"
 />
 </div>
 </div>
 )}
 </div>
 </div>
 )}

 {activeTab === "tours" && (
 <div className="space-y-6">
 <div className="flex items-center gap-3 border-b border-border/40 pb-4">
 <MapPin className="size-5 text-primary" />
 <div>
 <h2 className="text-lg font-bold text-foreground">Tour Management</h2>
 <p className="text-xs text-muted-foreground">Quick access links to manage your listed tour experiences.</p>
 </div>
 </div>

 <div className="grid gap-4 sm:grid-cols-2 pt-2">
 <div className="rounded-xl border border-border bg-card shadow-modern p-5 space-y-3 flex flex-col justify-between">
 <div>
 <h3 className="text-sm font-semibold text-foreground">My Tour Listings</h3>
 <p className="text-xs text-muted-foreground mt-1">
 View and update your active tours, review pricing plans, and toggle visibility states.
 </p>
 </div>
 <Button 
 type="button" 
 onClick={() => navigate("/host/tours")} 
 className="text-xs w-full flex items-center justify-center gap-1.5"
 >
 <span>Manage Listings</span>
 <ExternalLink className="size-3" />
 </Button>
 </div>

 <div className="rounded-xl border border-border bg-card shadow-modern p-5 space-y-3 flex flex-col justify-between">
 <div>
 <h3 className="text-sm font-semibold text-foreground">Create New Experience</h3>
 <p className="text-xs text-muted-foreground mt-1">
 List a new local tour, street food crawl, or cultural safari in Nairobi.
 </p>
 </div>
 <Button 
 type="button" 
 onClick={() => navigate("/host/tours/new")} 
 className="text-xs w-full flex items-center justify-center gap-1.5 bg-[#0D6F73] hover:bg-[#095457] text-white font-medium"
 >
 <span>Add New Tour</span>
 <ExternalLink className="size-3" />
 </Button>
 </div>
 </div>
 </div>
 )}

 {activeTab === "verification" && role === "host" && (
 <div className="space-y-6">
 <div>
 <h2 className="text-lg font-bold text-foreground">Verified Guide Badge</h2>
 <p className="text-xs text-muted-foreground mt-1">
 Stand out to travelers with a Verified Guide badge on your profile and tours.
 </p>
 </div>

 {isVerifiedGuide ? (
 <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 flex items-start gap-4">
 <BadgeCheck className="size-8 text-emerald-400 shrink-0 mt-0.5" />
 <div>
 <h3 className="text-base font-bold text-emerald-300">You are a Verified Guide</h3>
 <p className="text-xs text-emerald-200/80 mt-1">
 Your guide credentials have been approved by our team. Your Verified Guide badge is visible on your public host profile and tour listings.
 </p>
 </div>
 </div>
 ) : verificationStatus === "pending_review" ? (
 <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4">
 <Clock className="size-8 text-amber-400 shrink-0 mt-0.5" />
 <div>
 <h3 className="text-base font-bold text-amber-300">Application Under Review</h3>
 <p className="text-xs text-amber-200/80 mt-1">
 We have received your guide licence and our team is reviewing it. You will be notified as soon as your Verified Guide badge is approved.
 </p>
 </div>
 </div>
 ) : (
 <div className="rounded-xl border border-border bg-card shadow-modern p-6 space-y-5">
 <div className="space-y-1.5">
 <h3 className="text-sm font-semibold text-foreground">Apply for Verified Guide</h3>
 <p className="text-xs text-muted-foreground leading-relaxed">
 Upload your official guide licence (e.g., TRA or KPSGA certificate) for manual review. You can continue hosting and publishing tours while your application is reviewed.
 </p>
 </div>

 <div className="space-y-2">
 <Label htmlFor="guide-licence-upload" className="text-xs font-semibold text-foreground">
 Guide Licence (PDF, JPG, or PNG)
 </Label>
 <input
 id="guide-licence-upload"
 type="file"
 accept=".pdf,image/*"
 onChange={(e) => setVerifyLicenceFile(e.target.files?.[0] || null)}
 className="block w-full text-xs text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/15 file:text-primary hover:file:bg-primary/25 cursor-pointer"
 />
 {verifyLicenceFile && (
 <p className="text-xs text-teal">Selected: {verifyLicenceFile.name}</p>
 )}
 </div>

 <Button
 type="button"
 disabled={applyingForVerification || !verifyLicenceFile || !userId}
 onClick={async () => {
 if (!userId || !verifyLicenceFile) return
 setApplyingForVerification(true)
 try {
 const ext = verifyLicenceFile.name.split(".").pop() || "pdf"
 const filePath = `${userId}/guide-licence-${Date.now()}.${ext}`
 const { error: uploadError } = await supabase.storage
 .from("licenses")
 .upload(filePath, verifyLicenceFile, { upsert: true })

 if (uploadError) throw uploadError

 const { data: publicUrlData } = supabase.storage
 .from("licenses")
 .getPublicUrl(filePath)

 const { error: updateErr } = await supabase
 .from("profiles")
 .update({
 verification_status: "pending_review",
 license_status: "pending",
 certificate_url: publicUrlData.publicUrl,
 })
 .eq("id", userId)

 if (updateErr) throw updateErr

 setVerificationStatus("pending_review")
 setVerifyLicenceFile(null)
 toast.success("Verification application submitted! Our team will review your licence shortly.")
 } catch (err: any) {
 console.error("Verification application failed:", err)
 toast.error(err?.message || "Failed to submit verification application.")
 } finally {
 setApplyingForVerification(false)
 }
 }}
 className="rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white gap-2"
 >
 <Upload className="size-4" />
 {applyingForVerification ? "Submitting..." : "Submit Application"}
 </Button>
 </div>
 )}
 </div>
 )}

 {activeTab !== "security" && activeTab !== "tours" && activeTab !== "verification" && (
 <div className="mt-8 flex items-center justify-end gap-3 pt-6 border-t border-slate-100">
 {saved && (
 <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0D6F73]">
 <CheckCircle2 className="size-4" />
 Changes saved!
 </span>
 )}
 <Button type="submit" className="bg-[#0D6F73] hover:bg-[#095457] text-white min-h-[48px] rounded-full font-bold px-8 active:scale-95 transition-transform">
 Save Changes
 </Button>
 </div>
 )}

 {role !== "host" && (
 <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
 <div>
 <p className="text-xs font-bold text-slate-900 dark:text-white">Become a Host</p>
 <p className="text-xs text-slate-500 dark:text-slate-400">
 Share local Kenyan experiences and earn M-Pesa payouts while keeping your past trips.
 </p>
 </div>
 <button
 type="button"
 onClick={() => setBecomeHostOpen(true)}
 className="min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 text-xs font-bold inline-flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0"
 >
 Become a Host
 </button>
 </div>
 )}

 <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
 <div>
 <p className="text-xs font-bold text-slate-900 dark:text-white">Account Deletion</p>
 <p className="text-xs text-slate-500 dark:text-slate-400">
 Permanently remove your profile, auth record, and associated data.
 </p>
 </div>
 <button
 type="button"
 onClick={() => setDeleteConfirmOpen(true)}
 className="min-h-[48px] px-6 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold inline-flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0"
 >
 Delete Account
 </button>
 </div>
 </form>

 {becomeHostOpen && (
 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
 <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
 <div className="space-y-2">
 <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Become a Host?</h3>
 <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
 Are you sure you want to become a Host? You&rsquo;ll keep your past trips, but will need to set up your M-Pesa payout details.
 </p>
 </div>
 <div className="flex justify-end gap-3 pt-1">
 <Button
 type="button"
 variant="outline"
 onClick={() => setBecomeHostOpen(false)}
 disabled={requestingHost}
 className="min-h-[48px] rounded-full text-xs"
 >
 Cancel
 </Button>
 <Button
 type="button"
 onClick={handleRequestBecomeHost}
 disabled={requestingHost}
 className="min-h-[48px] rounded-full text-xs bg-[#0D6F73] hover:bg-[#095457] text-white"
 >
 {requestingHost ? "Sending..." : "Confirm Request"}
 </Button>
 </div>
 </div>
 </div>
 )}

 {deleteConfirmOpen && activeTab !== "privacy" && (
 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
 <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
 {deleteStep === 1 ? (
 <>
 <div className="space-y-1">
 <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Step 1 of 2</span>
 <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Why are you leaving?</h3>
 <p className="text-xs text-slate-500 dark:text-slate-400">
 Help us improve AusaGuide before you permanently delete your account.
 </p>
 </div>
 <div className="space-y-2">
 {[
 "I'm taking a break from traveling",
 "Privacy or data concerns",
 "Didn't find the tours I was looking for",
 "Other reason",
 ].map((reason) => (
 <label
 key={reason}
 className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/60 cursor-pointer"
 >
 <input
 type="radio"
 name="delete-reason-bottom"
 checked={deleteReason === reason}
 onChange={() => setDeleteReason(reason)}
 className="accent-[#0D6F73] size-4"
 />
 <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{reason}</span>
 </label>
 ))}
 </div>
 <div className="flex justify-end gap-3 pt-1">
 <Button
 type="button"
 variant="outline"
 onClick={() => { setDeleteConfirmOpen(false); setDeleteStep(1) }}
 className="min-h-[48px] rounded-full text-xs active:scale-95 transition-transform"
 >
 Cancel
 </Button>
 <Button
 type="button"
 variant="destructive"
 onClick={() => setDeleteStep(2)}
 className="min-h-[48px] rounded-full text-xs bg-red-600 hover:bg-red-700 text-white active:scale-95 transition-transform"
 >
 Continue
 </Button>
 </div>
 </>
 ) : (
 <div className="text-center space-y-5">
 <div className="size-16 rounded-full bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
 <Trash2 className="size-7" />
 </div>
 <div className="space-y-2">
 <span className="text-[11px] font-bold uppercase tracking-wider text-red-500">Step 2 of 2 · Permanent Action</span>
 <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Delete Account?</h3>
 <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
 Are you sure? This will permanently erase your profile, bookings, messages, posts, and travel journals.
 </p>
 </div>
 <div className="flex justify-center gap-3 pt-1">
 <Button
 type="button"
 variant="outline"
 onClick={() => { setDeleteConfirmOpen(false); setDeleteStep(1) }}
 disabled={deleting}
 className="flex-1 min-h-[48px] rounded-full text-xs active:scale-95 transition-transform"
 >
 Cancel
 </Button>
 <Button
 type="button"
 variant="destructive"
 onClick={handleDeleteAccount}
 disabled={deleting}
 className="flex-1 min-h-[48px] rounded-full text-xs bg-red-600 hover:bg-red-700 text-white active:scale-95 transition-transform"
 >
 {deleting ? "Deleting..." : "Confirm"}
 </Button>
 </div>
 </div>
 )}
 </div>
 </div>
 )}
 </div>
 </div>
 </div>
 )
}
