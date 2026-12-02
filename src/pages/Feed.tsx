import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { MessageSquarePlus, Compass } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { fetchPosts, deletePost, type Post } from "@/lib/api/content"
import { StoriesRow } from "@/components/feed/StoriesRow"
import { PostCard } from "@/components/feed/PostCard"
import { Skeleton } from "@/components/ui/Skeleton"

export default function Feed() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadFeed() {
      try {
        const [{ data: authData }, fetchedPosts] = await Promise.all([
          supabase.auth.getUser(),
          fetchPosts(),
        ])

        if (!active) return
        setCurrentUserId(authData?.user?.id ?? null)
        setPosts(fetchedPosts)
      } catch (err) {
        console.error("Failed to load feed:", err)
        if (active) toast.error("Failed to load community feed.")
      } finally {
        if (active) setLoading(false)
      }
    }

    loadFeed()
    return () => {
      active = false
    }
  }, [])

  const handleDeletePost = async (id: string) => {
    try {
      await deletePost(id)
      setPosts((prev) => prev.filter((p) => p.id !== id))
      toast.success("Post deleted.")
    } catch (err) {
      console.error("Failed to delete post:", err)
      toast.error("Failed to delete post.")
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Community Feed
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real stories, local tips, and trip budgets from AusaGuide travelers and hosts.
          </p>
        </div>

        <Link
          to="/content"
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold shadow-sm transition-colors shrink-0"
        >
          <MessageSquarePlus className="size-4" />
          <span>Share Experience</span>
        </Link>
      </div>

      {/* 24-Hour Stories Row */}
      <StoriesRow />

      {/* Feed Posts */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-56 w-full rounded-3xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 text-center flex flex-col items-center gap-3">
          <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
            <Compass className="size-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">No posts yet. Be the first to share!</h2>
          <p className="text-sm text-slate-500 max-w-sm">
            Share your latest Kenyan experience, travel tips, or trip budget breakdown with the community.
          </p>
          <Link
            to="/content"
            className="mt-2 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 text-sm font-bold transition-colors"
          >
            <MessageSquarePlus className="size-4" />
            <span>Create First Post</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={currentUserId}
              onDelete={handleDeletePost}
            />
          ))}
        </div>
      )}
    </div>
  )
}
