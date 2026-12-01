import { useState } from "react"
import { Link } from "react-router-dom"
import {
  Plus,
  Heart,
  MessageCircle,
  Share2,
  BadgeCheck,
  Globe,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface StoryItem {
  id: string
  name: string
  avatar: string
}

interface FeedPost {
  id: string
  author: string
  avatar: string
  buddies: number
  isHost: boolean
  timestamp: string
  snippet: string
  transport: number
  food: number
  activities: number
  budgetTag: "#StrictBudget" | "#WorthTheSplurge"
  likes: number
  comments: number
}

const STORIES: StoryItem[] = [
  {
    id: "s1",
    name: "David K.",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
  },
  {
    id: "s2",
    name: "Sarah",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
  },
  {
    id: "s3",
    name: "Grace N.",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80",
  },
  {
    id: "s4",
    name: "Hassan",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80",
  },
]

const MOCK_POSTS: FeedPost[] = [
  {
    id: "post-1",
    author: "Sarah",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
    buddies: 38,
    isHost: false,
    timestamp: "2h ago",
    snippet:
      "Diani was amazing, but I learned a lot about the hidden costs of beach transfers and reef gear. Here is my honest breakdown so you can plan smarter!",
    transport: 5000,
    food: 3500,
    activities: 2000,
    budgetTag: "#StrictBudget",
    likes: 42,
    comments: 9,
  },
  {
    id: "post-2",
    author: "Grace Nanjala",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80",
    buddies: 142,
    isHost: true,
    timestamp: "5h ago",
    snippet:
      "Guided a sunrise walk along the Talek river today! If you're planning a Mara trip this month, here's what a typical day costs on the ground.",
    transport: 6500,
    food: 2800,
    activities: 4200,
    budgetTag: "#WorthTheSplurge",
    likes: 87,
    comments: 19,
  },
  {
    id: "post-3",
    author: "David Kamau",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
    buddies: 94,
    isHost: true,
    timestamp: "1d ago",
    snippet:
      "Nairobi National Park at 6:30 AM is unbeatable. Kept transport tight by sharing a safari van with two other AusaGuide travelers.",
    transport: 3200,
    food: 1800,
    activities: 4000,
    budgetTag: "#StrictBudget",
    likes: 64,
    comments: 14,
  },
]

export default function Feed() {
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set())

  const toggleLike = (id: string) => {
    setLikedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleCopyLink = (postId: string) => {
    const url = `${window.location.origin}/feed#${postId}`
    navigator.clipboard?.writeText(url).catch(() => {})
    toast.success("Post link copied to clipboard!")
  }

  return (
    <div className="space-y-6 pb-24 relative">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          Community Feed
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Real travel stories, live moments, and honest trip budgets.
        </p>
      </div>

      {/* Safety Filter Banner */}
      <div className="rounded-2xl bg-[#0D6F73]/8 border border-[#0D6F73]/20 px-4 py-3 text-xs font-medium text-[#0D6F73]">
        🛡️ For your safety, sharing phone numbers or external links in posts is restricted to keep the AusaGuide community secure.
      </div>

      {/* Top Section: Stories */}
      <div className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white border border-slate-200/80">
        <div className="overflow-x-auto flex gap-4 pb-1">
          {/* Your Story */}
          <button
            type="button"
            onClick={() => toast.info("Story upload coming soon!")}
            className="flex flex-col items-center gap-1.5 shrink-0 min-h-[48px] transition-transform active:scale-95"
          >
            <div className="size-16 rounded-full border-2 border-dashed border-[#0D6F73]/50 bg-[#FAF9F6] flex items-center justify-center text-[#0D6F73]">
              <Plus className="size-6" />
            </div>
            <span className="text-[11px] font-bold text-slate-700">Your Story</span>
          </button>

          {STORIES.map((story) => (
            <button
              key={story.id}
              type="button"
              className="flex flex-col items-center gap-1.5 shrink-0 min-h-[48px] transition-transform active:scale-95"
            >
              <div className="size-16 rounded-full p-[2.5px] bg-gradient-to-tr from-[#F4A261] via-rose-500 to-[#0D6F73] overflow-hidden">
                <img
                  src={story.avatar}
                  alt={story.name}
                  className="w-full h-auto aspect-square rounded-full object-cover border-2 border-white"
                  loading="lazy"
                />
              </div>
              <span className="text-[11px] font-semibold text-slate-600">{story.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Feed List */}
      <div className="max-w-2xl mx-auto w-full px-4 space-y-6">
        {MOCK_POSTS.map((post) => {
          const liked = likedIds.has(post.id)
          const total = post.transport + post.food + post.activities

          return (
            <article
              key={post.id}
              id={post.id}
              className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white border border-slate-200/80 space-y-4"
            >
              {/* Header */}
              <div className="flex items-center gap-3">
                <div className="size-11 rounded-full overflow-hidden border border-slate-200 shrink-0">
                  <img
                    src={post.avatar}
                    alt={post.author}
                    className="w-full h-auto aspect-square object-cover"
                    loading="lazy"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-900">
                      {post.author}
                    </span>
                    {post.isHost ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0D6F73] text-white">
                        <BadgeCheck className="size-3" />
                        Verified Host
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        Traveler
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                    <span>{post.buddies} Travel Buddies</span>
                    <span>·</span>
                    <span>{post.timestamp}</span>
                    <Globe className="size-3 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Body */}
              <p className="text-sm text-slate-700 leading-relaxed max-w-prose">{post.snippet}</p>

              {/* Journal Link */}
              <div>
                <Link
                  to="/journal"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold px-5 min-h-[48px] shadow-sm transition-all active:scale-95"
                >
                  <span>📖 Read the full story in my Journal</span>
                </Link>
              </div>

              {/* Trip Budget Breakdown */}
              <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                    Trip Budget Breakdown
                  </p>
                  <span className="text-[11px] font-bold text-[#0D6F73]">
                    Total: KES {total.toLocaleString()}
                  </span>
                </div>

                <div className="space-y-2 text-xs font-semibold text-slate-700">
                  <div className="flex items-center justify-between">
                    <span>🚗 Transport</span>
                    <span className="font-bold text-slate-900">
                      KES {post.transport.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>🍲 Food</span>
                    <span className="font-bold text-slate-900">
                      KES {post.food.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>🎟️ Activities</span>
                    <span className="font-bold text-slate-900">
                      KES {post.activities.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <span
                    className={cn(
                      "inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold",
                      post.budgetTag === "#StrictBudget"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-[#F4A261]/25 text-[#b8621d]"
                    )}
                  >
                    {post.budgetTag}
                  </span>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-bold text-slate-600">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => toggleLike(post.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 min-h-[48px] px-2 transition-colors",
                      liked ? "text-rose-500" : "hover:text-rose-500"
                    )}
                  >
                    <Heart className={cn("size-4", liked && "fill-rose-500")} />
                    <span>{post.likes + (liked ? 1 : 0)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toast.info("Comments opening soon!")}
                    className="inline-flex items-center gap-1.5 min-h-[48px] px-2 hover:text-[#0D6F73] transition-colors"
                  >
                    <MessageCircle className="size-4" />
                    <span>{post.comments}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyLink(post.id)}
                  className="inline-flex items-center gap-1.5 px-4 min-h-[48px] rounded-full bg-slate-100 hover:bg-[#0D6F73]/10 hover:text-[#0D6F73] transition-colors"
                >
                  <Share2 className="size-3.5" />
                  <span>Copy Link</span>
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {/* Floating Action Button (FAB) */}
      <button
        type="button"
        onClick={() => toast.info("Share Experience composer coming soon!")}
        className="fixed bottom-20 lg:bottom-8 right-6 lg:right-8 z-30 rounded-full bg-[#F4A261] hover:bg-[#e5924f] text-slate-950 font-bold text-sm px-6 min-h-[48px] shadow-lg inline-flex items-center gap-2 transition-all active:scale-95"
      >
        <Plus className="size-4" />
        <span>Share Experience</span>
      </button>
    </div>
  )
}
