import { useEffect, useState, useCallback, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import { format, subMonths } from "date-fns"
import {
  DollarSign,
  Calendar,
  Clock,
  TrendingUp,
  ArrowRight,
  PieChart as PieChartIcon,
} from "lucide-react"
import {
  ResponsiveContainer,
  LineChart,
  Line,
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
import { cn } from "@/lib/utils"

interface ChartPoint {
  date: string
  earnings: number
}

const REVENUE_COLORS = ["#0D6F73", "#F4A261", "#599D9C", "#168A8F"]

export default function HostDashboardOverview() {
  const navigate = useNavigate()
  const hostId = localStorage.getItem("user_id")
  const [hostName, setHostName] = useState<string>(
    () => localStorage.getItem("user_name") || "Host"
  )
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!hostId) {
      setError("Please log in to view your host dashboard.")
      setLoading(false)
      return
    }

    try {
      const [profileRes, bookingsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", hostId)
          .maybeSingle(),
        supabase
          .from("bookings")
          .select("id, status, total_price, booking_date, created_at, guest_name, guest_count, stripe_payment_intent_id, tour:tours(id, title, images, location_name, category, tour_type)")
          .eq("host_id", hostId)
          .order("created_at", { ascending: false }),
      ])

      if (profileRes.data?.full_name) {
        setHostName(profileRes.data.full_name)
      }

      if (bookingsRes.error) throw bookingsRes.error
      setBookings((bookingsRes.data as unknown as Booking[]) ?? [])
    } catch (err: any) {
      console.error("[HostDashboardOverview] load error:", err)
      setError(err?.message ?? "Failed to load host dashboard.")
    } finally {
      setLoading(false)
    }
  }, [hostId])

  useEffect(() => {
    loadData()
  }, [loadData])

  // ── Derived stats ──────────────────────────────────────────────────────────
  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.status === "pending"),
    [bookings]
  )
  const upcomingBookings = useMemo(
    () => bookings.filter((b) => b.status === "confirmed"),
    [bookings]
  )
  const isBookingPaid = (b: any) =>
    Boolean(b.stripe_payment_intent_id) ||
    b.status === "confirmed" ||
    b.status === "completed" ||
    b.status === "paid"

  const getHostPayout = (b: any) => Number(b.total_price ?? 0) * 0.8

  const totalEarnings = useMemo(
    () =>
      bookings
        .filter((b) => isBookingPaid(b))
        .reduce((sum, b) => sum + getHostPayout(b), 0),
    [bookings]
  )

  // ── Earnings LineChart data (last 6 months) ────────────────────────────────
  const earningsChartData: ChartPoint[] = useMemo(() => {
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, idx) => {
      const d = subMonths(now, 5 - idx)
      return {
        key: format(d, "yyyy-MM"),
        date: format(d, "MMM"),
        earnings: 0,
      }
    })
    const monthMap = new Map(months.map((m) => [m.key, m]))

    for (const b of bookings) {
      if (!isBookingPaid(b)) continue
      const d = new Date(b.booking_date || b.created_at)
      const key = format(d, "yyyy-MM")
      const entry = monthMap.get(key)
      if (entry) {
        entry.earnings += getHostPayout(b)
      }
    }

    return months.map(({ date, earnings }) => ({ date, earnings }))
  }, [bookings])

  // ── Revenue Breakdown PieChart data ────────────────────────────────────────
  const revenueBreakdownData = useMemo(() => {
    const buckets = new Map<string, number>()

    for (const b of bookings) {
      if (!isBookingPaid(b)) continue
      const amt = getHostPayout(b)
      if (amt <= 0) continue

      const tourType = (b.tour as any)?.tour_type
      const cat = (b.tour as any)?.category
      const label =
        tourType === "virtual"
          ? "Virtual"
          : cat === "nature" || cat === "adventure"
          ? "Safari"
          : cat === "culture" || cat === "food"
          ? "Culture"
          : "Beach"
      buckets.set(label, (buckets.get(label) ?? 0) + amt)
    }

    if (buckets.size === 0) {
      return [
        { name: "Safari", value: 45, color: REVENUE_COLORS[0] },
        { name: "Beach", value: 30, color: REVENUE_COLORS[1] },
        { name: "Virtual", value: 25, color: REVENUE_COLORS[2] },
      ]
    }

    return Array.from(buckets.entries()).map(([name, value], idx) => ({
      name,
      value,
      color: REVENUE_COLORS[idx % REVENUE_COLORS.length],
    }))
  }, [bookings])

  if (loading) {
    return (
      <div className="animate-in fade-in duration-300 p-6">
        <SkeletonDashboard role="host" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 px-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/80 dark:border-white/10 text-center space-y-4 max-w-md w-full">
          <p className="text-lg font-semibold text-slate-900 dark:text-white">{error}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              onClick={() => {
                setError(null)
                setLoading(true)
                loadData()
              }}
              className="w-full sm:w-auto min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white px-6 font-bold active:scale-95 transition-all"
            >
              Retry
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate("/dashboard")}
              className="w-full sm:w-auto min-h-[48px] rounded-full border border-slate-200 dark:border-white/10 px-6 font-bold active:scale-95 transition-all"
            >
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const firstName = hostName.split(" ")[0] || "Host"

  return (
    <div className="space-y-6 pb-16">
      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your earnings, pending requests, and upcoming tours.
          </p>
        </div>
      </div>

      {/* ── Stats Row (3 Cards) ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          icon={Calendar}
          label="Upcoming Tours"
          value={upcomingBookings.length.toString()}
          subtitle="Confirmed bookings"
        />

        <div className="relative">
          <StatCard
            icon={Clock}
            label="Pending Requests"
            value={pendingBookings.length.toString()}
            accent
            className={cn(
              pendingBookings.length > 0 && "border-2 border-[#F4A261]"
            )}
            subtitle={
              pendingBookings.length > 0
                ? "Awaiting your response"
                : "All caught up"
            }
          />
          {pendingBookings.length > 0 && (
            <span className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-[#F4A261]/20 text-[#b8621d] text-[11px] font-bold">
              Action Needed
            </span>
          )}
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => navigate("/host/earnings")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              navigate("/host/earnings")
            }
          }}
          className="cursor-pointer rounded-3xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/40"
        >
          <StatCard
            icon={DollarSign}
            label="Total Earnings"
            value={`KES ${totalEarnings.toLocaleString()}`}
            subtitle="Paid out to M-Pesa • View details"
          />
        </div>
      </div>

      {/* ── Middle Row (Analytics): Earnings LineChart & Revenue Breakdown PieChart ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (Col-span-2): Earnings Overview LineChart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Last 6 Months
              </p>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-1">
                <TrendingUp className="size-5 text-[#0D6F73]" />
                Earnings Overview
              </h2>
            </div>
            <Link to="/host/earnings">
              <Button
                variant="ghost"
                className="min-h-[48px] rounded-full text-[#0D6F73] font-semibold hover:bg-[#0D6F73]/10 px-4 active:scale-95 transition-transform"
              >
                Full earnings
                <ArrowRight className="size-4 ml-1.5" />
              </Button>
            </Link>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={earningsChartData}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val: number) => `KES ${val.toLocaleString()}`}
                  width={84}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "16px",
                    border: "1px solid #e2e8f0",
                    backgroundColor: "#ffffff",
                    color: "#0f172a",
                    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
                  }}
                  formatter={(value) => [
                    `KES ${Number(value ?? 0).toLocaleString()}`,
                    "Earnings",
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="earnings"
                  stroke="#0D6F73"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#0D6F73", strokeWidth: 2, stroke: "#ffffff" }}
                  activeDot={{ r: 6, fill: "#F4A261", stroke: "#ffffff", strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Revenue Breakdown PieChart */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-black/5 dark:border-white/10 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              By Category
            </p>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-1">
              <PieChartIcon className="size-5 text-[#0D6F73]" />
              Revenue Breakdown
            </h2>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={revenueBreakdownData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={4}
                >
                  {revenueBreakdownData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 text-xs font-semibold text-slate-600 pt-2 border-t border-slate-100">
            {revenueBreakdownData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {bookings.length > 0
                    ? `KES ${item.value.toLocaleString()}`
                    : `${item.value}%`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
