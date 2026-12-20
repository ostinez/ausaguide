import { useState, useEffect, useRef, memo } from "react"
import { Link } from "react-router-dom"
import {
  Trash2,
  Edit3,
  Heart,
  MessageCircle,
  Send,
  X,
  Check,
  Loader2,
  Eye,
  Medal,
  MapPin,
  Shield,
  Link2,
  BookOpen,
  Copy,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { VerificationBadge } from "@/components/common/VerificationBadge"
import { supabase } from "@/lib/supabase"
import {
  type Post,
  type PostLiker,
  type Comment,
  fetchPostLikers,
  updatePost,
  deletePost,
  toggleLike,
  toggleSave,
  trackView,
  fetchPostComments,
  addComment,
  toggleCommentLike,
  deleteComment,
} from "@/lib/api/content"
import { cn, formatSocialLink } from "@/lib/utils"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"

const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
)

const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
)

const TikTokIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
)

const RedditIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v8" />
    <path d="M8 12h8" />
  </svg>
)

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

function PrivatePostImage({
  src,
  alt,
  className,
  onClick,
}: {
  src: string
  alt?: string
  className?: string
  onClick?: () => void
}) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        let path = src
        if (src.includes("/object/public/posts/")) {
          path = src.split("/object/public/posts/")[1]
        } else if (src.includes("/object/sign/posts/")) {
          path = src.split("/object/sign/posts/")[1]?.split("?")[0]
        } else if (src.includes("/object/public/chat-images/")) {
          path = src.split("/object/public/chat-images/")[1]
          const { data, error } = await supabase.storage.from("chat-images").createSignedUrl(path, 3600)
          if (!error && data?.signedUrl && active) {
            setSignedUrl(data.signedUrl)
            return
          }
        }
        const { data, error } = await supabase.storage.from("posts").createSignedUrl(path, 3600)
        if (!error && data?.signedUrl && active) {
          setSignedUrl(data.signedUrl)
        } else if (active) {
          setSignedUrl(src)
        }
      } catch {
        if (active) setSignedUrl(src)
      }
    }
    if (src) load()
    return () => {
      active = false
    }
  }, [src])

  if (!signedUrl) return <div className={cn("bg-muted/20 animate-pulse rounded-xl w-full h-full min-h-[4rem]", className)} />

  return (
    <img
      src={signedUrl}
      alt={alt}
      className={className}
      onClick={onClick}
      loading="lazy"
      decoding="async"
    />
  )
}

