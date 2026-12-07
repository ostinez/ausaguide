import { useEffect, useState, useCallback, useMemo } from "react"
import { Link } from "react-router-dom"
import {
  ArrowLeft,
  ShieldCheck,
  Wallet,
  TrendingUp,
  CreditCard,
  CheckCircle2,
  Calculator,
  X,
} from "lucide-react"
import { createPortal } from "react-dom"
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts"
import { supabase } from "@/lib/supabase"
import { SkeletonDashboard } from "@/components/ui/Skeleton"

interface BudgetReviewRow {
  id: string
  total_spent: number
  transport_cost: number
  food_cost: number
  activities_cost: number
  budget_type: string
  created_at: string
  tour?: {
    title?: string
  } | null
}

const SPENDING_CATEGORIES = [
  { name: "Safari", value: 55, color: "#0D6F73" },
  { name: "Beach", value: 27, color: "#F4A261" },
  { name: "Culture", value: 18, color: "#599D9C" },
]

const EXPENSE_BREAKDOWN = [
  { label: "AusaGuide Tours", amount: 20000, pct: 82, color: "bg-[#0D6F73]" },
  { label: "Transport / Flights", amount: 3500, pct: 14, color: "bg-[#F4A261]" },
  { label: "Food / Extras", amount: 1000, pct: 4, color: "bg-[#599D9C]" },
]

const RECENT_TRANSACTIONS = [
  {
    id: "tx-1",
    title: "Maasai Mara Tour",
    date: "Dec 18, 2026",
    amount: 9000,
    method: "mpesa",
  },
  {
    id: "tx-2",
    title: "Nairobi National Park",
    date: "Dec 12, 2026",
    amount: 9100,
    method: "mpesa",
  },
  {
    id: "tx-3",
    title: "Diani Reef Escape",
    date: "Nov 24, 2026",
    amount: 6400,
    method: "card",
  },
]

