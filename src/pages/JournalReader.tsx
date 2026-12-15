import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, BookOpen, Eye, ChevronLeft, ChevronRight, Loader2, Link2, Lock, MessageSquare } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"

interface ParsedChapter {
  title: string
  summary?: string
  body: string[]
}

interface JournalRecord {
  id: string
  title: string
  content: string | null
  image_url: string | null
  user_id: string | null
  is_public: boolean | null
  created_at: string | null
  view_count: number | null
}

function parseJournalChapters(rawContent: string | null): {
  summary: string
  chapters: ParsedChapter[]
} {
  if (!rawContent || !rawContent.trim()) {
    return {
      summary: "",
      chapters: [{ title: "Chapter 1", body: ["No content yet."] }],
    }
  }

  try {
    const parsed = JSON.parse(rawContent)
    if (parsed && Array.isArray(parsed.chapters) && parsed.chapters.length > 0) {
      const chapters: ParsedChapter[] = parsed.chapters.map((ch: any, idx: number) => {
        const rawBody = typeof ch?.body === "string" ? ch.body : ""
        const paragraphs = rawBody
          .split(/\n+/)
          .map((p: string) => p.trim())
          .filter(Boolean)
        return {
          title: (typeof ch?.title === "string" && ch.title.trim()) || `Chapter ${idx + 1}`,
          summary: typeof parsed.summary === "string" ? parsed.summary : "",
          body: paragraphs.length > 0 ? paragraphs : [""],
        }
      })
      return {
        summary: typeof parsed.summary === "string" ? parsed.summary : "",
        chapters,
      }
    }
  } catch {
    // Plain text fallback
  }

  const paragraphs = rawContent
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)

  return {
    summary: "",
    chapters: [
      {
        title: "Chapter 1",
        body: paragraphs.length > 0 ? paragraphs : [rawContent],
      },
    ],
  }
}

