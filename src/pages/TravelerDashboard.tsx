import { useEffect, useState, useCallback, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  Calendar,
  TrendingUp,
  CheckCircle2,
  Pencil,
  ShieldCheck,
  PiggyBank,
  ArrowRight,
} from "lucide-react"
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { StatCard } from "@/components/dashboard/StatCard"
import { supabase } from "@/lib/supabase"
import type { Booking } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { SkeletonDashboard } from "@/components/ui/Skeleton"
import { toast } from "sonner"

const ACTIVITY_MOCK_DATA = [
  { month: "Jul", hours: 4 },
  { month: "Aug", hours: 7 },
  { month: "Sep", hours: 5 },
  { month: "Oct", hours: 10 },
  { month: "Nov", hours: 14 },
  { month: "Dec", hours: 11 },
]

const PIE_COLORS = ["#0D6F73", "#F4A261", "#599D9C", "#168A8F"]

export default function TravelerDashboard() {
  const navigate = useNavigate()
  const userId = localStorage.getItem("user_id")

  const [fullName, setFullName] = useState<string>(
    () => localStorage.getItem("user_name") || "Explorer"
  )
  const [email, setEmail] = useState<string>("")
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [travelInterests, setTravelInterests] = useState<string[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!userId) {
      setError("Please log in to view your dashboard.")
      setLoading(false)
      return
    }

    try {
      const [profileRes, bookingsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name, email, avatar_url, travel_interests, best_travel_days")
          .eq("id", userId)
          .maybeSingle(),
        supabase
          .from("bookings")
          .select("id, status, total_price")
          .eq("guest_id", userId),
      ])

      console.log("[TravelerDashboard] profile:", profileRes.data)

      if (profileRes.data) {
        if (profileRes.data.full_name) setFullName(profileRes.data.full_name)
        if (profileRes.data.email) setEmail(profileRes.data.email)
        if (profileRes.data.avatar_url) setAvatarUrl(profileRes.data.avatar_url)
        if (Array.isArray((profileRes.data as any).travel_interests)) {
          setTravelInterests((profileRes.data as any).travel_interests)
        }
      }

      if (bookingsRes.error) throw bookingsRes.error
      setBookings((bookingsRes.data as unknown as Booking[]) ?? [])
    } catch (err: any) {
      console.error("[TravelerDashboard] load error:", err)
      setError(err?.message ?? "Failed to load dashboard data.")
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !userId) return
    try {
      const ext = file.name.split(".").pop() || "jpg"
      const path = `avatars/${userId}-${Date.now()}.${ext}`
      const { error: uploadErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true })
      if (uploadErr) throw uploadErr

      const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path)
      await supabase
        .from("profiles")
        .update({ avatar_url: pub.publicUrl })
        .eq("id", userId)

      setAvatarUrl(pub.publicUrl)
      toast.success("Profile picture updated!")
    } catch (err: any) {
      toast.error(err?.message || "Could not upload profile picture.")
    }
  }

  // ── Derived stats ──────────────────────────────────────────────────────────
  const upcomingTrips = useMemo(
    () => bookings.filter((b) => b.status === "confirmed" || b.status === "pending").length,
    [bookings]
  )
  const completedTours = useMemo(
    () => bookings.filter((b) => b.status === "completed").length,
    [bookings]
  )
  const totalSpent = useMemo(
    () =>
      bookings
        .filter((b) => b.status === "completed" || b.status === "confirmed")
        .reduce((sum, b) => sum + (b.total_price ?? 0), 0),
    [bookings]
  )

  const pieData = useMemo(() => {
    if (travelInterests.length > 1) {
      const weight = Math.round(100 / travelInterests.length)
      return travelInterests.map((name) => ({ name, value: weight }))
    }
    return [
      { name: "Safari", value: 50 },
      { name: "Beach", value: 30 },
      { name: "Culture", value: 20 },
    ]
  }, [travelInterests])

  if (loading) {
    return (
      <div className="p-6">
        <SkeletonDashboard role="traveler" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-lg font-semibold text-slate-900">{error}</p>
        <Button onClick={() => navigate("/auth")} className="rounded-full bg-[#0D6F73] text-white">
          Go to Login
        </Button>
      </div>
    )
  }

  const initials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="space-y-6 pb-16">
      {/* ── Top Row: Profile Header Card ── */}
      <div className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="size-16 rounded-full object-cover border-2 border-[#0D6F73]/20 shrink-0"
            />
          ) : (
            <div className="size-16 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] font-black text-lg flex items-center justify-center shrink-0">
              {initials || "EX"}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-slate-900">
                {fullName}
              </h1>
              <label
                title="Update Profile Picture"
                className="inline-flex items-center justify-center size-7 rounded-full bg-slate-100 hover:bg-[#0D6F73]/10 text-slate-600 hover:text-[#0D6F73] cursor-pointer transition-all"
              >
                <Pencil className="size-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
            {email && <p className="text-sm text-slate-500">{email}</p>}
          </div>
        </div>

        <Link to="/tours" className="sm:ml-auto">
          <Button className="rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold px-5 min-h-[48px]">
            Explore Tours
            <ArrowRight className="size-3.5 ml-1.5" />
          </Button>
        </Link>
      </div>

      {/* ── 3 Stat Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/financials" className="block group">
          <StatCard
            icon={TrendingUp}
            label="Total Spent"
            value={`KSh ${totalSpent.toLocaleString()}`}
            subtitle="View financial overview →"
            className="cursor-pointer group-hover:bg-slate-50"
          />
        </Link>

        <Link to="/my-tours" className="block group">
          <StatCard
            icon={Calendar}
            label="Upcoming Trips"
            value={upcomingTrips.toString()}
            subtitle="View scheduled tours →"
            className="cursor-pointer group-hover:bg-slate-50"
          />
        </Link>

        <Link to="/my-tours" className="block group">
          <StatCard
            icon={CheckCircle2}
            label="Completed"
            value={completedTours.toString()}
            accent
            subtitle="Past experiences →"
            className="cursor-pointer group-hover:bg-slate-50"
          />
        </Link>
      </div>

      {/* ── Middle Row: Analytics Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Card: Travel Activity */}
        <div className="lg:col-span-2 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white border border-slate-200/80 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Travel Activity</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Active hours exploring &amp; booking live tours
              </p>
            </div>
            <span className="text-xs font-bold text-[#0D6F73] bg-[#0D6F73]/10 px-3 py-1 rounded-full">
              Last 6 Months
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ACTIVITY_MOCK_DATA} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="travelActivityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D6F73" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0D6F73" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#0D6F73" strokeOpacity={0.08} />
                <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "16px",
                    border: "1px solid rgba(13,111,115,0.15)",
                    backgroundColor: "#FAF9F6",
                  }}
                />
                <Area
                  type="linear"
                  dataKey="hours"
                  stroke="#0D6F73"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#0D6F73", strokeWidth: 2, stroke: "#ffffff" }}
                  activeDot={{ r: 6, fill: "#F4A261", strokeWidth: 2, stroke: "#ffffff" }}
                  fillOpacity={1}
                  fill="url(#travelActivityGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Card: Tour Interests PieChart */}
        <div className="lg:col-span-1 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white border border-slate-200/80 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Tour Interests</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Based on your traveler profile
            </p>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={4}
                >
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 text-xs font-semibold text-slate-600">
            {pieData.map((entry, idx) => (
              <div key={entry.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {entry.name}
                </span>
                <span className="font-bold text-slate-900">{entry.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Bottom Card: Value Saved with AusaGuide ── */}
      <Link
        to="/financials"
        className="block rounded-3xl p-6 shadow-sm bg-gradient-to-r from-[#0D6F73] to-[#138A8F] text-white hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="size-7 text-[#F4A261]" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white/80">
                Value Saved with AusaGuide
              </p>
              <p className="text-3xl font-black text-white mt-0.5">KES 15,000</p>
              <p className="text-xs text-white/80 mt-0.5">
                By verifying destinations live before booking.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 text-xs font-bold self-start sm:self-auto">
            <PiggyBank className="size-4 text-[#F4A261]" />
            See Breakdown →
          </span>
        </div>
      </Link>
    </div>
  )
}
