import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { BookOpen, Plus, Bookmark } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/Skeleton"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"

interface HostJournalEntry {
  id: string
  title: string
  content?: string | null
  caption?: string | null
  image_url?: string | null
  location?: string | null
  created_at?: string
}

const FALLBACK_COVERS = [
  "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80",
  "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80",
  "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=800&q=80",
]

export default function HostJournal() {
  const navigate = useNavigate()
  const [entries, setEntries] = useState<HostJournalEntry[]>([])
  const [loading, setLoading] = useState(true)
  const hostName = localStorage.getItem("user_name") || "Sammy Kamau"

  useEffect(() => {
    let active = true
    async function loadHostJournals() {
      try {
        const { data: authData } = await supabase.auth.getUser()
        const uid = authData.user?.id || localStorage.getItem("user_id")
        if (!uid) {
          if (active) setLoading(false)
          return
        }

        const { data, error } = await supabase
          .from("journals")
          .select("id, title, content, image_url, created_at")
          .eq("user_id", uid)
          .order("created_at", { ascending: false })

        if (error) throw error
        if (active) setEntries((data as HostJournalEntry[]) ?? [])
      } catch (err) {
        console.error("[HostJournal] load error:", err)
        toast.error("Failed to load host journal entries.")
      } finally {
        if (active) setLoading(false)
      }
    }
    loadHostJournals()
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Host Journal
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Share your stories, guides, and experiences.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => navigate("/journal/create")}
          className="rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 font-bold text-xs sm:text-sm px-5 min-h-[48px] shadow-sm self-start sm:self-auto cursor-pointer"
        >
          <Plus className="size-4 mr-1.5" />
          Write New Entry
        </Button>
      </div>

      {/* Library Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-96 w-full rounded-3xl" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-3xl p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center flex flex-col items-center gap-3">
          <div className="size-12 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center">
            <BookOpen className="size-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">No journal entries yet</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
            Document your favorite routes, local insights, and behind-the-scenes host stories.
          </p>
          <Button
            type="button"
            onClick={() => navigate("/journal/create")}
            className="mt-2 rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 font-bold text-xs sm:text-sm px-6 min-h-[48px] cursor-pointer"
          >
            <Plus className="size-4 mr-1.5" />
            Write New Entry
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {entries.map((book, idx) => {
            const coverImage = book.image_url || FALLBACK_COVERS[idx % FALLBACK_COVERS.length]
            const previewText =
              book.location || book.caption || book.content?.slice(0, 48) || "Host Field Notes"

            return (
              <article
                key={book.id}
                className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Tall Vertical Book Cover */}
                  <div className="relative h-72 rounded-2xl overflow-hidden shadow-inner">
                    <img
                      src={coverImage}
                      alt={book.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-5 flex flex-col justify-end text-white">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#F4A261]">
                        Host Guide
                      </span>
                      <h2 className="font-serif text-xl font-bold leading-snug mt-1">
                        {book.title}
                      </h2>
                      <p className="text-xs text-white/80 mt-1">By {hostName}</p>
                    </div>
                  </div>

                  {/* Chapter / Location Preview */}
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Bookmark className="size-3.5 text-[#0D6F73] dark:text-teal-400 shrink-0" />
                    <span className="truncate">{previewText}</span>
                  </p>
                </div>

                {/* Action */}
                <Button
                  type="button"
                  onClick={() => toast.info(`Opening "${book.title}"...`)}
                  className="w-full rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold min-h-[48px] gap-1.5"
                >
                  <BookOpen className="size-3.5" />
                  Read Entry
                </Button>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
