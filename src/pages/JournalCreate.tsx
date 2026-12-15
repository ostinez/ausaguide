import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeft, BookOpen, Loader2, Plus, Save, Trash2 } from "lucide-react"
import { toast } from "sonner"
import CoverImageUploader from "@/components/ui/CoverImageUploader"
import { CreatePostModal } from "@/components/feed/CreatePostModal"
import { supabase } from "@/lib/supabase"

const JOURNAL_DRAFT_KEY = "ausaguide_journal_draft"

interface ChapterDraft {
  id: string
  title: string
  body: string
}

export default function JournalCreate() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editId = searchParams.get("id")
  const [coverImage, setCoverImage] = useState<string | null>(null)
  const [title, setTitle] = useState("")
  const [summary, setSummary] = useState("")
  const [chapters, setChapters] = useState<ChapterDraft[]>([
    { id: "ch-1", title: "Chapter 1", body: "" },
  ])
  const [publishing, setPublishing] = useState(false)
  const [publishedJournalId, setPublishedJournalId] = useState<string | null>(null)
  const [showAttachPrompt, setShowAttachPrompt] = useState(false)
  const [userPosts, setUserPosts] = useState<{ id: string; content: string }[]>([])
  const [createPostOpen, setCreatePostOpen] = useState(false)

  useEffect(() => {
    if (!editId) return
    let active = true
    async function loadExisting() {
      const { data } = await supabase
        .from("journals")
        .select("id, title, content, image_url")
        .eq("id", editId)
        .maybeSingle()
      if (!active || !data) return
      setTitle(data.title || "")
      setCoverImage(data.image_url || null)
      if (data.content) {
        try {
          const parsed = JSON.parse(data.content)
          if (parsed.summary) setSummary(parsed.summary)
          if (Array.isArray(parsed.chapters) && parsed.chapters.length > 0) {
            setChapters(
              parsed.chapters.map((ch: any, idx: number) => ({
                id: `ch-${idx + 1}`,
                title: ch.title || `Chapter ${idx + 1}`,
                body: ch.body || "",
              }))
            )
          }
        } catch {
          setChapters([{ id: "ch-1", title: "Chapter 1", body: data.content }])
        }
      }
    }
    loadExisting()
    return () => {
      active = false
    }
  }, [editId])

  // Restore draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(JOURNAL_DRAFT_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (parsed.title || parsed.summary || parsed.coverImage || parsed.chapters?.some((c: any) => c.body)) {
        if (parsed.coverImage) setCoverImage(parsed.coverImage)
        if (parsed.title) setTitle(parsed.title)
        if (parsed.summary) setSummary(parsed.summary)
        if (Array.isArray(parsed.chapters) && parsed.chapters.length > 0) setChapters(parsed.chapters)
        toast.info("Draft restored.")
      }
    } catch {
      // ignore corrupt draft
    }
  }, [])

  // Debounced autosave (500ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          JOURNAL_DRAFT_KEY,
          JSON.stringify({ coverImage, title, summary, chapters })
        )
      } catch {
        // ignore quota errors
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [coverImage, title, summary, chapters])

  const handleAddChapter = () => {
    setChapters((prev) => [
      ...prev,
      {
        id: `ch-${Date.now()}`,
        title: `Chapter ${prev.length + 1}`,
        body: "",
      },
    ])
  }

  const handleRemoveChapter = (id: string) => {
    if (chapters.length <= 1) return
    setChapters((prev) => prev.filter((ch) => ch.id !== id))
  }

  const handleChapterChange = (id: string, field: "title" | "body", value: string) => {
    setChapters((prev) =>
      prev.map((ch) => (ch.id === id ? { ...ch, [field]: value } : ch))
    )
  }

  const saveJournal = async (isPublic: boolean) => {
    if (!title.trim()) {
      toast.error("Please enter a journal title.")
      return
    }
    if (isPublic && chapters.every((ch) => !ch.body.trim())) {
      toast.error("Please write at least one chapter before publishing.")
      return
    }

    setPublishing(true)
    const toastId = toast.loading(isPublic ? "Publishing your journal..." : "Saving draft...")
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const userId = user?.id || localStorage.getItem("user_id")
      if (!userId) {
        toast.error("Please sign in to save a journal.", { id: toastId })
        navigate("/auth")
        return
      }

      const overLimit = chapters.find((ch) => ch.body.trim().length > 5000)
      if (overLimit) {
        toast.error("Each chapter must be 5,000 characters or fewer.", { id: toastId })
        setPublishing(false)
        return
      }

      const serializedContent = JSON.stringify({
        summary: summary.trim(),
        chapters: chapters.map((ch) => ({
          title: ch.title.trim() || "Untitled Chapter",
          body: ch.body.trim(),
        })),
      })

      let savedId = editId
      if (editId) {
        const { error } = await supabase
          .from("journals")
          .update({
            title: title.trim(),
            content: serializedContent,
            image_url: coverImage,
            is_public: isPublic,
          })
          .eq("id", editId)
        if (error) throw error
      } else {
        const { data: inserted, error } = await supabase
          .from("journals")
          .insert({
            user_id: userId,
            title: title.trim(),
            content: serializedContent,
            image_url: coverImage,
            is_public: isPublic,
          })
          .select("id")
          .single()
        if (error) throw error
        savedId = inserted?.id ?? null
      }

      if (!isPublic) {
        toast.success("Draft saved", { id: toastId })
        navigate("/journal")
        return
      }

      try {
        localStorage.removeItem(JOURNAL_DRAFT_KEY)
      } catch {
        // ignore
      }

      window.dispatchEvent(new CustomEvent("ausaguide:journal-published"))
      toast.success("Journal published", { id: toastId })

      if (savedId) {
        setPublishedJournalId(savedId)
        const { data: postsData } = await supabase
          .from("posts")
          .select("id, content")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(5)
        setUserPosts((postsData as any[]) ?? [])
        setShowAttachPrompt(true)
      } else {
        navigate("/journal")
      }
    } catch (err: any) {
      console.error("Failed to save journal:", err)
      toast.error(err?.message || "Failed to save journal. Please try again.", {
        id: toastId,
      })
    } finally {
      setPublishing(false)
    }
  }

  const handlePublishStory = async (e: React.FormEvent) => {
    e.preventDefault()
    await saveJournal(true)
  }

  return (
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          to="/journal"
          className="min-h-[48px] min-w-[48px] rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-[#0D6F73] transition-colors shrink-0"
          aria-label="Back to Travel Journal"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Write a New Story
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Craft a multi-chapter travel book for your AusaGuide Kindle Board.
          </p>
        </div>
      </div>

      <form onSubmit={handlePublishStory} className="max-w-3xl space-y-6">
        {/* Step 1: Cover Image */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D6F73] dark:text-teal-400">
              Step 1
            </span>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Cover Image
            </h2>
          </div>
          <CoverImageUploader value={coverImage} onChange={setCoverImage} maxSizeMB={5} />
        </section>

        {/* Step 2: Title & Short Summary */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D6F73] dark:text-teal-400">
              Step 2
            </span>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Title &amp; Summary
            </h2>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="journal-title"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Book Title
            </label>
            <input
              id="journal-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Dhow Sails & Swahili Stone"
              required
              className="w-full h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="journal-summary"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Short Summary
            </label>
            <textarea
              id="journal-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What is this journey about?"
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
            />
          </div>
        </section>

        {/* Step 3: Chapter Editor */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D6F73] dark:text-teal-400">
                Step 3
              </span>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Chapter Editor
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {chapters.length} {chapters.length === 1 ? "Chapter" : "Chapters"}
            </span>
          </div>

          <div className="space-y-4">
            {chapters.map((chapter, idx) => (
              <div
                key={chapter.id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0D6F73] dark:text-teal-400">
                    Chapter {idx + 1}
                  </span>
                  {chapters.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveChapter(chapter.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={chapter.title}
                  onChange={(e) =>
                    handleChapterChange(chapter.id, "title", e.target.value)
                  }
                  placeholder={`Chapter ${idx + 1} Title`}
                  className="w-full h-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />

                <textarea
                  rows={5}
                  maxLength={5000}
                  value={chapter.body}
                  onChange={(e) =>
                    handleChapterChange(chapter.id, "body", e.target.value)
                  }
                  placeholder="Write your chapter story here..."
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
                />
                <div className="flex justify-end">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {chapter.body.length} / 5000
                  </span>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAddChapter}
            className="w-full sm:w-auto min-h-[48px] px-5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:border-[#0D6F73] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
          >
            <Plus className="size-4" />
            <span>+ Add Another Chapter</span>
          </button>
        </section>

        {/* Save / Publish Story */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
          <Link
            to="/journal"
            className="w-full sm:w-auto min-h-[48px] px-6 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm font-bold inline-flex items-center justify-center"
          >
            Cancel
          </Link>
          <button
            type="button"
            disabled={publishing}
            onClick={() => saveJournal(false)}
            className="w-full sm:w-auto min-h-[48px] px-6 rounded-full border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer active:scale-95 transition-transform"
          >
            <Save className="size-4" />
            <span>Save Draft</span>
          </button>
          <button
            type="submit"
            disabled={publishing}
            className="w-full sm:w-auto min-h-[48px] px-8 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer active:scale-95 transition-transform"
          >
            {publishing ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Publishing...</span>
              </>
            ) : (
              <>
                <BookOpen className="size-4" />
                <span>Publish Journal</span>
              </>
            )}
          </button>
        </div>
      </form>

      {showAttachPrompt && publishedJournalId && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-white/10 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Attach to a Feed Post
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Link this journal to an existing post or create a new post with it preselected.
            </p>
            {userPosts.length > 0 && (
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {userPosts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={async () => {
                      const { error } = await supabase
                        .from("post_journals")
                        .insert({ post_id: p.id, journal_id: publishedJournalId })
                      if (error) {
                        toast.error("Could not attach to post.")
                        return
                      }
                      toast.success("Attached to post!")
                      navigate(`/journal/${publishedJournalId}`)
                    }}
                    className="w-full text-left rounded-2xl border border-slate-200 dark:border-white/10 p-3 text-xs text-slate-700 dark:text-slate-200 hover:border-[#0D6F73] transition-colors cursor-pointer"
                  >
                    <p className="line-clamp-2">{p.content}</p>
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAttachPrompt(false)
                  setCreatePostOpen(true)
                }}
                className="flex-1 min-h-[48px] rounded-full bg-[#0D6F73] text-white text-xs font-bold active:scale-95 transition-transform cursor-pointer"
              >
                Create New Post
              </button>
              <button
                type="button"
                onClick={() => navigate(`/journal/${publishedJournalId}`)}
                className="flex-1 min-h-[48px] rounded-full border border-slate-200 dark:border-white/10 text-xs font-bold active:scale-95 transition-transform cursor-pointer"
              >
                Skip & Read
              </button>
            </div>
          </div>
        </div>
      )}

      <CreatePostModal
        open={createPostOpen}
        onClose={() => {
          setCreatePostOpen(false)
          if (publishedJournalId) navigate(`/journal/${publishedJournalId}`)
        }}
        initialJournalId={publishedJournalId}
      />
    </div>
  )
}
