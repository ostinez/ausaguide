import { BookOpen, Plus, Bookmark } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

interface JournalChapter {
  title: string
  summary: string
}

interface JournalBook {
  id: string
  title: string
  cover_image: string
  chapters: JournalChapter[]
}

const MOCK_BOOKS: JournalBook[] = [
  {
    id: "book-1",
    title: "The Maasai Mara Chronicles",
    cover_image:
      "https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80",
    chapters: [
      { title: "Ch 1: The Journey Begins", summary: "Dawn departure from Nairobi." },
      { title: "Ch 2: Meeting the Locals", summary: "Stories around the Talek river." },
      { title: "Ch 3: Sunset on the Plains", summary: "Golden hour with the pride." },
    ],
  },
  {
    id: "book-2",
    title: "Diani Coastal Tides",
    cover_image:
      "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=800&q=80",
    chapters: [
      { title: "Ch 1: Sunrise Over the Reef", summary: "Early boat out to Kisite." },
      { title: "Ch 2: Swahili Spice Markets", summary: "Exploring local coastal flavors." },
    ],
  },
  {
    id: "book-3",
    title: "Nairobi Wild & Urban",
    cover_image:
      "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=800&q=80",
    chapters: [
      { title: "Ch 1: Lions at Dawn", summary: "Morning game drive with skyline views." },
      { title: "Ch 2: Karura Forest Trails", summary: "Waterfalls inside the city." },
      { title: "Ch 3: Rooftop Coffee Notes", summary: "Conversations with local creatives." },
    ],
  },
]

export default function Journal() {
  const userName = localStorage.getItem("user_name") || "Amina Mohamed"

  return (
    <div className="rounded-3xl bg-[#F3EFE6] border border-amber-900/10 p-6 sm:p-8 space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            My Travel Journal
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Your personal library of Kenyan stories, chapters, and travel memories.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => toast.info("Journal story editor coming soon!")}
          className="rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 font-bold text-xs sm:text-sm px-5 min-h-[48px] shadow-sm self-start sm:self-auto"
        >
          <Plus className="size-4 mr-1.5" />
          Write a New Story
        </Button>
      </div>

      {/* Library Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {MOCK_BOOKS.map((book) => {
          const firstChapter = book.chapters[0]?.title || "Ch 1: The Journey Begins"
          return (
            <article
              key={book.id}
              className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white border border-slate-200/80 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between gap-4"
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-5 flex flex-col justify-end text-white">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#F4A261]">
                      Travel Book
                    </span>
                    <h2 className="font-serif text-xl font-bold leading-snug mt-1">
                      {book.title}
                    </h2>
                    <p className="text-xs text-white/80 mt-1">By {userName}</p>
                  </div>
                </div>

                {/* Chapter Preview */}
                <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <Bookmark className="size-3.5 text-[#0D6F73] shrink-0" />
                  <span className="truncate">
                    {firstChapter} • {book.chapters.length} Chapters
                  </span>
                </p>
              </div>

              {/* Action */}
              <Button
                type="button"
                onClick={() => toast.info(`Opening "${book.title}"...`)}
                className="w-full rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold min-h-[48px] gap-1.5"
              >
                <BookOpen className="size-3.5" />
                Read Book
              </Button>
            </article>
          )
        })}
      </div>
    </div>
  )
}
