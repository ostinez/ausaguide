import { useCallback, useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { BookOpen, Plus, Bookmark, Sparkles, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { JOURNAL_BOOKS, type JournalBook } from "@/lib/journal-books"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"

const SAVED_STORAGE_KEY = "ausaguide_saved_journals"

function loadSavedIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY)
    return raw ? JSON.parse(raw) : ["book-1"]
  } catch {
    return ["book-1"]
  }
}

export default function Journal() {
  const navigate = useNavigate()
  const location = useLocation()
  const userName = localStorage.getItem("user_name") || "Amina Mohamed"
  const [boardTab, setBoardTab] = useState<"all" | "saved">("all")
  const [savedIds, setSavedIds] = useState<string[]>(loadSavedIds)
  const [publishedBooks, setPublishedBooks] = useState<JournalBook[]>([])
  const [myDrafts, setMyDrafts] = useState<{ id: string; title: string; updatedAt: string }[]>([])

  const loadJournals = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const currentUserId = user?.id ?? null

      const { data, error } = await supabase
        .from("journals")
        .select("id, user_id, title, content, image_url, view_count, created_at, is_public")
        .order("created_at", { ascending: false })
        .limit(30)

      if (error) throw error

      const rows = (data ?? []) as any[]
      const drafts = rows
        .filter((r) => r.is_public === false && currentUserId && r.user_id === currentUserId)
        .map((r) => ({
          id: r.id,
          title: r.title || "Untitled Draft",
          updatedAt: r.created_at ? new Date(r.created_at).toLocaleDateString() : "",
        }))
      setMyDrafts(drafts)

      const mapped: JournalBook[] = rows
        .filter((r) => r.is_public !== false)
        .map((row: any) => {
        let parsedSummary = ""
        let parsedChapters: { title: string; body: string }[] = []
        try {
          const parsed = typeof row.content === "string" ? JSON.parse(row.content) : row.content
          parsedSummary = parsed?.summary || ""
          if (Array.isArray(parsed?.chapters)) parsedChapters = parsed.chapters
        } catch {
          parsedSummary = typeof row.content === "string" ? row.content : ""
        }
        return {
          id: row.id,
          title: row.title || "Untitled Story",
          location: "Kenya",
          views: String(row.view_count ?? 1),
          readTime: `${Math.max(2, parsedChapters.length * 2)} min read`,
          cover_image:
            row.image_url ||
            "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80",
          chapters: parsedChapters.map((ch, idx) => ({
            title: ch.title || `Chapter ${idx + 1}`,
            summary: parsedSummary,
            body: ch.body ? [ch.body] : [],
          })),
        }
      })
      setPublishedBooks(mapped)
    } catch (err) {
      console.error("Failed to fetch journals:", err)
    }
  }, [])

  useEffect(() => {
    loadJournals()
    const onPublished = () => loadJournals()
    window.addEventListener("ausaguide:journal-published", onPublished)
    return () => window.removeEventListener("ausaguide:journal-published", onPublished)
  }, [loadJournals, location.key])

  const toggleSaveBook = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      try {
        localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore storage quota errors
      }
      return next
    })
  }

  const allBooks = [...publishedBooks, ...JOURNAL_BOOKS]
  const visibleBooks =
    boardTab === "saved"
      ? allBooks.filter((b) => savedIds.includes(b.id))
      : allBooks

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            My Travel Journal
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Your Kindle-style library of Kenyan stories, chapters, and travel memories.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => navigate("/journal/create")}
          className="rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 font-bold text-xs sm:text-sm px-5 min-h-[48px] shadow-sm self-start sm:self-auto cursor-pointer active:scale-95 transition-transform"
        >
          <Plus className="size-4 mr-1.5" />
          Write a New Story
        </Button>
      </div>

      {/* Kindle Library Layout: Sidebar + Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar: My Kindle Board / Saved */}
        <aside className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              My Kindle Board
            </p>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => setBoardTab("all")}
                className={cn(
                  "w-full min-h-[48px] px-4 rounded-2xl text-sm font-bold flex items-center justify-between transition-colors cursor-pointer",
                  boardTab === "all"
                    ? "bg-[#0D6F73] text-white"
                    : "bg-[#FAF9F6] dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                )}
              >
                <span>All Journals</span>
                <span className="text-xs opacity-80">{allBooks.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setBoardTab("saved")}
                className={cn(
                  "w-full min-h-[48px] px-4 rounded-2xl text-sm font-bold flex items-center justify-between transition-colors cursor-pointer",
                  boardTab === "saved"
                    ? "bg-[#0D6F73] text-white"
                    : "bg-[#FAF9F6] dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                )}
              >
                <span>Saved</span>
                <span className="text-xs opacity-80">{savedIds.length}</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-[#0D6F73] dark:text-teal-400" />
              Collections
            </p>
            <div className="flex flex-wrap gap-2">
              {["Maasai Mara", "Coastal Kenya", "Nairobi"].map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1.5 rounded-full bg-[#FAF9F6] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Library Grid */}
        <div className="lg:col-span-9">
          {myDrafts.length > 0 && (
            <div className="mb-8 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                My Drafts
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {myDrafts.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-2xl border border-slate-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-slate-800/50 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {d.title}
                        </span>
                        <span className="rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[10px] font-bold shrink-0">
                          Draft
                        </span>
                      </div>
                      {d.updatedAt && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {d.updatedAt}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        to={`/journal/create?id=${d.id}`}
                        aria-label="Edit draft"
                        className="size-10 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-[#0D6F73]"
                      >
                        <Pencil className="size-4" />
                      </Link>
                      <button
                        type="button"
                        aria-label="Delete draft"
                        onClick={async () => {
                          const { error } = await supabase.from("journals").delete().eq("id", d.id)
                          if (error) {
                            toast.error("Could not delete draft.")
                            return
                          }
                          setMyDrafts((prev) => prev.filter((item) => item.id !== d.id))
                          toast.success("Draft deleted")
                        }}
                        className="size-10 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {visibleBooks.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl py-12 px-6 text-center border border-black/5 dark:border-white/10 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] flex flex-col items-center gap-3">
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                Your library is empty. Start documenting your Kenyan adventures.
              </p>
              <Link
                to="/journal/create"
                className="mt-1 min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold inline-flex items-center justify-center transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                + Write a Journal
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {visibleBooks.map((book) => {
                const firstChapter = book.chapters[0]?.title || "Ch 1: The Journey Begins"
                const isSaved = savedIds.includes(book.id)
                return (
                  <article
                    key={book.id}
                    className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-4">
                      {/* Tall Vertical Book Cover */}
                      <div className="relative h-72 rounded-2xl overflow-hidden shadow-inner">
                        <img
                          src={book.cover_image}
                          alt={book.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        <button
                          type="button"
                          onClick={() => toggleSaveBook(book.id)}
                          aria-label={isSaved ? "Remove from saved" : "Save book"}
                          className="absolute top-3 right-3 size-10 rounded-full bg-black/50 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
                        >
                          <Bookmark
                            className={cn(
                              "size-4",
                              isSaved && "fill-[#F4A261] text-[#F4A261]"
                            )}
                          />
                        </button>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-5 flex flex-col justify-end text-white pointer-events-none">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#F4A261]">
                            {book.location}
                          </span>
                          <h2 className="font-serif text-xl font-bold leading-snug mt-1">
                            {book.title}
                          </h2>
                          <p className="text-xs text-white/80 mt-1">By {userName}</p>
                        </div>
                      </div>

                      {/* Chapter Preview */}
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <span className="truncate flex items-center gap-1.5">
                          <Bookmark className="size-3.5 text-[#0D6F73] dark:text-teal-400 shrink-0" />
                          {firstChapter}
                        </span>
                        <span className="shrink-0">{book.views} views</span>
                      </div>
                    </div>

                    {/* Action */}
                    <Button
                      type="button"
                      onClick={() => navigate(`/journal/${book.id}`)}
                      className="w-full rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold min-h-[48px] gap-1.5 cursor-pointer active:scale-95 transition-transform"
                    >
                      <BookOpen className="size-3.5" />
                      Read Book
                    </Button>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
