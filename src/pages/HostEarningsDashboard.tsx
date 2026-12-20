import { useEffect, useState, useMemo, useCallback } from "react"
import { useNavigate, Link } from "react-router-dom"
import { format, subWeeks, startOfWeek, endOfWeek, parseISO } from "date-fns"
import {
  Wallet,
  CheckCircle2,
  FileSpreadsheet,
  Headphones,
  TrendingUp,
  Download,
  Sparkles,
  RefreshCw,
  PhoneCall,
  Mail,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/Skeleton"
import { supabase } from "@/lib/supabase"
import type { Profile } from "@/lib/types"
import { toast } from "sonner"

// Brand Theme Constants
const BRAND_TEAL = "#0D6F73"
const BRAND_ORANGE = "#F97316"

interface WeeklyEarning {
  week_num: number
  week_label: string
  date_range?: string
  earnings: number
}

interface TourTypeSplit {
  name: string
  value: number
  color?: string
}

interface CompletedTransaction {
  id: string
  guest_name: string
  booking_date: string
  tour_title: string
  tour_type: "virtual" | "in_person" | string
  payout_amount: number
  currency: string
  host_paid: boolean
  status: string
}

function fmtKES(amount: number): string {
  return `KES ${Math.round(amount).toLocaleString()}`
}

function getGreeting(name?: string): string {
  const hour = new Date().getHours()
  const title = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"
  return `${title}, ${name ? name.split(" ")[0] : "Host"}`
}

export default function HostEarningsDashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [hostProfile, setHostProfile] = useState<Profile | null>(null)

  // Metrics Data State
  const [totalEarnings, setTotalEarnings] = useState<number>(0)
  const [availableForPayout, setAvailableForPayout] = useState<number>(0)
  const [weeklyEarnings, setWeeklyEarnings] = useState<WeeklyEarning[]>([])
  const [tourTypeSplit, setTourTypeSplit] = useState<TourTypeSplit[]>([])
  const [recentTransactions, setRecentTransactions] = useState<CompletedTransaction[]>([])

  // Modal Dialogs
  const [statementOpen, setStatementOpen] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)

  const loadData = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const currentUid = session?.user?.id || localStorage.getItem("user_id")

      if (!currentUid) {
        navigate("/auth")
        return
      }

      // 1. Fetch Host Profile
      const { data: prof } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, role, verification_status, is_verified, phone")
        .eq("id", currentUid)
        .maybeSingle()

      if (prof) {
        setHostProfile(prof as Profile)
      }

      // 2. Optimized Fetch: Attempt Supabase Server-Side RPC First
      let rpcSucceeded = false
      try {
        const { data: rpcData, error: rpcError } = await supabase
          .rpc("get_host_earnings_metrics", { p_host_id: currentUid })

        if (!rpcError && rpcData) {
          rpcSucceeded = true
          setTotalEarnings(Number(rpcData.total_earnings || 0))
          setAvailableForPayout(Number(rpcData.available_for_payout || 0))
          setWeeklyEarnings(rpcData.weekly_earnings || [])
          setTourTypeSplit(
            (rpcData.tour_type_split || []).filter((t: any) => t.value > 0)
          )
          setRecentTransactions(rpcData.recent_transactions || [])
        }
      } catch (err) {
        // Non-fatal: fallback to resilient direct query
        console.warn("Server RPC not available, using client-side resilient query:", err)
      }

      // 3. Resilient Fallback: Query bookings table directly if RPC was missing
      if (!rpcSucceeded) {
        const [{ data: bookingsData, error: bError }, { data: payoutsData }] = await Promise.all([
          supabase
            .from("bookings")
            .select(`
              id,
              guest_name,
              booking_date,
              created_at,
              total_price,
              status,
              stripe_payment_intent_id,
              tour:tours (
                id,
                title,
                tour_type,
                currency
              )
            `)
            .eq("host_id", currentUid)
            .in("status", ["confirmed", "completed", "paid"])
            .order("booking_date", { ascending: false }),
          supabase
            .from("payouts")
            .select("id, booking_id, amount, currency, status, payout_method, recipient_phone, gateway_reference, created_at")
            .eq("host_id", currentUid)
            .order("created_at", { ascending: false }),
        ])

        if (bError) throw bError

        const bookings = bookingsData || []
        const payouts = (payoutsData as any[]) || []

        const getHostPayout = (b: any) => Number(b.total_price ?? 0) * 0.8

        // Total Earnings (sum of 80% host share for confirmed/completed/paid bookings)
        const total = bookings.reduce((sum, b: any) => sum + getHostPayout(b), 0)
        setTotalEarnings(total)

        // Available / Pending Payouts from payouts table or completed bookings
        const completedPayoutsSum = payouts
          .filter((p) => p.status === "completed" || p.status === "success")
          .reduce((sum, p) => sum + Number(p.amount ?? 0), 0)
        const pendingPayoutsSum = payouts
          .filter((p) => p.status === "pending")
          .reduce((sum, p) => sum + Number(p.amount ?? 0), 0)
        setAvailableForPayout(
          pendingPayoutsSum > 0 ? pendingPayoutsSum : Math.max(0, total - completedPayoutsSum)
        )

        // 4-Week Rolling Bucket calculation
        const now = new Date()
        const weeksData: WeeklyEarning[] = []
        for (let i = 3; i >= 0; i--) {
          const wStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 })
          const wEnd = endOfWeek(subWeeks(now, i), { weekStartsOn: 1 })
          const weekLabel = `Week ${4 - i}`
          const dateRange = `${format(wStart, "MMM d")} - ${format(wEnd, "MMM d")}`

          const sumInWeek = bookings.reduce((sum, b: any) => {
            const bDate = new Date(b.booking_date || b.created_at)
            if (bDate >= wStart && bDate <= wEnd) {
              return sum + getHostPayout(b)
            }
            return sum
          }, 0)

          weeksData.push({
            week_num: 4 - i,
            week_label: weekLabel,
            date_range: dateRange,
            earnings: sumInWeek,
          })
        }
        setWeeklyEarnings(weeksData)

        // Split between Virtual and Physical Tours
        let physicalSum = 0
        let virtualSum = 0
        bookings.forEach((b: any) => {
          const amt = getHostPayout(b)
          const type = b.tour?.tour_type || "in_person"
          if (type === "virtual") {
            virtualSum += amt
          } else {
            physicalSum += amt
          }
        })

        const split: TourTypeSplit[] = []
        if (physicalSum > 0) split.push({ name: "Physical Tours", value: physicalSum, color: BRAND_TEAL })
        if (virtualSum > 0) split.push({ name: "Virtual Tours", value: virtualSum, color: BRAND_ORANGE })
        setTourTypeSplit(split)

        // Recent Payouts / Transactions list
        const txList: CompletedTransaction[] =
          payouts.length > 0
            ? payouts.slice(0, 10).map((p: any) => ({
                id: p.id,
                guest_name: p.recipient_phone || p.payout_method || "M-Pesa Payout",
                booking_date: p.created_at,
                tour_title: p.gateway_reference || "Payout",
                tour_type: "payout",
                payout_amount: Number(p.amount ?? 0),
                currency: p.currency || "KES",
                host_paid: p.status === "completed" || p.status === "success",
                status: p.status || "pending",
              }))
            : bookings.slice(0, 10).map((b: any) => ({
                id: b.id,
                guest_name: b.guest_name || "Guest Traveler",
                booking_date: b.booking_date || b.created_at,
                tour_title: b.tour?.title || "Kenya Experience Tour",
                tour_type: b.tour?.tour_type || "in_person",
                payout_amount: getHostPayout(b),
                currency: b.tour?.currency || "KES",
                host_paid: b.status === "completed" || Boolean(b.stripe_payment_intent_id),
                status: b.status || "completed",
              }))
        setRecentTransactions(txList)
      }
    } catch (err: any) {
      console.error("Failed to load host earnings:", err)
      toast.error(err.message || "Failed to load host earnings")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [navigate])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadData()
    toast.success("Earnings refreshed")
  }

  // Export Statement CSV
  const handleExportCSV = () => {
    if (recentTransactions.length === 0) {
      toast.info("No transaction history available to export.")
      return
    }

    const headers = ["Booking ID", "Guest Name", "Date", "Tour Experience", "Type", "Payout Amount (KES)", "M-Pesa Payout Status"]
    const rows = recentTransactions.map((tx) => [
      `"${tx.id}"`,
      `"${tx.guest_name}"`,
      `"${format(parseISO(tx.booking_date), "yyyy-MM-dd")}"`,
      `"${tx.tour_title}"`,
      `"${tx.tour_type}"`,
      tx.payout_amount,
      `"${tx.host_paid ? "Paid out to M-Pesa" : "Pending Settlement"}"`,
    ])

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", `Ausaguide_Earnings_Statement_${format(new Date(), "yyyy_MM_dd")}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast.success("Statement CSV downloaded successfully")
    setStatementOpen(false)
  }

  // Fallback pie data if no completed tours yet
  const chartPieData = useMemo(() => {
    if (tourTypeSplit.length > 0) return tourTypeSplit
    return [
      { name: "Physical Tours", value: 1, color: BRAND_TEAL },
      { name: "Virtual Tours", value: 1, color: BRAND_ORANGE },
    ]
  }, [tourTypeSplit])

  // Monthly goal calculation (sum of last 4 weeks vs KSh 50,000 target)
  const monthlyGoal = 50000
  const monthlyEarned = useMemo(() => {
    const weeklySum = weeklyEarnings.reduce((sum, w) => sum + (w.earnings || 0), 0)
    return weeklySum > 0 ? weeklySum : totalEarnings
  }, [weeklyEarnings, totalEarnings])
  const goalPct = Math.min(100, Math.round((monthlyEarned / monthlyGoal) * 100))

  return (
    <div className="space-y-6 pb-16 bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white animate-in fade-in duration-300">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            {loading ? "Host Earnings" : getGreeting(hostProfile?.full_name)}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
            <Sparkles className="size-4 text-[#F4A261]" />
            Host Earnings &amp; M-Pesa Payouts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="min-h-[48px] rounded-full border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold gap-2 px-5"
          >
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
          <Button
            onClick={() => setStatementOpen(true)}
            className="min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold gap-2 px-5"
          >
            <FileSpreadsheet className="size-4" />
            <span>View Statement</span>
          </Button>
        </div>
      </div>

      {/* ── Top Row: Total Earned (Deep Teal) & Pending Payouts (White) ── */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-48 w-full rounded-3xl" />
          <Skeleton className="h-48 w-full rounded-3xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Total Earned - Deep Teal Card */}
          <div className="bg-[#0D6F73] text-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-[#0D6F73] flex flex-col justify-between gap-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Total Earned
                </p>
                <p className="text-3xl sm:text-4xl font-black tabular-nums tracking-tight mt-2">
                  {fmtKES(totalEarnings)}
                </p>
                <p className="text-xs text-white/75 mt-1">
                  Gross revenue from all completed Kenyan experiences
                </p>
              </div>
              <div className="size-12 rounded-2xl bg-white/15 text-white flex items-center justify-center shrink-0">
                <Wallet className="size-5" />
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-3 text-xs text-white/85">
              <span className="flex items-center gap-1.5 font-medium">
                <ShieldCheck className="size-4 text-[#F4A261]" />
                M-Pesa Direct Settlement Active
              </span>
              <span className="text-white/70">Automated</span>
            </div>
          </div>

          {/* Pending Payouts - White / Dark Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-black/5 dark:border-white/10 flex flex-col justify-between gap-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Pending Payouts
                </p>
                <p className="text-3xl sm:text-4xl font-black tabular-nums tracking-tight text-slate-900 dark:text-white mt-2">
                  {fmtKES(availableForPayout)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Settlements dispatched automatically every Friday
                </p>
              </div>
              <div className="size-12 rounded-2xl bg-[#F4A261]/15 text-[#d97d34] dark:text-[#F4A261] flex items-center justify-center shrink-0">
                <TrendingUp className="size-5" />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6F73] dark:text-teal-400">
                <CheckCircle2 className="size-4" />
                Ready for M-Pesa transfer
              </span>
              <a
                href="mailto:welcome@ausaguide.com,ausaguides@gmail.com?subject=Host%20Payout%20Inquiry"
                className="min-h-[48px] rounded-full border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold px-4 inline-flex items-center justify-center transition-colors"
              >
                <Headphones className="size-3.5 mr-1.5" />
                Contact Support
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── Middle Row: This Month's Goal & Recent M-Pesa Payouts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* This Month's Goal */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Monthly Target
            </p>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                This Month&apos;s Goal
              </h2>
              <span className="px-3 py-1 rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 text-xs font-bold">
                {goalPct}% reached
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track your rolling 4-week host earnings against your monthly milestone
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black tabular-nums text-slate-900 dark:text-white">
                {fmtKES(monthlyEarned)}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                of {fmtKES(monthlyGoal)} goal
              </span>
            </div>

            <div className="h-3.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0D6F73] transition-all duration-500"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>

          {/* Weekly & Tour Type Summary */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Experience Breakdown
            </p>
            <div className="grid grid-cols-2 gap-3">
              {chartPieData.map((item) => (
                <div
                  key={item.name}
                  className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 p-3"
                >
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{item.name}</p>
                  <p className="text-sm font-black text-slate-900 dark:text-white mt-1">
                    {tourTypeSplit.length > 0 ? fmtKES(item.value) : "KES 0"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent M-Pesa Payouts */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Settlements
              </p>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                Recent M-Pesa Payouts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Completed tour payouts sent to your M-Pesa number
              </p>
            </div>
            <Badge variant="outline" className="rounded-full text-xs font-semibold border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
              {recentTransactions.length}{" "}
              {recentTransactions.length === 1 ? "payout" : "payouts"}
            </Badge>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-2xl" />
              ))}
            </div>
          ) : recentTransactions.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-sm space-y-2">
              <div className="size-12 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="size-5" />
              </div>
              <p className="font-semibold text-slate-700 dark:text-slate-200">
                No completed M-Pesa payouts yet
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                When guests complete tours with you, M-Pesa payouts appear here immediately.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-4 rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-10 rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {tx.guest_name}
                        </p>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 capitalize shrink-0">
                          {tx.tour_type === "virtual" ? "Virtual" : "Physical"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {tx.tour_title}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                        {format(parseISO(tx.booking_date), "MMM d, yyyy")} • Paid to M-Pesa
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-black text-[#0D6F73] dark:text-teal-400">
                      + {fmtKES(tx.payout_amount)}
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Completed
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Dialog: View Statement ── */}
      <Dialog open={statementOpen} onOpenChange={setStatementOpen}>
        <DialogContent className="rounded-3xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <FileSpreadsheet className="size-5 text-teal-600" />
              Download Host Statement
            </DialogTitle>
            <DialogDescription className="text-xs">
              Generate an official accounting statement in CSV format for tax filings and record-keeping.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3 text-xs">
            <div className="rounded-2xl border border-border/70 p-4 bg-muted/20 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Host:</span>
                <span className="font-bold text-foreground">{hostProfile?.full_name || "Host"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Currency:</span>
                <span className="font-bold text-foreground">Kenyan Shillings (KES)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transactions:</span>
                <span className="font-bold text-foreground">{recentTransactions.length} records</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-border/40">
                <span className="text-muted-foreground">Total Settled:</span>
                <span className="font-black text-emerald-500">{fmtKES(totalEarnings)}</span>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setStatementOpen(false)} className="rounded-xl text-xs">
              Cancel
            </Button>
            <Button
              onClick={handleExportCSV}
              className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold gap-2"
            >
              <Download className="size-4" />
              Export CSV
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Contact Support ── */}
      <Dialog open={supportOpen} onOpenChange={setSupportOpen}>
        <DialogContent className="rounded-3xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Headphones className="size-5 text-orange-500" />
              Host Support & Payout Help
            </DialogTitle>
            <DialogDescription className="text-xs">
              Need assistance with M-Pesa disbursements, custom rates, or accounting queries?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="rounded-2xl border border-border p-4 bg-muted/15 space-y-3">
              <a
                href="mailto:welcome@ausaguide.com,ausaguides@gmail.com?subject=Host%20Payout%20Inquiry"
                className="flex items-center justify-between p-3 rounded-xl bg-card border border-border/60 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Mail className="size-4 text-primary" />
                  <span className="font-semibold text-foreground">Email Support Team</span>
                </div>
                <ExternalLink className="size-3.5 text-muted-foreground" />
              </a>

              <a
                href="tel:+254700000000"
                className="flex items-center justify-between p-3 rounded-xl bg-card border border-border/60 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <PhoneCall className="size-4 text-emerald-500" />
                  <span className="font-semibold text-foreground">Call Host Line (+254)</span>
                </div>
                <ExternalLink className="size-3.5 text-muted-foreground" />
              </a>

              <Link
                to="/help"
                onClick={() => setSupportOpen(false)}
                className="flex items-center justify-between p-3 rounded-xl bg-card border border-border/60 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="size-4 text-teal-600" />
                  <span className="font-semibold text-foreground">Help Center & FAQs</span>
                </div>
                <ChevronRight className="size-3.5 text-muted-foreground" />
              </Link>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSupportOpen(false)} className="rounded-xl text-xs w-full">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