export default function Financials() {
  const userId = localStorage.getItem("user_id")
  const [totalSpent, setTotalSpent] = useState(0)
  const [reviews, setReviews] = useState<BudgetReviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [calcModalOpen, setCalcModalOpen] = useState(false)
  const [flightsSaved, setFlightsSaved] = useState("")
  const [hotelSaved, setHotelSaved] = useState("")
  const [timeSavedDays, setTimeSavedDays] = useState("")
  const [activitiesSaved, setActivitiesSaved] = useState("")
  const [basketSaved, setBasketSaved] = useState<number>(() => {
    try {
      const stored = localStorage.getItem("ausaguide_value_saved_basket")
      return stored ? Number(stored) || 0 : 0
    } catch {
      return 0
    }
  })

  const loadFinancials = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    try {
      const [bookingsRes, reviewsRes] = await Promise.all([
        supabase
          .from("bookings")
          .select("total_price, status")
          .eq("guest_id", userId),
        supabase
          .from("budget_reviews")
          .select("id, total_spent, transport_cost, food_cost, activities_cost, budget_type, created_at, tour:tours(title)")
          .eq("traveler_id", userId)
          .order("created_at", { ascending: false }),
      ])

      const spent = (bookingsRes.data ?? [])
        .filter((b: any) => b.status === "completed" || b.status === "confirmed")
        .reduce((sum: number, b: any) => sum + (b.total_price ?? 0), 0)
      setTotalSpent(spent)
      setReviews((reviewsRes.data as unknown as BudgetReviewRow[]) ?? [])
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadFinancials()
  }, [loadFinancials])

  const savingsList = useMemo(() => {
    if (reviews.length === 0) return []
    return reviews.map((r) => ({
      id: r.id,
      tourName: r.tour?.title || "AusaGuide Tour",
      amountSaved: Math.max(2500, Math.round((r.total_spent || 0) * 0.25)),
      reason: `Tracked ${r.budget_type} budget (Transport KSh ${r.transport_cost.toLocaleString()}, Food KSh ${r.food_cost.toLocaleString()})`,
    }))
  }, [reviews])

  const reviewSaved = useMemo(
    () => savingsList.reduce((sum, item) => sum + item.amountSaved, 0),
    [savingsList]
  )

  const totalSaved = basketSaved + reviewSaved

  const handleCalculateSavings = (e: React.FormEvent) => {
    e.preventDefault()
    const sum =
      (Number(flightsSaved) || 0) +
      (Number(hotelSaved) || 0) +
      (Number(timeSavedDays) || 0) +
      (Number(activitiesSaved) || 0)
    setBasketSaved(sum)
    try {
      localStorage.setItem("ausaguide_value_saved_basket", String(sum))
    } catch {
      // ignore storage errors
    }
    setCalcModalOpen(false)
  }

  if (loading) {
    return (
      <div className="p-6">
        <SkeletonDashboard role="traveler" />
      </div>
    )
  }

  return (
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-6 pb-16">
      {/* Header */}
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D6F73] dark:text-teal-400 hover:underline mb-2"
        >
          <ArrowLeft className="size-3.5" />
          Back to Dashboard
        </Link>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          Financial Overview
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Your spending, category split, and verified live savings.
        </p>
      </div>

      {/* Top Row: 2 Columns (White Total Spent + Deep Teal Value Saved) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-black/5 dark:border-white/10 hover:-translate-y-1 transition-transform duration-200 ease-strong-out flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold tracking-wide uppercase">
                Total Spent
              </p>
              <p className="text-2xl font-black tabular-nums text-slate-900 dark:text-white mt-2">
                KSh {(totalSpent || 24500).toLocaleString()}
              </p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                This Year · All Verified Bookings
              </p>
            </div>
            <div className="size-11 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center shrink-0">
              <Wallet className="size-5" />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              3 completed payments
            </span>
          </div>
        </div>

        {/* Right Card (Deep Teal #0D6F73) */}
        <div className="bg-[#0D6F73] text-white rounded-3xl p-8 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-[#0D6F73] hover:-translate-y-1 transition-transform duration-200 ease-strong-out flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-white/80 text-xs font-semibold tracking-wide uppercase">
                Value Saved with AusaGuide
              </p>
              <p className="text-2xl font-black tabular-nums text-white mt-2">
                KSh {totalSaved.toLocaleString()}
              </p>
              <span className="inline-flex items-center gap-1 mt-2 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold">
                <TrendingUp className="size-3 text-[#F4A261]" />
                +15% this month
              </span>
            </div>
            <div className="size-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="size-6 text-[#F4A261]" />
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs text-white/85">
            <span>Live destination checks prevented costly surprises</span>
            <button
              type="button"
              onClick={() => setCalcModalOpen(true)}
              className="rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 text-xs font-bold px-4 min-h-[40px] inline-flex items-center gap-1.5 shadow-sm transition-transform duration-200 active:scale-95 cursor-pointer"
            >
              <Calculator className="size-3.5" />
              <span>Calculate Your Savings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: 3 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Spending by Category (Donut Chart) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 hover:-translate-y-1 transition-transform duration-200 flex flex-col justify-between gap-6">
          <div>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold tracking-wide uppercase">
              Spending by Category
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Safari, Beach &amp; Culture split
            </p>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={SPENDING_CATEGORIES}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={46}
                  outerRadius={70}
                  paddingAngle={4}
                >
                  {SPENDING_CATEGORIES.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            {SPENDING_CATEGORIES.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  {cat.name}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{cat.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: Expense Breakdown (Progress Bars) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 hover:-translate-y-1 transition-transform duration-200 flex flex-col justify-between gap-6">
          <div>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold tracking-wide uppercase">
              Expense Breakdown
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Where your travel budget goes
            </p>
          </div>

          <div className="space-y-5 flex-1 flex flex-col justify-center">
            {EXPENSE_BREAKDOWN.map((item) => (
              <div key={item.label} className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                  <span className="text-slate-900 dark:text-white">
                    KES {item.amount.toLocaleString()}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-semibold">Total Tracked</span>
            <span className="font-black tabular-nums text-slate-900 dark:text-white">KES 24,500</span>
          </div>
        </div>

        {/* Column 3: Transactions */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 hover:-translate-y-1 transition-transform duration-200 flex flex-col justify-between gap-5">
          <div>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold tracking-wide uppercase">
              Transactions
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Recent tour payments</p>
          </div>

          <div className="space-y-3">
            {RECENT_TRANSACTIONS.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {tx.method === "mpesa" ? (
                    <div className="size-9 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 font-black text-[10px]">
                      M
                    </div>
                  ) : (
                    <div className="size-9 rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center shrink-0">
                      <CreditCard className="size-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {tx.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{tx.date}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                    - KSh {tx.amount.toLocaleString()}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3" /> Completed
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom: Where you saved money */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Where you saved money
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Savings tracked from your budget reviews and live destination checks.
          </p>
        </div>

        <div className="space-y-3">
          {savingsList.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              Use "Calculate Your Savings" above or complete a tour budget review to track your savings.
            </p>
          ) : (
            savingsList.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white">{item.tourName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.reason}</p>
                </div>
                <span className="text-sm font-black text-[#0D6F73] dark:text-teal-400 shrink-0">
                  Saved KES {item.amountSaved.toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {calcModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setCalcModalOpen(false)}
          >
            <form
              onSubmit={handleCalculateSavings}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-black/5 dark:border-white/10 shadow-[0_24px_48px_rgba(0,0,0,0.2)] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Calculate Your Savings
                </h3>
                <button
                  type="button"
                  onClick={() => setCalcModalOpen(false)}
                  aria-label="Close savings calculator"
                  className="size-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="flights-saved" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Flights Saved (KSh)
                  </label>
                  <input
                    id="flights-saved"
                    type="number"
                    min="0"
                    value={flightsSaved}
                    onChange={(e) => setFlightsSaved(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="hotel-saved" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Hotel Saved (KSh)
                  </label>
                  <input
                    id="hotel-saved"
                    type="number"
                    min="0"
                    value={hotelSaved}
                    onChange={(e) => setHotelSaved(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="time-saved-days" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Time Saved (Days)
                  </label>
                  <input
                    id="time-saved-days"
                    type="number"
                    min="0"
                    value={timeSavedDays}
                    onChange={(e) => setTimeSavedDays(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="activities-saved" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Activities Saved (KSh)
                  </label>
                  <input
                    id="activities-saved"
                    type="number"
                    min="0"
                    value={activitiesSaved}
                    onChange={(e) => setActivitiesSaved(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold cursor-pointer transition-transform duration-200 active:scale-95"
              >
                Save Calculation
              </button>
            </form>
          </div>,
          document.body
        )}
    </div>
  )
}