function LikeListModal({
  postId,
  likeCount,
  likers,
  onClose,
}: {
  postId: string
  likeCount: number
  likers: PostLiker[]
  onClose: () => void
}) {
  const [fullLikers, setFullLikers] = useState<PostLiker[]>(likers)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = ""
    }
  }, [])

  useEffect(() => {
    if (likeCount === 0) return
    setLoading(true)
    fetchPostLikers(postId)
      .then(setFullLikers)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [postId, likeCount])

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 animate-in fade-in duration-200" />
      <div
        className="relative z-10 w-full max-w-sm rounded-2xl border border-border/60 bg-[#16161a] shadow-2xl flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
          <div className="flex items-center gap-2">
            <Heart className="size-4 fill-red-500 stroke-red-500" />
            <span className="font-bold text-foreground text-sm">
              {likeCount} {likeCount === 1 ? "Like" : "Likes"}
            </span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-3 space-y-1">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : fullLikers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2">
              <Heart className="size-8 text-muted-foreground/30" />
              <p className="text-xs text-muted-foreground">No likes yet</p>
            </div>
          ) : (
            fullLikers.map((liker) => (
              <div key={liker.user_id} className="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-card shadow-modern transition-colors">
                <Avatar className="size-9 shrink-0">
                  <AvatarImage src={liker.profile?.avatar_url ?? ""} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                    {initials(liker.profile?.full_name ?? "U")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{liker.profile?.full_name ?? "Unknown User"}</p>
                  {liker.created_at && (
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Liked {formatDistanceToNow(new Date(liker.created_at), { addSuffix: true })}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export interface PostCardProps {
  post: Post
  currentUserId: string | null
  onDelete: (id: string) => void
  onImageClick?: (urls: string[], index: number) => void
  isFollowing?: boolean
  onFollowToggle?: (authorId: string) => void
  onLikesChange?: (postId: string, newLikes: PostLiker[]) => void
  onOpenComments?: (post: Post) => void
}

export const PostCard = memo(function PostCard({
  post,
  currentUserId,
  onDelete,
  onImageClick = () => {},
  onLikesChange = () => {},
  onOpenComments,
}: PostCardProps) {
  const isOwn = post.user_id === currentUserId
  const [editing, setEditing] = useState(false)
  const [editContent, setEditContent] = useState(post.content)
  const [saving, setSaving] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)
  const [showLikeModal, setShowLikeModal] = useState(false)
  const [likingInProgress, setLikingInProgress] = useState(false)
  const [localLikes, setLocalLikes] = useState<PostLiker[]>(post.likes || [])
  const [localSaves, setLocalSaves] = useState<{ user_id: string }[]>(post.saves || [])
  const [viewCount, setViewCount] = useState(post.view_count ?? 0)

  useEffect(() => {
    setLocalLikes(post.likes || [])
  }, [post.likes])

  useEffect(() => {
    setLocalSaves(post.saves || [])
  }, [post.saves])

  // Socials edit state
  const [editInstagram, setEditInstagram] = useState(post.instagram || "")
  const [editTiktok, setEditTiktok] = useState(post.tiktok || "")
  const [editFacebook, setEditFacebook] = useState(post.facebook || "")
  const [editReddit, setEditReddit] = useState(post.reddit || "")
  const [showEditSocials, setShowEditSocials] = useState(false)

  // Comments state
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState<Comment[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [commentsLoaded, setCommentsLoaded] = useState(false)
  const [commentInput, setCommentInput] = useState("")
  const [submittingComment, setSubmittingComment] = useState(false)
  const [commentCount, setCommentCount] = useState(post.comments_count ?? 0)
  const commentsEndRef = useRef<HTMLDivElement>(null)

  // View tracking
  useEffect(() => {
    if (post.id) {
      trackView("post", post.id, currentUserId).then((didTrack) => {
        if (didTrack) setViewCount((prev) => prev + 1)
      })
    }
  }, [post.id, currentUserId])

  useEffect(() => {
    setCommentCount(post.comments_count ?? 0)
  }, [post.comments_count])

  // Load comments when expanded (or delegate to bottom sheet)
  const toggleCommentsSection = async () => {
    if (onOpenComments) {
      onOpenComments(post)
      return
    }

    const nextState = !showComments
    setShowComments(nextState)

    if (nextState && !commentsLoaded) {
      setLoadingComments(true)
      try {
        const data = await fetchPostComments(post.id, currentUserId)
        setComments(data)
        setCommentCount(data.length)
        setCommentsLoaded(true)
      } catch (err: any) {
        console.error("Failed to load comments:", err)
        toast.error("Failed to load comments")
      } finally {
        setLoadingComments(false)
      }
    }
  }

  // Submit comment (optimistic UI)
  const handleCommentSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!commentInput.trim() || submittingComment) return

    if (!currentUserId) {
      toast.error("Please sign in to comment on posts.")
      return
    }

    const text = commentInput.trim()
    const tempId = `temp-${Date.now()}`
    const optimisticComment: Comment = {
      id: tempId,
      post_id: post.id,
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
    setCommentCount((prev) => prev + 1)
    setCommentInput("")
    setSubmittingComment(true)

    try {
      const newComment = await addComment(post.id, currentUserId, text)
      setComments((prev) => prev.map((c) => (c.id === tempId ? newComment : c)))
      toast.success("Comment added!")
      setTimeout(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: "smooth" })
      }, 100)
    } catch (err: any) {
      console.error("Failed to add comment:", err)
      setComments((prev) => prev.filter((c) => c.id !== tempId))
      setCommentCount((prev) => Math.max(0, prev - 1))
      setCommentInput(text)
      toast.error("Could not post comment.")
    } finally {
      setSubmittingComment(false)
    }
  }

  // Toggle comment like
  const handleToggleCommentLike = async (commentId: string, currentLiked: boolean) => {
    if (!currentUserId) {
      toast.error("Please sign in to like comments.")
      return
    }

    // Optimistic update
    setComments((prev) =>
      prev.map((c) => {
        if (c.id === commentId) {
          const nextLiked = !currentLiked
          const nextCount = nextLiked ? (c.likes_count || 0) + 1 : Math.max(0, (c.likes_count || 0) - 1)
          return { ...c, liked_by_me: nextLiked, likes_count: nextCount }
        }
        return c
      })
    )

    try {
      await toggleCommentLike(commentId, currentUserId, !currentLiked)
    } catch (err: any) {
      console.error("Error toggling comment like:", err)
      // Revert on error
      setComments((prev) =>
        prev.map((c) => {
          if (c.id === commentId) {
            return { ...c, liked_by_me: currentLiked, likes_count: c.likes_count }
          }
          return c
        })
      )
      toast.error("Failed to update like.")
    }
  }

  // Delete own comment
  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Delete this comment?")) return
    try {
      await deleteComment(commentId)
      setComments((prev) => prev.filter((c) => c.id !== commentId))
      setCommentCount((prev) => Math.max(0, prev - 1))
      toast.success("Comment deleted.")
    } catch (err: any) {
      toast.error(err.message || "Failed to delete comment.")
    }
  }

  const authorRole = post.author?.role ?? "traveler"
  const profileHref = authorRole === "host" ? `/host/${post.user_id}` : `/traveler/${post.user_id}`

  const likesList = localLikes
  const savesList = localSaves
  const liked = currentUserId ? likesList.some((l) => l.user_id === currentUserId) : false
  const saved = currentUserId ? savesList.some((s) => s.user_id === currentUserId) : false

  const [linkedJournals, setLinkedJournals] = useState<
    { id: string; title: string; user_id: string | null; is_public: boolean | null }[]
  >([])

  useEffect(() => {
    let active = true
    async function loadLinkedJournals() {
      try {
        const { data: links } = await supabase
          .from("post_journals")
          .select("journal_id")
          .eq("post_id", post.id)

        const ids = Array.from(
          new Set([
            ...((links ?? []).map((l: any) => l.journal_id).filter(Boolean)),
            ...(post.journal_id ? [post.journal_id] : []),
          ])
        ) as string[]

        if (ids.length === 0) return

        const { data: journalsData } = await supabase
          .from("journals")
          .select("id, title, user_id, is_public")
          .in("id", ids)

        if (active && journalsData) {
          const visible = (journalsData as any[]).filter(
            (j) => j.is_public !== false || j.user_id === currentUserId
          )
          setLinkedJournals(visible)
        }
      } catch {
        // non-fatal
      }
    }
    loadLinkedJournals()
    return () => {
      active = false
    }
  }, [post.id, post.journal_id, currentUserId])

  const handleLike = async () => {
    if (!currentUserId) {
      toast.error("Please sign in to like posts.")
      return
    }
    if (likingInProgress) return
    setLikingInProgress(true)
    const wasLiked = liked
    const prevLikes = likesList
    const newLikes = wasLiked
      ? likesList.filter((l) => l.user_id !== currentUserId)
      : [...likesList, { user_id: currentUserId, created_at: new Date().toISOString() }]
    setLocalLikes(newLikes)
    onLikesChange(post.id, newLikes)
    try {
      await toggleLike(post.id, currentUserId, !wasLiked)
    } catch (err: any) {
      console.error("Failed to toggle like:", err)
      setLocalLikes(prevLikes)
      onLikesChange(post.id, prevLikes)
      toast.error(err.message || "Failed to update like.")
    } finally {
      setLikingInProgress(false)
    }
  }

  const handleSave = async () => {
    if (!currentUserId) {
      toast.error("Please sign in to save posts.")
      return
    }
    const wasSaved = saved
    const prevSaves = savesList
    const nextSaves = wasSaved
      ? savesList.filter((s) => s.user_id !== currentUserId)
      : [...savesList, { user_id: currentUserId }]
    setLocalSaves(nextSaves)
    try {
      await toggleSave(post.id, currentUserId, !wasSaved)
      toast.success(!wasSaved ? "Saved to favorites!" : "Removed from favorites.")
    } catch (err: any) {
      console.error("Failed to toggle save:", err)
      setLocalSaves(prevSaves)
      toast.error(err.message || "Failed to save post.")
    }
  }

  const handleCopyLink = async () => {
    try {
      const shareUrl = `${window.location.origin}/feed/post/${post.id}`
      await navigator.clipboard.writeText(shareUrl)
      setLinkCopied(true)
      toast.success("Post link copied!")
      setTimeout(() => setLinkCopied(false), 2000)
    } catch {
      toast.error("Failed to copy link")
    }
  }

  const saveEdit = async () => {
    if (!editContent.trim()) return
    setSaving(true)
    try {
      const socialsObj = {
        instagram: editInstagram.trim() || null,
        tiktok: editTiktok.trim() || null,
        facebook: editFacebook.trim() || null,
        reddit: editReddit.trim() || null,
      }
      await updatePost(post.id, editContent, null, socialsObj)
      post.content = editContent
      post.instagram = socialsObj.instagram
      post.tiktok = socialsObj.tiktok
      post.facebook = socialsObj.facebook
      post.reddit = socialsObj.reddit
      setEditing(false)
      toast.success("Post updated.")
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm("Delete this post?")) return
    try {
      await deletePost(post.id)
      onDelete(post.id)
      toast.success("Post deleted.")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
      {/* ─── Header: Author Info & Actions ─── */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <Link to={profileHref} className="flex items-center gap-3 group">
            <Avatar className="size-10 ring-2 ring-transparent group-hover:ring-[#0D6F73]/30 transition-all">
              <AvatarImage src={post.profiles?.avatar_url ?? post.author?.avatar_url ?? ""} />
              <AvatarFallback className="bg-[#0D6F73]/10 text-[#0D6F73] text-xs font-semibold">
                {initials(post.profiles?.full_name || post.author?.full_name || "Anonymous Traveler")}
              </AvatarFallback>
            </Avatar>
            <div className="text-left">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-bold leading-tight group-hover:text-[#0D6F73] dark:group-hover:text-teal-400 transition-colors text-slate-900 dark:text-white">
                  {post.profiles?.full_name || post.author?.full_name || "Anonymous Traveler"}
                </span>
                {post.author?.host_tier === "certified_guide" && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0D6F73] bg-[#0D6F73]/10 border border-[#0D6F73]/20 rounded-full px-2.5 py-0.5 tracking-wide">
                    <Medal size={10} className="text-[#0D6F73]" />
                    <span>Certified Guide</span>
                  </span>
                )}
                {post.author?.host_tier === "local_host" && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0D6F73] bg-[#0D6F73]/10 border border-[#0D6F73]/20 rounded-full px-2.5 py-0.5 tracking-wide">
                    <VerificationBadge status="local_host" size="sm" className="text-[#0D6F73]" />
                    <span>Verified Host</span>
                  </span>
                )}
                {authorRole === "admin" && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100 border border-amber-200 rounded-full px-2.5 py-0.5 tracking-wide">
                    <Shield size={10} className="text-amber-600" />
                    <span>Admin</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
              </p>
            </div>
          </Link>

          <span className="text-xs text-slate-500 font-medium">
            • 142 Travel Buddies
          </span>
        </div>

        {isOwn && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => setEditing(!editing)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              {editing ? <X className="size-3.5" /> : <Edit3 className="size-3.5" />}
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ─── Content ─── */}
      {editing ? (
        <div className="space-y-3">
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={4}
            className="w-full text-sm bg-muted/40 rounded-xl px-3 py-2 text-foreground focus:outline-none border border-border/60 min-h-[120px] resize-y leading-relaxed"
          />

          <div className="space-y-2 border-t border-border/20 pt-2">
            <button
              type="button"
              onClick={() => setShowEditSocials(!showEditSocials)}
              className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5 font-semibold"
            >
              <Link2 className="size-3.5" />
              <span>{showEditSocials ? "Hide Social Links" : "Edit Social Links"}</span>
            </button>
            {showEditSocials && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-card shadow-modern rounded-xl border border-white/5 animate-in fade-in duration-200">
                {[
                  { id: "edit-instagram", label: "Instagram", placeholder: "@handle or URL", value: editInstagram, set: setEditInstagram },
                  { id: "edit-tiktok", label: "TikTok", placeholder: "@handle or URL", value: editTiktok, set: setEditTiktok },
                  { id: "edit-facebook", label: "Facebook", placeholder: "handle or URL", value: editFacebook, set: setEditFacebook },
                  { id: "edit-reddit", label: "Reddit", placeholder: "username or URL", value: editReddit, set: setEditReddit },
                ].map(({ id, label, placeholder, value, set }) => (
                  <div key={id} className="space-y-1">
                    <label htmlFor={id} className="text-[10px] font-bold text-muted-foreground uppercase">{label}</label>
                    <input
                      id={id}
                      type="text"
                      placeholder={placeholder}
                      value={value}
                      onChange={(e) => set(e.target.value)}
                      className="w-full rounded-lg border border-border/60 bg-background/50 px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/45 focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)} className="text-xs rounded-full">Cancel</Button>
            <Button size="sm" className="text-xs rounded-full" onClick={saveEdit} disabled={saving}>
              {saving ? <Loader2 className="size-3 animate-spin" /> : <><Check className="size-3 mr-1" />Save</>}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
            {post.content.replace(/\n*Trip Budget Breakdown:\n[\s\S]*$/i, "").trim()}
          </p>
          {linkedJournals.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pt-1">
              {linkedJournals.map((j) => (
                <Link
                  key={j.id}
                  to={`/journal/${j.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-2 shrink-0 min-h-[48px] px-4 rounded-full bg-[#0D6F73]/10 dark:bg-[#0D6F73]/20 hover:bg-[#0D6F73]/20 text-[#0D6F73] dark:text-teal-300 border border-[#0D6F73]/20 text-xs font-bold active:scale-95 transition-all"
                >
                  <BookOpen className="size-4 shrink-0" />
                  <span className="truncate max-w-[200px]">Full story · {j.title}</span>
                  {j.is_public === false && (
                    <span className="rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[10px] font-bold">
                      Draft
                    </span>
                  )}
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── Trip Budget Breakdown (Compact Collapsible Disclosure) ─── */}
      {post.budget_breakdown &&
        (post.budget_breakdown.transport != null ||
          post.budget_breakdown.food != null ||
          post.budget_breakdown.activities != null ||
          post.budget_breakdown.total != null) && (() => {
          const b = post.budget_breakdown!
          const sectors = [
            { label: "Transport", amount: Number(b.transport) || 0 },
            { label: "Food", amount: Number(b.food) || 0 },
            { label: "Activities", amount: Number(b.activities) || 0 },
          ].filter((s) => s.amount > 0)
          const computedTotal =
            b.total != null ? Number(b.total) : sectors.reduce((sum, s) => sum + s.amount, 0)
          if (sectors.length === 0 && computedTotal <= 0) return null

          return (
            <details className="group rounded-2xl border border-slate-200/70 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 px-4">
              <summary className="list-none cursor-pointer min-h-[48px] flex items-center justify-between gap-2 text-xs select-none">
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  <span>Trip Budget</span>
                  <span className="text-slate-400">·</span>
                  <span className="tabular-nums text-[#0D6F73] dark:text-teal-400 font-bold">
                    KSh {computedTotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <span className="tabular-nums">{sectors.length} {sectors.length === 1 ? "sector" : "sectors"}</span>
                  <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" />
                </div>
              </summary>
              <div className="pb-4 pt-2 border-t border-slate-200/70 dark:border-white/10 space-y-2.5 text-xs">
                {sectors.map((s) => {
                  const pct = computedTotal > 0 ? Math.round((s.amount / computedTotal) * 100) : 0
                  return (
                    <div key={s.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-600 dark:text-slate-300 font-medium">{s.label}</span>
                        <div className="flex items-center gap-2 tabular-nums">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            KSh {s.amount.toLocaleString()}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 w-9 text-right">
                            {pct}%
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0D6F73] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </details>
          )
        })()}

      {/* ─── Images Carousel ─── */}
      {(() => {
        const urls: string[] = (post as any).media_urls?.length
          ? (post as any).media_urls
          : post.image_urls?.length
            ? post.image_urls
            : post.image_url
              ? [post.image_url]
              : []
        if (urls.length === 0) return null

        if (urls.length === 1) {
          return (
            <div className="space-y-1.5">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-slate-800 aspect-[4/3] w-full">
                <PrivatePostImage
                  src={urls[0]}
                  alt="Post media"
                  className="w-full h-full object-cover cursor-pointer hover:scale-102 transition-transform duration-300"
                  onClick={() => onImageClick(urls, 0)}
                />
              </div>
              <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <MapPin className="size-3 text-[#0D6F73]" />
                <span>Kenya Experience</span>
              </p>
            </div>
          )
        }

        return (
          <div className="space-y-2">
            <div
              className="relative group focus:outline-none"
              tabIndex={0}
              onKeyDown={(e) => {
                const track = e.currentTarget.querySelector("[data-carousel-track]") as HTMLElement | null
                if (!track) return
                if (e.key === "ArrowRight") {
                  e.preventDefault()
                  track.scrollBy({ left: track.clientWidth, behavior: "smooth" })
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault()
                  track.scrollBy({ left: -track.clientWidth, behavior: "smooth" })
                }
              }}
            >
              <div
                data-carousel-track
                className="flex overflow-x-auto snap-x snap-mandatory gap-2 scrollbar-none rounded-2xl"
                onScroll={(e) => {
                  const el = e.currentTarget
                  const idx = Math.round(el.scrollLeft / Math.max(1, el.clientWidth))
                  el.dataset.activeIndex = String(idx)
                  const counter = el.parentElement?.querySelector("[data-carousel-counter]")
                  if (counter) counter.textContent = `${Math.min(urls.length, idx + 1)} / ${urls.length}`
                  const dots = el.parentElement?.querySelectorAll("[data-carousel-dot]")
                  dots?.forEach((dot, dIdx) => {
                    dot.className = dIdx === idx
                      ? "h-1.5 w-5 rounded-full bg-[#0D6F73] transition-all"
                      : "h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600 transition-all"
                  })
                }}
              >
                {urls.map((url, idx) => (
                  <div
                    key={url + idx}
                    className="snap-center shrink-0 w-full relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-slate-800 aspect-[4/3]"
                  >
                    <PrivatePostImage
                      src={url}
                      alt={`Post media ${idx + 1}`}
                      className="w-full h-full object-cover cursor-pointer"
                      onClick={() => onImageClick(urls, idx)}
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  const track = e.currentTarget.parentElement?.querySelector("[data-carousel-track]") as HTMLElement | null
                  track?.scrollBy({ left: -track.clientWidth, behavior: "smooth" })
                }}
                className="hidden md:flex items-center justify-center size-12 rounded-full bg-slate-950/60 hover:bg-slate-950/80 text-white absolute left-3 top-1/2 -translate-y-1/2 backdrop-blur-sm transition-all active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  const track = e.currentTarget.parentElement?.querySelector("[data-carousel-track]") as HTMLElement | null
                  track?.scrollBy({ left: track.clientWidth, behavior: "smooth" })
                }}
                className="hidden md:flex items-center justify-center size-12 rounded-full bg-slate-950/60 hover:bg-slate-950/80 text-white absolute right-3 top-1/2 -translate-y-1/2 backdrop-blur-sm transition-all active:scale-95 cursor-pointer"
              >
                <ChevronRight className="size-5" />
              </button>
              <span
                data-carousel-counter
                className="absolute top-3 right-3 rounded-full bg-slate-950/70 text-white px-2.5 py-1 text-[11px] font-semibold tabular-nums backdrop-blur-sm pointer-events-none"
              >
                1 / {urls.length}
              </span>
              <div className="flex items-center justify-center gap-1.5 mt-3">
                {urls.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to image ${idx + 1}`}
                    onClick={(e) => {
                      const track = e.currentTarget.closest(".relative")?.querySelector("[data-carousel-track]") as HTMLElement | null
                      track?.scrollTo({ left: idx * track.clientWidth, behavior: "smooth" })
                    }}
                    className="p-2 -m-1.5 grid place-items-center cursor-pointer"
                  >
                    <span
                      data-carousel-dot
                      className={
                        idx === 0
                          ? "h-1.5 w-5 rounded-full bg-[#0D6F73] transition-all"
                          : "h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600 transition-all"
                      }
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )
      })()}

      {/* ─── Social Links ─── */}
      {(post.instagram || post.tiktok || post.facebook || post.reddit) && (
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/40">
          {post.instagram && (
            <a
              href={formatSocialLink("instagram", post.instagram)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card shadow-modern border border-border hover:border-primary text-[10px] text-muted-foreground hover:text-primary transition-colors font-medium"
            >
              <InstagramIcon className="size-3" />
              <span>Instagram</span>
            </a>
          )}
          {post.tiktok && (
            <a
              href={formatSocialLink("tiktok", post.tiktok)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card shadow-modern border border-border hover:border-primary text-[10px] text-muted-foreground hover:text-primary transition-colors font-medium"
            >
              <TikTokIcon className="size-3" />
              <span>TikTok</span>
            </a>
          )}
          {post.facebook && (
            <a
              href={formatSocialLink("facebook", post.facebook)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card shadow-modern border border-border hover:border-primary text-[10px] text-muted-foreground hover:text-primary transition-colors font-medium"
            >
              <FacebookIcon className="size-3" />
              <span>Facebook</span>
            </a>
          )}
          {post.reddit && (
            <a
              href={formatSocialLink("reddit", post.reddit)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card shadow-modern border border-border hover:border-primary text-[10px] text-muted-foreground hover:text-primary transition-colors font-medium"
            >
              <RedditIcon className="size-3" />
              <span>Reddit</span>
            </a>
          )}
        </div>
      )}

      {/* ─── Action Bar (Like, Comment, Save, Copy Link) ─── */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 dark:border-white/10">
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Like */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleLike}
              disabled={likingInProgress}
              className={cn(
                "flex items-center gap-1.5 min-h-[48px] text-xs transition-all duration-150 active:scale-90 cursor-pointer",
                liked ? "text-red-500 font-bold" : "text-slate-500 hover:text-red-500",
                likingInProgress && "opacity-60 cursor-not-allowed"
              )}
            >
              <Heart className={cn("size-4 transition-transform", liked && "fill-red-500 stroke-red-500 scale-110")} />
            </button>
            <button
              onClick={() => likesList.length > 0 && setShowLikeModal(true)}
              className={cn(
                "text-xs font-semibold transition-colors",
                likesList.length > 0 ? "text-slate-700 hover:text-[#0D6F73] cursor-pointer" : "text-slate-400 cursor-default"
              )}
            >
              {likesList.length}
            </button>
          </div>

          {/* Comment button with count */}
          <button
            onClick={toggleCommentsSection}
            className={cn(
              "flex items-center gap-1.5 min-h-[48px] text-xs font-semibold transition-colors cursor-pointer group",
              showComments ? "text-[#0D6F73]" : "text-slate-600 hover:text-[#0D6F73]"
            )}
            title="Comments"
          >
            <MessageCircle className={cn("size-4 transition-transform group-hover:scale-110", showComments && "fill-[#0D6F73]/15 text-[#0D6F73]")} />
            <span>{commentCount}</span>
          </button>

          {/* View Count */}
          <span className="flex items-center gap-1 text-xs text-slate-400 select-none">
            <Eye className="size-3.5" />
            <span>{viewCount}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Save */}
          <button
            onClick={handleSave}
            className={cn(
              "flex items-center gap-1.5 min-h-[48px] px-2 text-xs font-semibold transition-colors cursor-pointer",
              saved ? "text-[#0D6F73]" : "text-slate-500 hover:text-[#0D6F73]"
            )}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={cn("size-4", saved && "fill-[#0D6F73] stroke-[#0D6F73]")}
            >
              <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
            </svg>
            <span className="hidden sm:inline">{saved ? "Saved" : "Save"}</span>
          </button>

          {/* Copy Link */}
          <button
            type="button"
            onClick={handleCopyLink}
            title={linkCopied ? "Link copied!" : "Copy post link"}
            aria-label={linkCopied ? "Link copied!" : "Copy post link"}
            className="size-10 rounded-full bg-slate-100 hover:bg-slate-200/70 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            {linkCopied ? <Check className="size-4 text-[#0D6F73]" /> : <Copy className="size-4" />}
          </button>
        </div>
      </div>

      {/* ─── Inline Comments Section (TASK 2) ─── */}
      {showComments && (
        <div className="pt-3 border-t border-border/30 space-y-3 animate-in fade-in duration-200">
          {/* Header */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              Comments ({commentCount})
            </span>
          </div>

          {/* Flat Comment List */}
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {loadingComments ? (
              <div className="flex items-center justify-center py-6 text-muted-foreground">
                <Loader2 className="size-4 animate-spin mr-2" />
                <span className="text-xs">Loading comments...</span>
              </div>
            ) : comments.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4 italic">
                No comments yet. Start the conversation!
              </p>
            ) : (
              comments.map((comment) => {
                const isCommentAuthor = comment.user_id === currentUserId
                return (
                  <div
                    key={comment.id}
                    className="flex items-start gap-2.5 p-2.5 rounded-xl bg-muted/30 border border-border/30 hover:border-border/60 transition-colors group"
                  >
                    <Avatar className="size-7 shrink-0 mt-0.5">
                      <AvatarImage src={comment.author?.avatar_url ?? ""} />
                      <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                        {initials(comment.author?.full_name ?? "U")}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-semibold text-foreground">
                            {comment.author?.full_name ?? "User"}
                          </span>
                          {comment.author?.host_tier && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-primary/10 text-primary font-semibold">
                              {comment.author.host_tier === "certified_guide" ? "Guide" : "Host"}
                            </span>
                          )}
                          <span className="text-[10px] text-muted-foreground">
                            {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                          </span>
                        </div>

                        {/* Delete Comment */}
                        {isCommentAuthor && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all"
                            title="Delete comment"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        )}
                      </div>

                      <p className="text-xs text-foreground/90 mt-1 whitespace-pre-wrap leading-relaxed">
                        {comment.content}
                      </p>

                      {/* Comment Like Heart */}
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <button
                          type="button"
                          onClick={() => handleToggleCommentLike(comment.id, Boolean(comment.liked_by_me))}
                          className={cn(
                            "inline-flex items-center gap-1 min-h-[40px] px-1.5 -ml-1.5 text-[11px] transition-all active:scale-95 cursor-pointer",
                            comment.liked_by_me ? "text-red-500 font-bold" : "text-slate-500 dark:text-slate-400 hover:text-red-500"
                          )}
                        >
                          <Heart
                            className={cn(
                              "size-3.5 transition-transform",
                              comment.liked_by_me && "fill-red-500 stroke-red-500 scale-110"
                            )}
                          />
                          {(comment.likes_count ?? 0) > 0 && (
                            <span className="tabular-nums">{comment.likes_count}</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
            <div ref={commentsEndRef} />
          </div>

          {/* Add a Comment Input & Send Arrow */}
          <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder={currentUserId ? "Add a comment..." : "Sign in to add a comment..."}
              disabled={!currentUserId || submittingComment}
              className="flex-1 bg-muted/60 border border-border/60 rounded-full px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!commentInput.trim() || submittingComment || !currentUserId}
              className="size-8 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shrink-0 cursor-pointer disabled:opacity-40"
              title="Post comment"
            >
              {submittingComment ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
            </Button>
          </form>
        </div>
      )}

      {/* Like List Modal */}
      {showLikeModal && (
        <LikeListModal
          postId={post.id}
          likeCount={likesList.length}
          likers={likesList}
          onClose={() => setShowLikeModal(false)}
        />
      )}
    </div>
  )
})
