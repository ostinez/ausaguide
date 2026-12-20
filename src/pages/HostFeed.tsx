import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { BookOpen, Copy, Eye, Megaphone, Plus, CalendarCheck, Map } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import Feed from "@/pages/Feed"

interface HostTourSummary {
  id: string
  title: string
  views: number | null
  is_published: boolean | null
}

export default function HostFeed() {
  const [tours, setTours] = useState<HostTourSummary[]>([])
  const [selectedTourId, setSelectedTourId] = useState<string>("")
  const [upcomingBookings, setUpcomingBookings] = useState(0)

  useEffect(() => {
    let active = true
    async function loadStats() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || !active) return

      const [toursRes, bookingsRes] = await Promise.all([
        supabase
          .from("tours")
          .select("id, title, views, is_published")
          .eq("host_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("bookings")
          .select("id, status, booking_date")
          .eq("host_id", user.id)
          .in("status", ["confirmed", "paid"]),
      ])

      if (!active) return
      const tourList = (toursRes.data as HostTourSummary[]) ?? []
      setTours(tourList)
      const firstPublished = tourList.find((t) => t.is_published)
      if (firstPublished) setSelectedTourId(firstPublished.id)

      const today = new Date().toISOString().slice(0, 10)
      const upcoming = ((bookingsRes.data as any[]) ?? []).filter(
        (b) => !b.booking_date || String(b.booking_date).slice(0, 10) >= today
      )
      setUpcomingBookings(upcoming.length)
    }
    loadStats()
    return () => {
      active = false
    }
  }, [])

  const publishedTours = tours.filter((t) => t.is_published === true)
  const totalViews = tours.reduce((sum, t) => sum + Number(t.views ?? 0), 0)

  const handleCopyTourLink = async () => {
    if (!selectedTourId) {
      toast.error("Select a published tour first.")
      return
    }
    const url = `${window.location.origin}/tours/${selectedTourId}`
    await navigator.clipboard.writeText(url)
    toast.success("Tour link copied!")
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Compact Host Marketing Tools */}
      <section className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
              <Megaphone className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Host Marketing Tools
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Promote your tours and share behind-the-scenes stories.
              </p>
            </div>
          </div>
          <Link
            to="/journal/create"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#0D6F73] active:scale-95 transition-all shrink-0"
          >
            <BookOpen className="size-3.5" />
            <span>Write Journal</span>
          </Link>
        </div>

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/50 border border-slate-200/60 dark:border-white/10 p-3">
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Map className="size-3 text-[#0D6F73]" />
              <span>Published</span>
            </div>
            <p className="text-lg font-black tabular-nums text-slate-900 dark:text-white mt-0.5">
              {publishedTours.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/50 border border-slate-200/60 dark:border-white/10 p-3">
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <CalendarCheck className="size-3 text-[#0D6F73]" />
              <span>Upcoming</span>
            </div>
            <p className="text-lg font-black tabular-nums text-slate-900 dark:text-white mt-0.5">
              {upcomingBookings}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/50 border border-slate-200/60 dark:border-white/10 p-3">
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Eye className="size-3 text-[#0D6F73]" />
              <span>Views</span>
            </div>
            <p className="text-lg font-black tabular-nums text-slate-900 dark:text-white mt-0.5">
              {totalViews.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Promote a Tour */}
        {publishedTours.length === 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/50 border border-slate-200/60 dark:border-white/10 p-3.5">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Publish a tour to promote it directly to travelers.
            </p>
            <Link
              to="/host/tours/new"
              className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-5 rounded-full bg-[#0D6F73] text-white text-xs font-bold active:scale-95 transition-all shrink-0"
            >
              <Plus className="size-4" />
              <span>Create Tour</span>
            </Link>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              aria-label="Select tour to promote"
              value={selectedTourId}
              onChange={(e) => setSelectedTourId(e.target.value)}
              className="flex-1 min-h-[48px] rounded-2xl border border-slate-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-slate-800/50 px-3.5 text-xs font-semibold text-slate-900 dark:text-white"
            >
              {publishedTours.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleCopyTourLink}
              className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-5 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              <Copy className="size-4" />
              <span>Copy Tour Link</span>
            </button>
          </div>
        )}
      </section>

      {/* Shared Community Feed */}
      <Feed />
    </div>
  )
}
