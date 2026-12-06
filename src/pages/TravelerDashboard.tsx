import { useEffect, useState, useCallback, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  Calendar,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Compass,
  Wallet,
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

const ACTIVITY_DATA = [
  { month: "Jul", hours: 4 },
  { month: "Aug", hours: 7 },
  { month: "Sep", hours: 5 },
  { month: "Oct", hours: 10 },
  { month: "Nov", hours: 14 },
  { month: "Dec", hours: 11 },
]

const TOUR_INTERESTS_DATA = [
  { name: "Safari", value: 45, color: "#0D6F73" },
  { name: "Beach", value: 30, color: "#F4A261" },
  { name: "Culture", value: 25, color: "#599D9C" },
]

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

export default function TravelerDashboard() {
  const navigate = useNavigate()
  const userId = localStorage.getItem("user_id")

  const [fullName, setFullName] = useState<string>(
    () => localStorage.getItem("user_name") || "Explorer"
  )
  const [email, setEmail] = useState<string>("")
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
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
          .select("full_name, email, avatar_url")
          .eq("id", userId)
          .maybeSingle(),
        supabase
          .from("bookings")
          .select("id, status, total_price")
          .eq("guest_id", userId),
      ])

      if (profileRes.data) {
        if (profileRes.data.full_name) setFullName(profileRes.data.full_name)
        if (profileRes.data.email) setEmail(profileRes.data.email)
        if (profileRes.data.avatar_url) setAvatarUrl(profileRes.data.avatar_url)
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

  if (loading) {
    return (
      <div className="p-4 sm:p-6">
        <SkeletonDashboard role="traveler" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-lg font-bold text-slate-900 dark:text-white">{error}</p>
        <Button
          onClick={() => navigate("/auth")}
          className="min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold"
        >
          Go to Log In
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-16">
      {/* ── Top Header: Profile Card ── */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="size-16 rounded-full object-cover border-2 border-[#0D6F73]/20 shrink-0"
            />
          ) : (
            <div className="size-16 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center text-lg font-black shrink-0">
              {getInitials(fullName)}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white truncate">
              {fullName}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {email || "traveler@ausaguide.com"}
            </p>
          </div>
        </div>

        <Link to="/tours" className="w-full sm:w-auto shrink-0">
          <Button className="w-full sm:w-auto min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold active:scale-95 transition-transform">
            <Compass className="size-4 mr-2" />
            Explore Tours
          </Button>
        </Link>
      </div>

      {/* ── Stats Row (3 Cards) ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          icon={Wallet}
          label="Total Spent (KES)"
          value={`KSh ${totalSpent.toLocaleString()}`}
          subtitle="Verified bookings"
        />
        <StatCard
          icon={Calendar}
          label="Upcoming Trips"
          value={upcomingTrips.toString()}
          subtitle="Pending & confirmed"
        />
        <StatCard
          icon={CheckCircle2}
          label="Completed"
          value={completedTours.toString()}
          accent
          subtitle="Experiences finished"
        />
      </div>

      {/* ── Middle Row (2 Columns) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (Col-span-2): Travel Activity AreaChart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="size-5 text-[#0D6F73]" />
                Travel Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hours explored across Kenya (Jul – Dec)
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={ACTIVITY_DATA}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="travelerActivityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D6F73" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0D6F73" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "16px",
                    border: "1px solid #e2e8f0",
                    backgroundColor: "#ffffff",
                    color: "#0f172a",
                    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#0D6F73"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#0D6F73", strokeWidth: 2, stroke: "#ffffff" }}
                  fillOpacity={1}
                  fill="url(#travelerActivityGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Tour Interests Donut Chart */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Tour Interests</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Safari, Beach &amp; Culture breakdown
            </p>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={TOUR_INTERESTS_DATA}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={4}
                >
                  {TOUR_INTERESTS_DATA.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 text-xs font-semibold text-slate-600 pt-2 border-t border-slate-100">
            {TOUR_INTERESTS_DATA.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Bottom Banner: VALUE SAVED WITH AUSAGUIDE ── */}
      <div className="bg-[#0D6F73] text-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="size-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="size-6 text-[#F4A261]" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">
              VALUE SAVED WITH AUSAGUIDE
            </p>
            <p className="text-2xl sm:text-3xl font-black text-white mt-1">
              KSh 37,000
            </p>
            <p className="text-xs text-white/80 mt-0.5">
              Live destination checks prevented costly tourist traps &amp; surprises.
            </p>
          </div>
        </div>

        <Link to="/financials" className="w-full sm:w-auto shrink-0">
          <Button className="w-full sm:w-auto min-h-[48px] px-6 rounded-full bg-white text-[#0D6F73] hover:bg-slate-100 font-bold active:scale-95 transition-transform">
            <span>See Breakdown</span>
            <ArrowRight className="size-4 ml-1.5" />
          </Button>
        </Link>
      </div>
    </div>
  )
}
