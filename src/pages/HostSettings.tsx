import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { BadgeCheck, Camera, LifeBuoy, Loader2, LogOut, Moon, Save, ShieldCheck, Sun } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { formatMpesaPhone } from "@/lib/utils"
import { SkeletonDashboard } from "@/components/ui/Skeleton"
import { Switch } from "@/components/ui/switch"
import { useTheme } from "@/contexts/ThemeContext"

export default function HostSettings() {
  const { theme, toggleTheme } = useTheme()
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement | null>(null)

  const [mpesaPhone, setMpesaPhone] = useState("")
  const [businessName, setBusinessName] = useState("")
  const [fullName, setFullName] = useState("")
  const [location, setLocation] = useState("")
  const [bio, setBio] = useState("")
  const [hostStatus, setHostStatus] = useState<"none" | "local_host" | "certified_guide">("local_host")
  const [traLicenseNumber, setTraLicenseNumber] = useState("")
  const [submittedTraLicense, setSubmittedTraLicense] = useState("")
  const [submittingTra, setSubmittingTra] = useState(false)

  useEffect(() => {
    let active = true
    async function loadProfile() {
      try {
        const { data: authData } = await supabase.auth.getUser()
        const uid = authData.user?.id || localStorage.getItem("user_id")
        if (!uid) {
          if (active) setLoading(false)
          return
        }
        if (active) setUserId(uid)

        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, avatar_url, bio, location, mpesa_phone, phone, business_name, host_status, tra_license_number")
          .eq("id", uid)
          .maybeSingle()

        if (!active) return
        setAvatarUrl((profile as any)?.avatar_url || null)
        const resolvedStatus =
          (profile as any)?.host_status === "certified_guide"
            ? "certified_guide"
            : "local_host"
        setHostStatus(resolvedStatus)
        setTraLicenseNumber((profile as any)?.tra_license_number || "")
        setSubmittedTraLicense((profile as any)?.tra_license_number || "")
        setFullName(profile?.full_name || localStorage.getItem("user_name") || "")
        setLocation(profile?.location || "")
        setBio(profile?.bio || "")
        setMpesaPhone((profile as any)?.mpesa_phone || profile?.phone || "")
        setBusinessName(
          (profile as any)?.business_name ||
            localStorage.getItem(`host_business_name_${uid}`) ||
            ""
        )
      } catch (err) {
        console.error("[HostSettings] load error:", err)
        toast.error("Failed to load host settings.")
      } finally {
        if (active) setLoading(false)
      }
    }
    loadProfile()
    return () => {
      active = false
    }
  }, [])

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !userId) return
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5MB or smaller.")
      return
    }

    const previousUrl = avatarUrl
    const previewUrl = URL.createObjectURL(file)
    setAvatarUrl(previewUrl)
    setUploadingAvatar(true)
    try {
      const ext = file.name.split(".").pop() || "jpg"
      const path = `${userId}/avatar-${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true })
      if (uploadError) throw uploadError

      const publicUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl
      const { data: updated, error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", userId)
        .select("id, avatar_url")
        .single()
      if (updateError || !updated) throw updateError ?? new Error("Could not update profile avatar")

      setAvatarUrl(updated.avatar_url)
      toast.success("Profile photo updated!")
    } catch (err: any) {
      console.error("[HostSettings] avatar upload error:", err)
      setAvatarUrl(previousUrl)
      toast.error(err?.message || "Failed to upload profile photo.")
    } finally {
      setUploadingAvatar(false)
      if (avatarInputRef.current) avatarInputRef.current.value = ""
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!userId) {
      toast.error("Please sign in to save settings.")
      return
    }

    const formattedPhone = mpesaPhone.trim() ? formatMpesaPhone(mpesaPhone) : null

    setSaving(true)
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim() || null,
          location: location.trim() || null,
          bio: bio.trim() || null,
          mpesa_phone: formattedPhone,
          phone: formattedPhone,
          business_name: businessName.trim() || null,
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", userId)

      if (error) throw error
      if (formattedPhone) setMpesaPhone(formattedPhone)

      if (fullName.trim()) {
        localStorage.setItem("user_name", fullName.trim())
      }
      localStorage.setItem(`host_business_name_${userId}`, businessName.trim())

      toast.success("Host settings saved!")
    } catch (err: any) {
      console.error("[HostSettings] save error:", err)
      toast.error(err?.message || "Failed to save host settings.")
    } finally {
      setSaving(false)
    }
  }

  async function handleSubmitCertification() {
    if (!userId) {
      toast.error("Please sign in to submit your TRA license.")
      return
    }
    const cleanTra = traLicenseNumber.trim()
    if (!cleanTra) {
      toast.error("Please enter your TRA License Number.")
      return
    }

    setSubmittingTra(true)
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          tra_license_number: cleanTra,
          host_status: "local_host",
          updated_at: new Date().toISOString(),
        } as any)
        .eq("id", userId)

      if (error) throw error
      setSubmittedTraLicense(cleanTra)
      toast.success("Submitted! Admin will verify your TRA license shortly.")
    } catch (err: any) {
      console.error("[HostSettings] TRA submit error:", err)
      toast.error(err?.message || "Failed to submit TRA license.")
    } finally {
      setSubmittingTra(false)
    }
  }

  if (loading) {
    return <SkeletonDashboard />
  }

  return (
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white pb-16">
      <form onSubmit={handleSave} className="max-w-4xl space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Host Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure your M-Pesa payout destination, public host profile, and theme preferences.
          </p>
        </div>

        {/* Profile Photo */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative size-20 rounded-2xl overflow-hidden bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center border border-slate-200 dark:border-white/10 shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt={fullName || "Host avatar"} className="h-full w-full object-cover" />
            ) : (
              <span className="text-xl font-black">
                {(fullName || "H")
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0].toUpperCase())
                  .join("")}
              </span>
            )}
            {uploadingAvatar && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <Loader2 className="size-5 animate-spin text-white" />
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Profile Photo</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">JPG or PNG up to 5MB. Shown on your tours and host profile.</p>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-full border border-slate-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white hover:border-[#0D6F73] active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
            >
              {uploadingAvatar ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
              <span>{uploadingAvatar ? "Uploading..." : "Change Photo"}</span>
            </button>
          </div>
        </section>

        {/* Section 1: Payout Details */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Payout Details
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Where your tour earnings are settled automatically.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 text-xs font-bold">
              M-Pesa Express
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label
                htmlFor="mpesa-phone"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                M-Pesa Phone Number
              </label>
              <input
                id="mpesa-phone"
                type="tel"
                value={mpesaPhone}
                onChange={(e) => setMpesaPhone(e.target.value)}
                placeholder="0712 345 678"
                className="w-full h-12 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Enter your M-Pesa number (e.g., 0712345678). We will automatically format it.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="business-name"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Business Name
              </label>
              <input
                id="business-name"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Your registered or display business name"
                className="w-full h-12 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Profile Info */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Profile Info
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Visible to travelers on your tour pages and host profile.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label
                htmlFor="host-name"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Name
              </label>
              <input
                id="host-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full h-12 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="host-location"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Location
              </label>
              <input
                id="host-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Nairobi, Kenya"
                className="w-full h-12 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="host-bio"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Bio
            </label>
            <textarea
              id="host-bio"
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell travelers about your background and guiding style..."
              className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
            />
          </div>
        </section>

        {/* Section 2.5: Become a Certified Guide (shown for Local Hosts) */}
        {hostStatus === "local_host" && (
          <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="size-10 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                  <BadgeCheck className="size-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Become a Certified Guide
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Submit your Tourism Regulatory Authority (TRA) license number to unlock in-person physical tours.
                  </p>
                </div>
              </div>

              {submittedTraLicense && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-bold shrink-0">
                  <ShieldCheck className="size-3.5" />
                  Pending Review: {submittedTraLicense}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1 space-y-1.5">
                <label
                  htmlFor="tra-license-number"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  TRA License Number
                </label>
                <input
                  id="tra-license-number"
                  type="text"
                  value={traLicenseNumber}
                  onChange={(e) => setTraLicenseNumber(e.target.value)}
                  placeholder="e.g. TRA/KE/2026/00412"
                  className="w-full h-12 px-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
              </div>

              <button
                type="button"
                disabled={submittingTra}
                onClick={handleSubmitCertification}
                className="min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] disabled:opacity-60 text-white text-sm font-bold shadow-sm inline-flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer shrink-0"
              >
                {submittingTra ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                <span>{submittingTra ? "Submitting..." : "Submit for Verification"}</span>
              </button>
            </div>
          </section>
        )}

        {/* Section 3: Theme Toggle & Save */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center shrink-0">
                {theme === "dark" ? <Moon className="size-5" /> : <Sun className="size-5" />}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Dark Mode / Light Mode
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch your workspace appearance between light and dark themes.
                </p>
              </div>
            </div>
            <Switch
              checked={theme === "dark"}
              onCheckedChange={toggleTheme}
              aria-label="Toggle Dark Mode"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/logout"
                className="min-h-[48px] px-5 rounded-full border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <LogOut className="size-4" />
                <span>Log out</span>
              </Link>

              <a
                href="mailto:welcome@ausaguide.com,ausaguides@gmail.com?subject=Host%20Support"
                className="min-h-[48px] px-5 rounded-full border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <LifeBuoy className="size-4" />
                <span>Support</span>
              </a>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] px-8 rounded-full bg-[#0D6F73] hover:bg-[#095457] disabled:opacity-60 text-white text-sm font-bold shadow-sm inline-flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </section>
      </form>
    </div>
  )
}
