import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, BookOpen, Eye, ChevronLeft, ChevronRight } from "lucide-react"
import { JOURNAL_BOOKS } from "@/lib/journal-books"
import { cn } from "@/lib/utils"

export default function JournalReader() {
  const { id } = useParams<{ id: string }>()
  const book = JOURNAL_BOOKS.find((b) => b.id === id) ?? JOURNAL_BOOKS[0]
  const [chapterIndex, setChapterIndex] = useState(0)
  const userName = localStorage.getItem("user_name") || "Amina Mohamed"

  const chapter = book.chapters[chapterIndex] ?? book.chapters[0]
  const hasPrev = chapterIndex > 0
  const hasNext = chapterIndex < book.chapters.length - 1

  return (
    <div className="space-y-6 pb-16">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/journal"
          className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 hover:border-[#0D6F73] transition-colors"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Library</span>
        </Link>

        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Chapter {chapterIndex + 1} of {book.chapters.length}
        </span>
      </div>

      {/* Reader Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left: Cover & Metadata (Top on Mobile) */}
        <aside className="md:col-span-4 lg:col-span-3 space-y-4">
          <div className="aspect-[2/3] max-w-[220px] mx-auto md:max-w-none rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-800 relative">
            <img
              src={book.cover_image}
              alt={book.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-4 flex flex-col justify-end text-white">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#F4A261]">
                {book.location}
              </span>
              <p className="font-serif text-lg font-bold leading-snug mt-0.5">
                {book.title}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
              <Eye className="size-3.5 text-[#0D6F73] dark:text-teal-400" />
              {book.views} views
            </span>
            <span>{book.readTime}</span>
          </div>

          {/* Chapter List */}
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Chapters
            </p>
            {book.chapters.map((ch, idx) => (
              <button
                key={ch.title}
                type="button"
                onClick={() => setChapterIndex(idx)}
                className={cn(
                  "w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                  idx === chapterIndex
                    ? "bg-[#0D6F73] text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                {ch.title}
              </button>
            ))}
          </div>
        </aside>

        {/* Right: Comfortable Reading Column */}
        <article className="md:col-span-8 lg:col-span-9">
          <div className="max-w-prose mx-auto space-y-6">
            <header className="space-y-2 border-b border-slate-200/80 dark:border-slate-800 pb-5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0D6F73] dark:text-teal-400">
                <BookOpen className="size-3.5" />
                {chapter.title}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white leading-tight">
                {book.title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                By <span className="font-bold text-slate-700 dark:text-slate-200">{userName}</span> · {chapter.summary}
              </p>
            </header>

            <div className="font-serif text-lg leading-relaxed text-slate-700 dark:text-slate-300 space-y-5">
              {chapter.body.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            <footer className="pt-6 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => setChapterIndex((i) => Math.max(0, i - 1))}
                className="w-full sm:w-auto min-h-[48px] px-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="size-4" />
                Previous Chapter
              </button>

              <button
                type="button"
                disabled={!hasNext}
                onClick={() => setChapterIndex((i) => Math.min(book.chapters.length - 1, i + 1))}
                className="w-full sm:w-auto min-h-[48px] px-6 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                Next Chapter
                <ChevronRight className="size-4" />
              </button>
            </footer>
          </div>
        </article>
      </div>
    </div>
  )
}
