import { useEffect, useState, useCallback, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import { format } from "date-fns/format"
import {
  Plus,
  DollarSign,
  Calendar,
  Clock,
  TrendingUp,
  ArrowRight,
  Inbox,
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
          .select("*, tour:tours(id, title, cover_image_url, location)")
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

  // ── Earnings chart data ────────────────────────────────────────────────────
  const earningsChartData: ChartPoint[] = useMemo(() => {
    const paid = bookings.filter(
      (b) => b.host_paid === true && (b.host_payout_amount ?? 0) > 0
    )
    if (paid.length === 0) return []

    const grouped = new Map<string, number>()
    const sorted = [...paid].sort(
      (a, b) =>
        new Date(a.host_payout_at || a.booking_date).getTime() -
        new Date(b.host_payout_at || b.booking_date).getTime()
    )

    for (const b of sorted) {
      const label = format(
        new Date(b.host_payout_at || b.booking_date),
        "MMM d"
      )
      grouped.set(label, (grouped.get(label) ?? 0) + (b.host_payout_amount ?? 0))
    }

    return Array.from(grouped.entries()).map(([date, earnings]) => ({
      date,
      earnings,
    }))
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
    <div className="space-y-8 px-1 pb-16">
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

        <Link to="/host/tours/new">
          <Button className="rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold px-5 h-11 shadow-md transition-all">
            <Plus className="size-4 mr-1.5" />
            Create Tour
          </Button>
        </Link>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

      {/* ── Earnings AreaChart ── */}
      <div className="rounded-3xl bg-[#FAF9F6] border border-[#0D6F73]/10 shadow-[0_10px_30px_-10px_rgba(13,111,115,0.10)] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="size-5 text-[#0D6F73]" />
              Earnings Overview
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Completed host payouts over time
            </p>
          </div>
          <Link to="/host/earnings">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full text-[#0D6F73] font-semibold hover:bg-[#0D6F73]/10"
            >
              Full earnings
              <ArrowRight className="size-4 ml-1" />
            </Button>
          </Link>
        </div>

        {earningsChartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center gap-3 rounded-2xl border border-dashed border-[#0D6F73]/20 bg-white/50">
            <div className="size-12 rounded-2xl bg-[#0D6F73]/10 flex items-center justify-center">
              <TrendingUp className="size-5 text-[#0D6F73]" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">No payout history yet</p>
              <p className="text-sm text-slate-500 mt-0.5 max-w-sm">
                Once guests complete your tours and payouts are released, your earnings trend will appear here.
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
                    <stop offset="5%" stopColor="#0D6F73" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0D6F73" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#0D6F73" strokeOpacity={0.1} />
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
                    border: "1px solid rgba(13,111,115,0.15)",
                    backgroundColor: "#FAF9F6",
                    color: "#0f172a",
                    boxShadow: "0 10px 30px -10px rgba(13,111,115,0.18)",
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
                  fillOpacity={1}
                  fill="url(#hostEarningsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* ── Pending Requests ── */}
      <div className="rounded-3xl bg-[#FAF9F6] border border-[#0D6F73]/10 shadow-[0_10px_30px_-10px_rgba(13,111,115,0.10)] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#0D6F73]/10 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Pending Requests</h2>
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

        <div className="p-4 sm:p-6 space-y-3">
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
      </div>

      {/* ── Upcoming Tours ── */}
      <div className="rounded-3xl bg-[#FAF9F6] border border-[#0D6F73]/10 shadow-[0_10px_30px_-10px_rgba(13,111,115,0.10)] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#0D6F73]/10">
          <h2 className="text-lg font-bold text-slate-900">Upcoming Tours</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Confirmed guests scheduled for your experiences
          </p>
        </div>

        <div className="p-4 sm:p-6 space-y-3">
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
      </div>
    </div>
  )
}
