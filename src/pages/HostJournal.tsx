import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { BookOpen, Eye, Pencil, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/Skeleton"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"

interface HostJournalEntry {
  id: string
  user_id?: string | null
  title: string
  content?: string | null
  image_url?: string | null
  view_count?: number | null
  is_public?: boolean | null
  created_at?: string | null
  author_name?: string
  author_avatar?: string | null
}

const FALLBACK_COVERS = [
  "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80",
  "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80",
  "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=800&q=80",
]

export default function HostJournal() {
  const navigate = useNavigate()
  const [myEntries, setMyEntries] = useState<HostJournalEntry[]>([])
  const [communityEntries, setCommunityEntries] = useState<HostJournalEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function loadHostJournals() {
      try {
        const { data: authData } = await supabase.auth.getUser()
        const uid = authData.user?.id || localStorage.getItem("user_id")

        const [ownRes, communityRes] = await Promise.all([
          uid
            ? supabase
                .from("journals")
                .select("id, user_id, title, content, image_url, view_count, is_public, created_at")
                .eq("user_id", uid)
                .order("created_at", { ascending: false })
            : Promise.resolve({ data: [], error: null }),
          supabase
            .from("journals")
            .select("id, user_id, title, content, image_url, view_count, is_public, created_at")
            .eq("is_public", true)
            .order("created_at", { ascending: false })
            .limit(20),
        ])

        if (ownRes.error) throw ownRes.error
        if (communityRes.error) throw communityRes.error

        const ownList = ((ownRes.data as HostJournalEntry[]) ?? [])
        const commList = ((communityRes.data as HostJournalEntry[]) ?? [])

        const authorIds = Array.from(
          new Set(commList.map((j) => j.user_id).filter(Boolean))
        ) as string[]

        const profileMap = new Map<string, { full_name?: string | null; avatar_url?: string | null }>()
        if (authorIds.length > 0) {
          const { data: profilesData } = await supabase
            .from("profiles")
            .select("id, full_name, avatar_url")
            .in("id", authorIds)
          for (const p of profilesData ?? []) {
            profileMap.set(p.id, p)
          }
        }

        if (!active) return
        setMyEntries(ownList)
        setCommunityEntries(
          commList.map((j) => {
            const prof = j.user_id ? profileMap.get(j.user_id) : undefined
            return {
              ...j,
              author_name: prof?.full_name || "AusaGuide Traveler",
              author_avatar: prof?.avatar_url || null,
            }
          })
        )
      } catch (err) {
        console.error("[HostJournal] load error:", err)
        toast.error("Failed to load journal entries.")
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
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-10 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Host Journal
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your drafts and explore stories from the AusaGuide community.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => navigate("/journal/create")}
          className="rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white font-bold text-xs sm:text-sm px-5 min-h-[48px] shadow-sm self-start sm:self-auto active:scale-95 transition-all cursor-pointer"
        >
          <Plus className="size-4 mr-1.5" />
          Write New Entry
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-80 w-full rounded-3xl" />
          ))}
        </div>
      ) : (
        <>
          {/* Section 1: My Entries & Drafts */}
          <section className="space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              My Entries &amp; Drafts
            </h2>
            {myEntries.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/80 dark:border-white/10 text-center space-y-4">
                <BookOpen className="size-9 mx-auto text-[#0D6F73]" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  You haven&apos;t written a journal entry yet.
                </p>
                <Button
                  type="button"
                  onClick={() => navigate("/journal/create")}
                  className="min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold active:scale-95 transition-all"
                >
                  Write New Entry
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {myEntries.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col"
                  >
                    <div className="relative h-44 bg-slate-100 dark:bg-slate-800">
                      <img
                        src={entry.image_url || FALLBACK_COVERS[idx % FALLBACK_COVERS.length]}
                        alt={entry.title}
                        className="h-full w-full object-cover"
                      />
                      {entry.is_public === false && (
                        <span className="absolute top-3 left-3 rounded-full bg-amber-500/90 text-slate-950 px-2.5 py-0.5 text-[10px] font-bold">
                          Draft
                        </span>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <h3 className="font-bold text-base line-clamp-2">{entry.title}</h3>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/journal/create?id=${entry.id}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-full border border-slate-200 dark:border-white/10 text-xs font-bold hover:border-[#0D6F73] active:scale-95 transition-all"
                        >
                          <Pencil className="size-3.5" />
                          <span>Edit</span>
                        </Link>
                        <Link
                          to={`/journal/${entry.id}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-full bg-[#0D6F73] text-white text-xs font-bold active:scale-95 transition-all"
                        >
                          <BookOpen className="size-3.5" />
                          <span>Read Book</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 2: Community Journals */}
          <section className="space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Community Journals
            </h2>
            {communityEntries.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/80 dark:border-white/10 text-center space-y-4">
                <BookOpen className="size-9 mx-auto text-[#0D6F73]" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No community journals published yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {communityEntries.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col"
                  >
                    <div className="relative h-48 bg-slate-100 dark:bg-slate-800">
                      <img
                        src={entry.image_url || FALLBACK_COVERS[idx % FALLBACK_COVERS.length]}
                        alt={entry.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <h3 className="font-bold text-base line-clamp-2">{entry.title}</h3>
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span className="truncate font-medium">{entry.author_name}</span>
                          <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                            <Eye className="size-3.5 text-[#0D6F73]" />
                            {entry.view_count ?? 0}
                          </span>
                        </div>
                      </div>
                      <Link
                        to={`/journal/${entry.id}`}
                        className="w-full inline-flex items-center justify-center gap-1.5 min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold active:scale-95 transition-all"
                      >
                        <BookOpen className="size-4" />
                        <span>Read Book</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
