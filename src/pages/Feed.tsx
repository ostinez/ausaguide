import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import {
  MessageSquarePlus,
  Compass,
  Send,
  Loader2,
  Heart,
  Trash2,
  MessageCircle,
} from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import {
  fetchPosts,
  deletePost,
  fetchPostComments,
  addComment,
  toggleCommentLike,
  deleteComment,
  type Post,
  type Comment,
} from "@/lib/api/content"
import { StoriesRow } from "@/components/feed/StoriesRow"
import { PostCard } from "@/components/feed/PostCard"
import { CreatePostModal } from "@/components/feed/CreatePostModal"
import { Skeleton } from "@/components/ui/Skeleton"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

export default function Feed() {
  const { postId: highlightedPostId } = useParams<{ postId?: string }>()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [postModalOpen, setPostModalOpen] = useState(false)
  const [feedFilter, setFeedFilter] = useState<"all" | "saved">("all")
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set())

  // Bottom sheet comments state
  const [activeCommentPost, setActiveCommentPost] = useState<Post | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [commentInput, setCommentInput] = useState("")
  const [submittingComment, setSubmittingComment] = useState(false)

  useEffect(() => {
    let active = true

    async function loadFeed() {
      try {
        const [{ data: authData }, fetchedPosts] = await Promise.all([
          supabase.auth.getUser(),
          fetchPosts(0, 20),
        ])

        if (!active) return
        setCurrentUserId(authData?.user?.id ?? null)
        setPosts(fetchedPosts)
        setHasMore(fetchedPosts.length === 20)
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

  useEffect(() => {
    const handlePostCreated = (e: Event) => {
      const created = (e as CustomEvent<Post>).detail
      if (created) {
        setPosts((prev) =>
          prev.some((p) => p.id === created.id) ? prev : [created, ...prev]
        )
      }
    }
    window.addEventListener("ausaguide:post-created", handlePostCreated)
    return () => window.removeEventListener("ausaguide:post-created", handlePostCreated)
  }, [])

  useEffect(() => {
    if (!highlightedPostId || loading || posts.length === 0) return
    const el = document.getElementById(`post-${highlightedPostId}`)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" })
    }
  }, [highlightedPostId, loading, posts])

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      const nextPosts = await fetchPosts(posts.length, 20)
      setPosts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id))
        return [...prev, ...nextPosts.filter((p) => !existingIds.has(p.id))]
      })
      setHasMore(nextPosts.length === 20)
    } catch (err) {
      console.error("Failed to load more posts:", err)
      toast.error("Failed to load more posts.")
    } finally {
      setLoadingMore(false)
    }
  }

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

  const handleOpenComments = async (post: Post) => {
    setActiveCommentPost(post)
    setComments([])
    setCommentInput("")
    setLoadingComments(true)
    try {
      const fetched = await fetchPostComments(post.id, currentUserId)
      setComments(fetched)
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, comments_count: fetched.length } : p
        )
      )
    } catch (err) {
      console.error("Failed to load comments:", err)
      toast.error("Failed to load comments.")
    } finally {
      setLoadingComments(false)
    }
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeCommentPost) return
    if (!currentUserId) {
      toast.error("Please sign in to comment on posts.")
      return
    }
    const text = commentInput.trim()
    if (!text || submittingComment) return

    const tempId = `temp-${Date.now()}`
    const optimisticComment: Comment = {
      id: tempId,
      post_id: activeCommentPost.id,
      user_id: currentUserId,
      content: text,
      created_at: new Date().toISOString(),
      author: {
        id: currentUserId,
        full_name: localStorage.getItem("user_name") || "You",
        avatar_url: null,
      },
      likes_count: 0,
      liked_by_me: false,
    }

    setComments((prev) => [...prev, optimisticComment])
    setCommentInput("")
    setPosts((prev) =>
      prev.map((p) =>
        p.id === activeCommentPost.id
          ? { ...p, comments_count: (p.comments_count ?? 0) + 1 }
          : p
      )
    )
    setSubmittingComment(true)

    try {
      const created = await addComment(activeCommentPost.id, currentUserId, text)
      setComments((prev) => prev.map((c) => (c.id === tempId ? created : c)))
      toast.success("Comment added!")
    } catch (err) {
      console.error("Failed to add comment:", err)
      setComments((prev) => prev.filter((c) => c.id !== tempId))
      setPosts((prev) =>
        prev.map((p) =>
          p.id === activeCommentPost.id
            ? { ...p, comments_count: Math.max(0, (p.comments_count ?? 1) - 1) }
            : p
        )
      )
      setCommentInput(text)
      toast.error("Could not post comment.")
    } finally {
      setSubmittingComment(false)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!activeCommentPost) return
    try {
      await deleteComment(commentId)
      setComments((prev) => prev.filter((c) => c.id !== commentId))
      setPosts((prev) =>
        prev.map((p) =>
          p.id === activeCommentPost.id
            ? { ...p, comments_count: Math.max(0, (p.comments_count ?? 1) - 1) }
            : p
        )
      )
      toast.success("Comment deleted.")
    } catch (err) {
      console.error("Failed to delete comment:", err)
      toast.error("Failed to delete comment.")
    }
  }

  const handleToggleCommentLike = async (commentId: string, currentlyLiked: boolean) => {
    if (!currentUserId) {
      toast.error("Please sign in to like comments.")
      return
    }
    const nextLiked = !currentlyLiked
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? {
              ...c,
              liked_by_me: nextLiked,
              likes_count: Math.max(0, (c.likes_count ?? 0) + (nextLiked ? 1 : -1)),
            }
          : c
      )
    )
    try {
      await toggleCommentLike(commentId, currentUserId, nextLiked)
    } catch (err) {
      console.error("Failed to toggle comment like:", err)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Community Feed
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real stories, local tips, and trip budgets from AusaGuide travelers and hosts.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-1">
            <button
              type="button"
              onClick={() => setFeedFilter("all")}
              className={cn(
                "px-3.5 min-h-[38px] rounded-full text-xs font-semibold transition-all active:scale-95",
                feedFilter === "all"
                  ? "bg-[#0D6F73] text-white"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
              )}
            >
              All
            </button>
            <button
              type="button"
              onClick={async () => {
                setFeedFilter("saved")
                if (currentUserId) {
                  const { data } = await supabase
                    .from("saves")
                    .select("post_id")
                    .eq("user_id", currentUserId)
                    .not("post_id", "is", null)
                  setSavedPostIds(new Set((data ?? []).map((r: any) => r.post_id).filter(Boolean)))
                }
              }}
              className={cn(
                "px-3.5 min-h-[38px] rounded-full text-xs font-semibold transition-all active:scale-95",
                feedFilter === "saved"
                  ? "bg-[#0D6F73] text-white"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
              )}
            >
              Saved
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPostModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold shadow-sm transition-transform duration-200 shrink-0 cursor-pointer active:scale-95"
          >
            <MessageSquarePlus className="size-4" />
            <span>Share Experience</span>
          </button>
        </div>
      </div>

      {/* 24-Hour Stories Row */}
      <StoriesRow />

      {/* Feed Posts */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full shrink-0" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-3.5 w-32 rounded-full" />
                  <Skeleton className="h-2.5 w-20 rounded-full" />
                </div>
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-full rounded-full" />
                <Skeleton className="h-3.5 w-4/5 rounded-full" />
              </div>
              <Skeleton className="h-48 w-full rounded-2xl" />
              <div className="flex items-center gap-4 pt-1">
                <Skeleton className="h-4 w-14 rounded-full" />
                <Skeleton className="h-4 w-14 rounded-full" />
                <Skeleton className="h-4 w-14 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : (feedFilter === "saved" ? posts.filter((p) => savedPostIds.has(p.id)) : posts).length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl py-12 px-6 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-black/5 dark:border-white/10 text-center flex flex-col items-center gap-3">
          <div className="size-12 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
            <Compass className="size-6" />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
            It&apos;s quiet here. Be the first to share your travel story!
          </p>
          <button
            type="button"
            onClick={() => setPostModalOpen(true)}
            className="mt-2 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 text-sm font-bold transition-transform duration-150 ease-out active:scale-[0.97] cursor-pointer"
          >
            <MessageSquarePlus className="size-4" />
            <span>+ Create Post</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6 momentum-scroll">
          {(feedFilter === "saved" ? posts.filter((p) => savedPostIds.has(p.id)) : posts).map((post, index) => (
            <div
              key={post.id}
              id={`post-${post.id}`}
              className={cn(
                index < 8 ? "stagger-item" : undefined,
                highlightedPostId === post.id && "ring-2 ring-[#0D6F73] rounded-3xl"
              )}
              style={index < 8 ? { animationDelay: `${index * 60}ms` } : undefined}
            >
              <PostCard
                post={post}
                currentUserId={currentUserId}
                onDelete={handleDeletePost}
                onOpenComments={handleOpenComments}
              />
            </div>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMore}
                className="min-h-[48px] px-8 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white shadow-sm transition-all active:scale-[0.97] disabled:opacity-60 cursor-pointer"
              >
                {loadingMore ? "Loading..." : "Load More"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Create Feed Post Modal */}
      <CreatePostModal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
      />

      {/* Comments Bottom Sheet */}
      <Sheet
        open={Boolean(activeCommentPost)}
        onOpenChange={(open) => {
          if (!open) setActiveCommentPost(null)
        }}
      >
        <SheetContent
          side="bottom"
          className="rounded-t-3xl max-h-[82vh] bg-[#FAF9F6] dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 p-0 flex flex-col max-w-2xl mx-auto"
        >
          <SheetHeader className="px-6 pt-5 pb-4 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 rounded-t-3xl">
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-2" />
            <SheetTitle className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageCircle className="size-5 text-[#0D6F73]" />
              <span>Comments ({comments.length})</span>
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {activeCommentPost?.author?.full_name
                ? `Discussion on ${activeCommentPost.author.full_name}'s post`
                : "Join the conversation"}
            </SheetDescription>
          </SheetHeader>

          {/* Comments List */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
            {loadingComments ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
                <Loader2 className="size-6 animate-spin text-[#0D6F73]" />
                <span className="text-xs font-medium">Loading comments...</span>
              </div>
            ) : comments.length === 0 ? (
              <div className="py-12 text-center space-y-1">
                <p className="text-sm font-bold text-slate-800">No comments yet</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Be the first to share your thoughts below.</p>
              </div>
            ) : (
              comments.map((comment) => {
                const isAuthor = comment.user_id === currentUserId
                const authorName = comment.author?.full_name ?? "Traveler"
                return (
                  <div
                    key={comment.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-start gap-3"
                  >
                    <Avatar className="size-9 border border-slate-200 shrink-0">
                      <AvatarImage src={comment.author?.avatar_url ?? ""} />
                      <AvatarFallback className="bg-[#0D6F73]/10 text-[#0D6F73] text-xs font-bold">
                        {getInitials(authorName)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {authorName}
                          </span>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                          </span>
                        </div>
                        {isAuthor && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-slate-400 hover:text-red-500 p-1 cursor-pointer"
                            title="Delete comment"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>

                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                        {comment.content}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          handleToggleCommentLike(comment.id, Boolean(comment.liked_by_me))
                        }
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-semibold pt-1 cursor-pointer transition-colors",
                          comment.liked_by_me
                            ? "text-red-500"
                            : "text-slate-400 hover:text-slate-700 dark:text-slate-300"
                        )}
                      >
                        <Heart
                          className={cn(
                            "size-3.5",
                            comment.liked_by_me && "fill-red-500 text-red-500"
                          )}
                        />
                        {(comment.likes_count ?? 0) > 0 && <span>{comment.likes_count}</span>}
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Add Comment Input */}
          <form
            onSubmit={handleAddComment}
            className="px-6 py-4 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder={currentUserId ? "Write a comment..." : "Sign in to comment..."}
              disabled={!currentUserId || submittingComment}
              className="flex-1 h-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
            />
            <button
              type="submit"
              disabled={!commentInput.trim() || submittingComment || !currentUserId}
              className="min-h-[48px] min-w-[48px] px-5 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer active:scale-95 transition-transform duration-200 shrink-0"
              title="Post comment"
            >
              {submittingComment ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <Send className="size-4" />
                  <span className="hidden sm:inline">Post</span>
                </>
              )}
            </button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
