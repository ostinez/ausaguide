import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Loader2, LogOut, Save } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { SkeletonDashboard } from "@/components/ui/Skeleton"

export default function HostSettings() {
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [mpesaPhone, setMpesaPhone] = useState("")
  const [businessName, setBusinessName] = useState("")
  const [fullName, setFullName] = useState("")
  const [bio, setBio] = useState("")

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
          .select("full_name, bio, mpesa_phone, phone")
          .eq("id", uid)
          .maybeSingle()

        if (!active) return
        setFullName(profile?.full_name || localStorage.getItem("user_name") || "")
        setBio(profile?.bio || "")
        setMpesaPhone((profile as any)?.mpesa_phone || profile?.phone || "")
        setBusinessName(localStorage.getItem(`host_business_name_${uid}`) || "")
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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!userId) {
      toast.error("Please sign in to save settings.")
      return
    }

    setSaving(true)
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim() || null,
          bio: bio.trim() || null,
          mpesa_phone: mpesaPhone.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)

      if (error) throw error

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

  if (loading) {
    return <SkeletonDashboard />
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6 pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
          Host Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure your M-Pesa payout destination and public host profile.
        </p>
      </div>

      {/* Section 1: Payout Details */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Payout Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Where your tour earnings are settled automatically.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] text-xs font-bold">
            M-Pesa Express
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="mpesa-phone" className="block text-xs font-bold text-slate-700">
              M-Pesa Phone Number
            </label>
            <input
              id="mpesa-phone"
              type="tel"
              value={mpesaPhone}
              onChange={(e) => setMpesaPhone(e.target.value)}
              placeholder="+254 7XX XXX XXX"
              className="w-full min-h-[46px] px-4 rounded-2xl border border-slate-200 bg-[#FAF9F6] text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30 focus:border-[#0D6F73]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="business-name" className="block text-xs font-bold text-slate-700">
              Business Name
            </label>
            <input
              id="business-name"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Your registered or display business name"
              className="w-full min-h-[46px] px-4 rounded-2xl border border-slate-200 bg-[#FAF9F6] text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30 focus:border-[#0D6F73]"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Profile Info */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 space-y-5">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-extrabold text-slate-900">Profile Info</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Visible to travelers on your tour pages and host profile.
          </p>
        </div>

        <div className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="host-name" className="block text-xs font-bold text-slate-700">
              Name
            </label>
            <input
              id="host-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full min-h-[46px] px-4 rounded-2xl border border-slate-200 bg-[#FAF9F6] text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30 focus:border-[#0D6F73]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="host-bio" className="block text-xs font-bold text-slate-700">
              Bio
            </label>
            <textarea
              id="host-bio"
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell travelers about your background and guiding style..."
              className="w-full p-4 rounded-2xl border border-slate-200 bg-[#FAF9F6] text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30 focus:border-[#0D6F73]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              to="/logout"
              className="min-h-[48px] px-5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              <LogOut className="size-4" />
              <span>Log out</span>
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] px-7 rounded-full bg-[#0D6F73] hover:bg-[#095659] disabled:opacity-60 text-white text-sm font-bold shadow-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </div>
      </section>
    </form>
  )
}
