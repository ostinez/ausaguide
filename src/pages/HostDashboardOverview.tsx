import { useEffect, useState, useCallback, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import { format, subMonths } from "date-fns"
import {
  Plus,
  DollarSign,
  Calendar,
  Clock,
  TrendingUp,
  ArrowRight,
  Inbox,
  Wallet,
  MessageSquare,
  CalendarCheck,
} from "lucide-react"
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts"
import { StatCard } from "@/components/dashboard/StatCard"
import { PendingBookingRow } from "@/components/dashboard/PendingBookingRow"
import { BookingRow } from "@/components/dashboard/BookingRow"
import { supabase } from "@/lib/supabase"
import { updateBookingStatus } from "@/lib/api/bookings"
import type { Booking, BookingStatus } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { SkeletonDashboard } from "@/components/ui/Skeleton"
import { toast } from "sonner"

interface ChartPoint {
  date: string
  earnings: number
}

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
          .select("*, tour:tours(id, title, images, location_name)")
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
  const totalEarnings = useMemo(
    () =>
      bookings
        .filter((b) => b.host_paid === true)
        .reduce((sum, b) => sum + (b.host_payout_amount ?? 0), 0),
    [bookings]
  )

  // ── Earnings chart data (last 6 months) ───────────────────────────────────
  const earningsChartData: ChartPoint[] = useMemo(() => {
    const paid = bookings.filter(
      (b) => b.host_paid === true && (b.host_payout_amount ?? 0) > 0
    )
    if (paid.length === 0) return []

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

    for (const b of paid) {
      const d = new Date(b.host_payout_at || b.booking_date)
      const key = format(d, "yyyy-MM")
      const entry = monthMap.get(key)
      if (entry) {
        entry.earnings += b.host_payout_amount ?? 0
      }
    }

    return months.map(({ date, earnings }) => ({ date, earnings }))
  }, [bookings])

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleUpdateStatus = async (
    bookingId: string,
    status: BookingStatus,
    reason?: string
  ) => {
    try {
      const updated = await updateBookingStatus(bookingId, status, reason)
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: updated.status,
                decline_reason: updated.decline_reason,
              }
            : b
        )
      )
      toast.success(
        `Booking ${status === "confirmed" ? "confirmed" : status === "declined" ? "declined" : "updated"} successfully!`
      )
    } catch (err: any) {
      toast.error(err?.message || "Failed to update booking status.")
    }
    loadData()
  }

  const handleChat = (b: Booking) => navigate(`/messages?bookingId=${b.id}`)

  // ── Loading / error states ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="animate-in fade-in duration-300 p-6">
        <SkeletonDashboard role="host" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-lg font-semibold text-slate-900">{error}</p>
        <Button
          onClick={() => navigate("/auth")}
          className="rounded-full bg-[#0D6F73] text-white"
        >
          Go to Login
        </Button>
      </div>
    )
  }

  const firstName = hostName.split(" ")[0] || "Host"

  return (
    <div className="space-y-6 pb-16">
      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Here&apos;s an overview of your payouts, requests, and upcoming tours.
          </p>
        </div>

        <Link to="/host/tours/new" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto min-h-[48px] rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold px-6 shadow-sm transition-all">
            <Plus className="size-4 mr-2" />
            Create Tour
          </Button>
        </Link>
      </div>

      {/* ── Top Row: 3 Stat Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          icon={DollarSign}
          label="Total Earnings"
          value={`KSh ${totalEarnings.toLocaleString()}`}
          subtitle="Paid out to your account"
        />
        <StatCard
          icon={Calendar}
          label="Upcoming Tours"
          value={upcomingBookings.length.toString()}
          subtitle="Confirmed bookings"
        />
        <StatCard
          icon={Clock}
          label="Pending Requests"
          value={pendingBookings.length.toString()}
          accent
          subtitle={
            pendingBookings.length > 0
              ? "Awaiting your response"
              : "All caught up"
          }
        />
      </div>

      {/* ── Middle Row: 6-Month Earnings Chart & Quick Actions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 flex flex-col justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Last 6 Months
              </p>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mt-1">
                <TrendingUp className="size-5 text-[#0D6F73]" />
                Earnings Overview
              </h2>
            </div>
            <Link to="/host/earnings">
              <Button
                variant="ghost"
                className="min-h-[48px] rounded-full text-[#0D6F73] font-semibold hover:bg-[#0D6F73]/10 px-4"
              >
                Full earnings
                <ArrowRight className="size-4 ml-1.5" />
              </Button>
            </Link>
          </div>

          {earningsChartData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-[#FAF9F6]">
              <div className="size-12 rounded-2xl bg-[#0D6F73]/10 flex items-center justify-center">
                <TrendingUp className="size-5 text-[#0D6F73]" />
              </div>
              <div>
                <p className="font-semibold text-slate-800">No payout history yet</p>
                <p className="text-sm text-slate-500 mt-1 max-w-sm">
                  Once guests complete your tours and payouts are released, your 6-month earnings trend will appear here.
                </p>
              </div>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={earningsChartData}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="hostEarningsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D6F73" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0D6F73" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                    tickFormatter={(val: number) => `KSh ${val.toLocaleString()}`}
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
                      `KSh ${Number(value ?? 0).toLocaleString()}`,
                      "Earnings",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="earnings"
                    stroke="#0D6F73"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#0D6F73", strokeWidth: 2, stroke: "#ffffff" }}
                    activeDot={{ r: 6, fill: "#F4A261", stroke: "#ffffff", strokeWidth: 2 }}
                    fillOpacity={1}
                    fill="url(#hostEarningsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Quick Actions Card */}
        <div className="lg:col-span-1 bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 flex flex-col justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Host Shortcuts
            </p>
            <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
            <p className="text-sm text-slate-500">
              Publish a new experience or jump straight to your bookings and payouts.
            </p>
          </div>

          <div className="space-y-3">
            <Link to="/host/tours/new" className="block">
              <Button className="w-full min-h-[48px] rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold shadow-sm transition-all">
                <Plus className="size-4 mr-2" />
                Create Tour
              </Button>
            </Link>

            <Link to="/host/earnings" className="block">
              <Button
                variant="outline"
                className="w-full min-h-[48px] rounded-full border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold justify-between px-5"
              >
                <span className="flex items-center gap-2">
                  <Wallet className="size-4 text-[#0D6F73]" />
                  View M-Pesa Payouts
                </span>
                <ArrowRight className="size-4 text-slate-400" />
              </Button>
            </Link>

            <Link to="/messages" className="block">
              <Button
                variant="outline"
                className="w-full min-h-[48px] rounded-full border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold justify-between px-5"
              >
                <span className="flex items-center gap-2">
                  <MessageSquare className="size-4 text-[#0D6F73]" />
                  Open Guest Chats
                </span>
                <ArrowRight className="size-4 text-slate-400" />
              </Button>
            </Link>

            <Link to="/host/bookings" className="block">
              <Button
                variant="outline"
                className="w-full min-h-[48px] rounded-full border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold justify-between px-5"
              >
                <span className="flex items-center gap-2">
                  <CalendarCheck className="size-4 text-[#0D6F73]" />
                  Manage All Bookings
                </span>
                <ArrowRight className="size-4 text-slate-400" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Bottom Section: Pending Requests & Upcoming Tours ── */}
      <div className="space-y-6">
        {/* Pending Requests */}
        <section className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Action Required
              </p>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                Pending Requests
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Booking requests awaiting your confirmation
              </p>
            </div>
            {pendingBookings.length > 0 && (
              <span className="px-3 py-1 rounded-full bg-[#F4A261]/20 text-[#b8621d] text-xs font-bold">
                {pendingBookings.length} pending
              </span>
            )}
          </div>

          <div className="space-y-4">
            {pendingBookings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
                <div className="size-12 rounded-2xl bg-[#0D6F73]/10 flex items-center justify-center">
                  <Inbox className="size-5 text-[#0D6F73]" />
                </div>
                <p className="font-semibold text-slate-700">No pending requests</p>
                <p className="text-sm text-slate-400">
                  New traveler booking requests will appear here.
                </p>
              </div>
            ) : (
              pendingBookings.map((b) => (
                <PendingBookingRow
                  key={b.id}
                  booking={b}
                  onUpdateStatus={handleUpdateStatus}
                  onChat={handleChat}
                />
              ))
            )}
          </div>
        </section>

        {/* Upcoming Tours */}
        <section className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Schedule
              </p>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                Upcoming Tours
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Confirmed guests scheduled for your experiences
              </p>
            </div>
            {upcomingBookings.length > 0 && (
              <span className="px-3 py-1 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] text-xs font-bold">
                {upcomingBookings.length} confirmed
              </span>
            )}
          </div>

          <div className="space-y-4">
            {upcomingBookings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
                <div className="size-12 rounded-2xl bg-[#0D6F73]/10 flex items-center justify-center">
                  <Calendar className="size-5 text-[#0D6F73]" />
                </div>
                <div>
                  <p className="font-semibold text-slate-700">No upcoming tours yet</p>
                  <p className="text-sm text-slate-400 mt-0.5">
                    Confirmed bookings will show up here.
                  </p>
                </div>
              </div>
            ) : (
              upcomingBookings.map((b) => (
                <BookingRow
                  key={b.id}
                  booking={b}
                  onChat={handleChat}
                  onRefresh={loadData}
                />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
