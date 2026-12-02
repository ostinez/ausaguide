import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Plus, MapPin, Clock, Users, Pencil, Compass } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { Skeleton } from "@/components/ui/Skeleton"

interface HostTourRow {
  id: string
  title: string
  location_name: string | null
  price: number | null
  currency: string | null
  duration_hours: number | null
  tour_type: string | null
  status: string | null
  images: string[] | null
  bookings_count: number
}

export default function HostTours() {
  const [tours, setTours] = useState<HostTourRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadHostTours() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        const uid = user?.id || localStorage.getItem("user_id")
        if (!uid) {
          if (active) setLoading(false)
          return
        }

        const [toursRes, bookingsRes] = await Promise.all([
          supabase
            .from("tours")
            .select("id, title, location_name, price, currency, duration_hours, tour_type, status, images")
            .eq("host_id", uid)
            .order("created_at", { ascending: false }),
          supabase
            .from("bookings")
            .select("id, tour_id")
            .eq("host_id", uid),
        ])

        if (toursRes.error) throw toursRes.error

        const countMap = new Map<string, number>()
        for (const b of bookingsRes.data ?? []) {
          if (b.tour_id) {
            countMap.set(b.tour_id, (countMap.get(b.tour_id) ?? 0) + 1)
          }
        }

        const rows: HostTourRow[] = (toursRes.data ?? []).map((t: any) => ({
          ...t,
          bookings_count: countMap.get(t.id) ?? 0,
        }))

        if (active) setTours(rows)
      } catch (err: any) {
        console.error("Failed to load host tours:", err)
        if (active) toast.error(err?.message || "Failed to load your tours.")
      } finally {
        if (active) setLoading(false)
      }
    }

    loadHostTours()
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            My Tours
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Experiences you&apos;ve created and their total booking counts.
          </p>
        </div>

        <Link
          to="/host/tours/new"
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold text-sm shadow-sm transition-colors shrink-0"
        >
          <Plus className="size-4" />
          <span>Create Tour</span>
        </Link>
      </div>

      {/* Tours Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-full rounded-3xl" />
          ))}
        </div>
      ) : tours.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 text-center flex flex-col items-center gap-3">
          <div className="size-14 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
            <Compass className="size-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">No tours created yet</h2>
          <p className="text-sm text-slate-500 max-w-sm">
            Publish your first virtual or in-person experience to start receiving bookings.
          </p>
          <Link
            to="/host/tours/new"
            className="mt-2 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold text-sm transition-colors"
          >
            <Plus className="size-4" />
            <span>Create Your First Tour</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tours.map((tour) => {
            const cover = tour.images?.[0]
            return (
              <div
                key={tour.id}
                className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {cover ? (
                    <img
                      src={cover}
                      alt={tour.title}
                      className="h-44 w-full object-cover"
                    />
                  ) : (
                    <div className="h-44 w-full bg-slate-100 flex items-center justify-center text-slate-400 text-xs font-medium">
                      No Cover Photo
                    </div>
                  )}

                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-bold text-slate-900 line-clamp-2">
                        {tour.title}
                      </h2>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0D6F73]/10 text-[#0D6F73] text-xs font-bold shrink-0">
                        <Users className="size-3" />
                        {tour.bookings_count}{" "}
                        {tour.bookings_count === 1 ? "booking" : "bookings"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      {tour.location_name && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5 text-[#0D6F73]" />
                          {tour.location_name}
                        </span>
                      )}
                      {tour.duration_hours != null && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5 text-[#0D6F73]" />
                          {tour.duration_hours}h
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-black text-slate-900">
                      {tour.currency || "KES"} {(tour.price ?? 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 capitalize">
                      {tour.tour_type === "virtual" ? "Virtual Live" : "Physical Tour"}
                    </p>
                  </div>

                  <Link
                    to={`/host/tours/${tour.id}/edit`}
                    className="inline-flex items-center gap-1.5 min-h-[48px] px-4 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-900 text-xs font-bold transition-colors"
                  >
                    <Pencil className="size-3.5" />
                    <span>Edit</span>
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