export default function JournalReader() {
  const { id } = useParams<{ id: string }>()
  const [journal, setJournal] = useState<JournalRecord | null>(null)
  const [authorName, setAuthorName] = useState<string>("AusaGuide Traveler")
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [discussedPosts, setDiscussedPosts] = useState<{ id: string; content: string }[]>([])
  const [publishingDraft, setPublishingDraft] = useState(false)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [chapterIndex, setChapterIndex] = useState(0)

  useEffect(() => {
    let active = true
    async function loadJournal() {
      if (!id) {
        if (active) {
          setErrorMsg("Journal not found.")
          setLoading(false)
        }
        return
      }

      try {
        setLoading(true)
        setErrorMsg(null)
        const { data, error } = await supabase
          .from("journals")
          .select("id, title, content, image_url, user_id, is_public, created_at, view_count")
          .eq("id", id)
          .maybeSingle()

        if (error) {
          console.error("JournalReader fetch error:", error)
          if (active) {
            setErrorMsg("Could not load this journal.")
            setLoading(false)
          }
          return
        }

        if (!data) {
          if (active) {
            setErrorMsg("Journal not found.")
            setLoading(false)
          }
          return
        }

        const { data: { user } } = await supabase.auth.getUser()
        if (active) setCurrentUserId(user?.id ?? null)

        if (active) {
          setJournal(data as JournalRecord)
          setChapterIndex(0)
        }

        // Fetch reverse links from post_journals
        try {
          const { data: links } = await supabase
            .from("post_journals")
            .select("post_id")
            .eq("journal_id", id)
          const postIds = (links ?? []).map((l: any) => l.post_id).filter(Boolean)
          if (postIds.length > 0) {
            const { data: postsData } = await supabase
              .from("posts")
              .select("id, content")
              .in("id", postIds)
            if (active && postsData) {
              setDiscussedPosts(postsData as any[])
            }
          }
        } catch {
          // non-fatal
        }

        if (data.user_id) {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("full_name")
            .eq("id", data.user_id)
            .maybeSingle()
          if (active && profileData?.full_name) {
            setAuthorName(profileData.full_name)
          }
        }
      } catch (err) {
        console.error("JournalReader unexpected error:", err)
        if (active) {
          setErrorMsg("Something went wrong while loading this journal.")
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadJournal()
    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-[#0D6F73]" />
      </div>
    )
  }

  if (errorMsg || !journal) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 text-center border border-slate-200/80 dark:border-white/10 space-y-4">
          <BookOpen className="size-10 mx-auto text-[#0D6F73]" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {errorMsg || "Journal not found"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            This travel journal may have been removed or is private.
          </p>
          <Link
            to="/journal"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold active:scale-95 transition-all"
          >
            <ArrowLeft className="size-4" />
            <span>Back to Library</span>
          </Link>
        </div>
      </div>
    )
  }

  if (journal.is_public === false && currentUserId !== journal.user_id) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 text-center border border-slate-200/80 dark:border-white/10 space-y-4">
          <Lock className="size-10 mx-auto text-amber-500" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Draft Journal
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            This journal is currently a draft and hasn&apos;t been published yet.
          </p>
          <Link
            to="/journal"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold active:scale-95 transition-all"
          >
            <ArrowLeft className="size-4" />
            <span>Back to Library</span>
          </Link>
        </div>
      </div>
    )
  }

  const isOwnerDraft = journal.is_public === false && currentUserId === journal.user_id

  const { summary, chapters } = parseJournalChapters(journal.content)
  const safeIndex = Math.min(chapterIndex, Math.max(0, chapters.length - 1))
  const chapter = chapters[safeIndex] ?? { title: "Chapter 1", body: [""] }
  const hasPrev = safeIndex > 0
  const hasNext = safeIndex < chapters.length - 1

  return (
    <div className="space-y-6 pb-16">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/journal"
          className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm font-bold text-slate-700 dark:text-slate-200 hover:border-[#0D6F73] active:scale-95 transition-all"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Library</span>
        </Link>

        <div className="flex items-center gap-2">
          {isOwnerDraft && (
            <button
              type="button"
              disabled={publishingDraft}
              onClick={async () => {
                setPublishingDraft(true)
                const { error } = await supabase
                  .from("journals")
                  .update({ is_public: true })
                  .eq("id", journal.id)
                setPublishingDraft(false)
                if (error) {
                  toast.error("Could not publish draft.")
                  return
                }
                setJournal((prev) => (prev ? { ...prev, is_public: true } : prev))
                toast.success("Journal published")
              }}
              className="inline-flex items-center gap-1.5 min-h-[48px] px-4 rounded-full bg-[#0D6F73] text-white text-xs font-bold active:scale-95 transition-all cursor-pointer"
            >
              <span>{publishingDraft ? "Publishing..." : "Publish"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              const url = `${window.location.origin}/journal/${journal.id}`
              await navigator.clipboard.writeText(url)
              toast.success("Journal link copied!")
            }}
            className="inline-flex items-center gap-1.5 min-h-[48px] px-4 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[#0D6F73] active:scale-95 transition-all cursor-pointer"
          >
            <Link2 className="size-4" />
            <span>Copy Link</span>
          </button>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Chapter {safeIndex + 1} of {chapters.length}
          </span>
        </div>
      </div>

      {/* Reader Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-white/10 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left: Cover & Metadata */}
        <aside className="md:col-span-4 lg:col-span-3 space-y-4">
          <div className="aspect-[2/3] max-w-[220px] mx-auto md:max-w-none rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-white/10 relative bg-gradient-to-br from-[#0D6F73] to-slate-900">
            {journal.image_url ? (
              <img
                src={journal.image_url}
                alt={journal.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-white/40">
                <BookOpen className="size-12" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-4 flex flex-col justify-end text-white">
              <p className="font-serif text-lg font-bold leading-snug mt-0.5">
                {journal.title}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
              <Eye className="size-3.5 text-[#0D6F73] dark:text-teal-400" />
              {journal.view_count ?? 0} views
            </span>
          </div>

          {/* Chapter List */}
          <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Chapters
            </p>
            {chapters.map((ch, idx) => (
              <button
                key={ch.title + idx}
                type="button"
                onClick={() => setChapterIndex(idx)}
                className={cn(
                  "w-full text-left px-3 min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                  idx === safeIndex
                    ? "bg-[#0D6F73] text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                {ch.title}
              </button>
            ))}
          </div>
        </aside>

        {/* Right: Reading Column */}
        <article className="md:col-span-8 lg:col-span-9">
          <div className="max-w-prose mx-auto space-y-6">
            <header className="space-y-2 border-b border-slate-200/80 dark:border-white/10 pb-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0D6F73] dark:text-teal-400">
                <BookOpen className="size-3.5" />
                {chapter.title}
                {isOwnerDraft && (
                  <span className="ml-2 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2.5 py-0.5 text-[10px] font-bold normal-case">
                    Preview (Draft)
                  </span>
                )}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white leading-tight">
                {journal.title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                By <span className="font-bold text-slate-700 dark:text-slate-200">{authorName}</span>
                {summary ? ` · ${summary}` : ""}
              </p>
            </header>

            <div className="font-serif text-lg leading-relaxed text-slate-800 dark:text-slate-200 space-y-5">
              {chapter.body.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            <footer className="pt-6 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => setChapterIndex((i) => Math.max(0, i - 1))}
                className="w-full sm:w-auto min-h-[48px] px-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 active:scale-95 transition-all cursor-pointer"
              >
                <ChevronLeft className="size-4" />
                Previous Chapter
              </button>

              <button
                type="button"
                disabled={!hasNext}
                onClick={() => setChapterIndex((i) => Math.min(chapters.length - 1, i + 1))}
                className="w-full sm:w-auto min-h-[48px] px-5 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 active:scale-95 transition-all cursor-pointer"
              >
                Next Chapter
                <ChevronRight className="size-4" />
              </button>
            </footer>
          </div>
        </article>
      </div>

      {discussedPosts.length > 0 && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-white/10 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <MessageSquare className="size-4 text-[#0D6F73]" />
            <span>Discussed on Feed</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {discussedPosts.map((p) => (
              <Link
                key={p.id}
                to={`/feed/post/${p.id}`}
                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-slate-800/40 p-4 text-xs text-slate-700 dark:text-slate-200 hover:border-[#0D6F73] transition-colors"
              >
                <p className="line-clamp-2">{p.content}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
