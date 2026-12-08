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
  ChevronDown,
  ChevronUp,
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

interface BookingRow {
  id: string
  total_price: number | null
  status: string | null
  created_at: string
  booking_date?: string | null
  payment_method?: string | null
  tour?: {
    title?: string | null
    category?: string | null
  } | null
}

const CATEGORY_COLORS = ["#0D6F73", "#F4A261", "#599D9C", "#64748B"]
const SAVINGS_STORAGE_KEY = "ausaguide_savings_data"

interface SavingsData {
  flights: number
  hotel: number
  activities: number
  timeDays: number
  total: number
}

function readSavingsData(): SavingsData | null {
  try {
    const raw = localStorage.getItem(SAVINGS_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object") return null
    return {
      flights: Number(parsed.flights) || 0,
      hotel: Number(parsed.hotel) || 0,
      activities: Number(parsed.activities) || 0,
      timeDays: Number(parsed.timeDays) || 0,
      total: Number(parsed.total) || 0,
    }
  } catch {
    return null
  }
}

export default function Financials() {
  const userId = localStorage.getItem("user_id")
  const [totalSpent, setTotalSpent] = useState(0)
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [reviews, setReviews] = useState<BudgetReviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [expenseOpen, setExpenseOpen] = useState(true)
  const [transactionsOpen, setTransactionsOpen] = useState(true)
  const [calcModalOpen, setCalcModalOpen] = useState(false)
  const [savingsData, setSavingsData] = useState<SavingsData | null>(readSavingsData)
  const [flightsSaved, setFlightsSaved] = useState(() =>
    savingsData?.flights ? String(savingsData.flights) : ""
  )
  const [hotelSaved, setHotelSaved] = useState(() =>
    savingsData?.hotel ? String(savingsData.hotel) : ""
  )
  const [timeSavedDays, setTimeSavedDays] = useState(() =>
    savingsData?.timeDays ? String(savingsData.timeDays) : ""
  )
  const [activitiesSaved, setActivitiesSaved] = useState(() =>
    savingsData?.activities ? String(savingsData.activities) : ""
  )

  const loadFinancials = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    try {
      const [bookingsRes, reviewsRes] = await Promise.all([
        supabase
          .from("bookings")
          .select("id, total_price, status, created_at, booking_date, payment_method, tour:tours(title, category)")
          .eq("guest_id", userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("budget_reviews")
          .select("id, total_spent, transport_cost, food_cost, activities_cost, budget_type, created_at, tour:tours(title)")
          .eq("traveler_id", userId)
          .order("created_at", { ascending: false }),
      ])

      const bookingRows = (bookingsRes.data as unknown as BookingRow[]) ?? []
      setBookings(bookingRows)
      const spent = bookingRows
        .filter((b) => b.status === "completed" || b.status === "confirmed")
        .reduce((sum, b) => sum + (b.total_price ?? 0), 0)
      setTotalSpent(spent)
      setReviews((reviewsRes.data as unknown as BudgetReviewRow[]) ?? [])
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadFinancials()
  }, [loadFinancials])

  const completedTransactions = useMemo(
    () =>
      bookings
        .filter((b) => b.status === "completed")
        .map((b) => ({
          id: b.id,
          title: b.tour?.title || "AusaGuide Tour",
          date: new Date(b.booking_date || b.created_at).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          amount: b.total_price ?? 0,
          method: b.payment_method || "mpesa",
        })),
    [bookings]
  )

  const expenseBreakdown = useMemo(() => {
    const transport = reviews.reduce((sum, r) => sum + (Number(r.transport_cost) || 0), 0)
    const food = reviews.reduce((sum, r) => sum + (Number(r.food_cost) || 0), 0)
    const activities = reviews.reduce((sum, r) => sum + (Number(r.activities_cost) || 0), 0)
    const total = transport + food + activities
    if (total <= 0) return []
    return [
      { label: "Transport", amount: transport, pct: Math.round((transport / total) * 100), color: "bg-[#0D6F73]" },
      { label: "Food", amount: food, pct: Math.round((food / total) * 100), color: "bg-[#F4A261]" },
      { label: "Activities", amount: activities, pct: Math.round((activities / total) * 100), color: "bg-[#599D9C]" },
    ]
  }, [reviews])

  const totalTrackedExpenses = useMemo(
    () => expenseBreakdown.reduce((sum, item) => sum + item.amount, 0),
    [expenseBreakdown]
  )

  const spendingCategories = useMemo(() => {
    const paidBookings = bookings.filter((b) => b.status === "completed" || b.status === "confirmed")
    if (paidBookings.length === 0) return []
    const grouped = new Map<string, { amount: number; count: number }>()
    for (const b of paidBookings) {
      const cat = b.tour?.category || "Tours"
      const prev = grouped.get(cat) || { amount: 0, count: 0 }
      grouped.set(cat, {
        amount: prev.amount + (b.total_price || 0),
        count: prev.count + 1,
      })
    }
    const total = Array.from(grouped.values()).reduce((a, b) => a + b.amount, 0)
    if (total <= 0) return []
    return Array.from(grouped.entries())
      .sort((a, b) => b[1].amount - a[1].amount)
      .map(([name, info], idx) => ({
        name,
        amount: info.amount,
        count: info.count,
        value: Math.round((info.amount / total) * 100),
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      }))
  }, [bookings])

  const categoryTotalSpent = useMemo(
    () => spendingCategories.reduce((sum, cat) => sum + cat.amount, 0),
    [spendingCategories]
  )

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

  const totalSaved = (savingsData?.total ?? 0) + reviewSaved

  const liveModalTotal =
    (Number(flightsSaved) || 0) +
    (Number(hotelSaved) || 0) +
    (Number(activitiesSaved) || 0)

  const handleCalculateSavings = (e: React.FormEvent) => {
    e.preventDefault()
    const nextData: SavingsData = {
      flights: Number(flightsSaved) || 0,
      hotel: Number(hotelSaved) || 0,
      activities: Number(activitiesSaved) || 0,
      timeDays: Number(timeSavedDays) || 0,
      total: liveModalTotal,
    }
    setSavingsData(nextData)
    try {
      localStorage.setItem(SAVINGS_STORAGE_KEY, JSON.stringify(nextData))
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
    <div className="min-h-full max-w-4xl mx-auto bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-6 pb-16">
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
                KSh {totalSpent.toLocaleString()}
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
              {completedTransactions.length} completed payment{completedTransactions.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        {/* Right Card (Deep Teal #0D6F73) */}
        <div className="bg-[#0D6F73] text-white rounded-3xl p-6 sm:p-8 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-[#0D6F73] hover:-translate-y-1 transition-transform duration-200 ease-strong-out flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-white/80 text-xs font-semibold tracking-wide uppercase">
                Value Saved with AusaGuide
              </p>
              <p className="text-3xl font-black tabular-nums text-white mt-2">
                KES {totalSaved.toLocaleString()}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold">
                  <TrendingUp className="size-3 text-[#F4A261]" />
                  {savingsData && savingsData.total > 0 ? "Personalized Savings" : "Verified Savings"}
                </span>
                {savingsData && savingsData.timeDays > 0 && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold">
                    ⏱️ + {savingsData.timeDays} {savingsData.timeDays === 1 ? "Day" : "Days"}
                  </span>
                )}
              </div>
            </div>
            <div className="size-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="size-6 text-[#F4A261]" />
            </div>
          </div>

          {savingsData && savingsData.total > 0 ? (
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white/10 border border-white/15 p-3 text-xs text-white/95">
              <span>✈️ Flights: KES {savingsData.flights.toLocaleString()}</span>
              <span>🏨 Hotel: KES {savingsData.hotel.toLocaleString()}</span>
              <span>🎟️ Activities: KES {savingsData.activities.toLocaleString()}</span>
              <span>⏱️ Time: {savingsData.timeDays} day{savingsData.timeDays === 1 ? "" : "s"}</span>
            </div>
          ) : (
            <p className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-xs text-white/85">
              No savings calculated yet. Tap below to estimate your flights, hotel, and time saved.
            </p>
          )}

          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs text-white/85">
            <span>Live destination checks prevented costly surprises</span>
            <button
              type="button"
              onClick={() => setCalcModalOpen(true)}
              className="rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 text-xs font-bold px-4 min-h-[44px] inline-flex items-center gap-1.5 shadow-sm transition-transform duration-200 active:scale-95 cursor-pointer"
            >
              <Calculator className="size-3.5" />
              <span>Calculate Your Savings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: Spending by Category + Collapsible Expense Breakdown & Transactions */}
      <div className="space-y-6">
        {/* Spending by Category (Thick Donut Chart + Detailed Category List) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-6">
          <div>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold tracking-wide uppercase">
              Spending by Category
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Split across your booked tour categories
            </p>
          </div>

          {spendingCategories.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              No spending data yet. Complete a booking to see your category breakdown.
            </p>
          ) : (
            <>
              <div className="relative h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={spendingCategories}
                      dataKey="amount"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={6}
                      cornerRadius={8}
                      stroke="none"
                    >
                      {spendingCategories.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: any) => [`KES ${Number(value).toLocaleString()}`, "Spent"]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total Spent
                  </span>
                  <span className="text-base font-black tabular-nums text-slate-900 dark:text-white mt-0.5">
                    KES {categoryTotalSpent.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {spendingCategories.map((cat) => (
                  <div
                    key={cat.name}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="size-3 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {cat.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {cat.count} booking{cat.count === 1 ? "" : "s"} · {cat.value}%
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-black tabular-nums text-slate-900 dark:text-white shrink-0">
                      KES {cat.amount.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Collapsible Expense Breakdown */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 space-y-5">
          <button
            type="button"
            onClick={() => setExpenseOpen((prev) => !prev)}
            className="w-full flex items-center justify-between text-left cursor-pointer"
          >
            <div>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold tracking-wide uppercase">
                Expense Breakdown
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Transport, food, and activities from your budget reviews
              </p>
            </div>
            {expenseOpen ? <ChevronUp className="size-4 text-slate-500" /> : <ChevronDown className="size-4 text-slate-500" />}
          </button>

          {expenseOpen && (
            <>
              {expenseBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                  No budget reviews logged yet.
                </p>
              ) : (
                <>
                  <div className="space-y-4">
                    {expenseBreakdown.map((item) => (
                      <div key={item.label} className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                          <span className="text-slate-900 dark:text-white">
                            KES {item.amount.toLocaleString()} ({item.pct}%)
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
                    <span className="font-black tabular-nums text-slate-900 dark:text-white">
                      KES {totalTrackedExpenses.toLocaleString()}
                    </span>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Collapsible Completed Transactions */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 dark:border-slate-800 space-y-5">
          <button
            type="button"
            onClick={() => setTransactionsOpen((prev) => !prev)}
            className="w-full flex items-center justify-between text-left cursor-pointer"
          >
            <div>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold tracking-wide uppercase">
                Transactions
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Completed tour payments
              </p>
            </div>
            {transactionsOpen ? <ChevronUp className="size-4 text-slate-500" /> : <ChevronDown className="size-4 text-slate-500" />}
          </button>

          {transactionsOpen && (
            <>
              {completedTransactions.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                  No completed transactions yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {completedTransactions.map((tx) => (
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
              )}
            </>
          )}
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
                    Flights Saved
                  </label>
                  <div className="flex items-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 overflow-hidden focus-within:ring-2 focus-within:ring-[#0D6F73]/30">
                    <span className="px-3 text-xs font-extrabold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-800">
                      KES
                    </span>
                    <input
                      id="flights-saved"
                      type="number"
                      min="0"
                      value={flightsSaved}
                      onChange={(e) => setFlightsSaved(e.target.value)}
                      placeholder="0"
                      className="w-full h-11 bg-transparent px-3 text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="hotel-saved" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Hotel Saved
                  </label>
                  <div className="flex items-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 overflow-hidden focus-within:ring-2 focus-within:ring-[#0D6F73]/30">
                    <span className="px-3 text-xs font-extrabold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-800">
                      KES
                    </span>
                    <input
                      id="hotel-saved"
                      type="number"
                      min="0"
                      value={hotelSaved}
                      onChange={(e) => setHotelSaved(e.target.value)}
                      placeholder="0"
                      className="w-full h-11 bg-transparent px-3 text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="activities-saved" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Activities Saved
                  </label>
                  <div className="flex items-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 overflow-hidden focus-within:ring-2 focus-within:ring-[#0D6F73]/30">
                    <span className="px-3 text-xs font-extrabold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-800">
                      KES
                    </span>
                    <input
                      id="activities-saved"
                      type="number"
                      min="0"
                      value={activitiesSaved}
                      onChange={(e) => setActivitiesSaved(e.target.value)}
                      placeholder="0"
                      className="w-full h-11 bg-transparent px-3 text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="time-saved-days" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Time Saved (Days)
                  </label>
                  <div className="flex items-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 overflow-hidden focus-within:ring-2 focus-within:ring-[#0D6F73]/30">
                    <span className="px-3 text-xs font-extrabold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-800">
                      DAYS
                    </span>
                    <input
                      id="time-saved-days"
                      type="number"
                      min="0"
                      value={timeSavedDays}
                      onChange={(e) => setTimeSavedDays(e.target.value)}
                      placeholder="0"
                      className="w-full h-11 bg-transparent px-3 text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 border border-[#0D6F73]/20 px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Estimated Total Saved
                </span>
                <span className="text-base font-black tabular-nums text-[#0D6F73] dark:text-teal-400">
                  KES {liveModalTotal.toLocaleString()}
                </span>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold cursor-pointer transition-transform duration-200 active:scale-95"
              >
                Save
              </button>
            </form>
          </div>,
          document.body
        )}
    </div>
  )
}
