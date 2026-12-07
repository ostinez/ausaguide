import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ImagePlus, Loader2, Wallet, X } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { createPost, type Post } from "@/lib/api/content"
import { uploadImage } from "@/lib/storage"
import { cn } from "@/lib/utils"

interface CreatePostModalProps {
  open: boolean
  onClose: () => void
  onPostCreated?: (post: Post) => void
}

const POST_DRAFT_KEY = "ausaguide_feed_post_draft"

export function CreatePostModal({ open, onClose, onPostCreated }: CreatePostModalProps) {
  const [content, setContent] = useState("")
  const [photoUrls, setPhotoUrls] = useState<string[]>([])
  const [uploadingPhotos, setUploadingPhotos] = useState(false)
  const [showBudget, setShowBudget] = useState(false)
  const [transportBudget, setTransportBudget] = useState("")
  const [foodBudget, setFoodBudget] = useState("")
  const [activitiesBudget, setActivitiesBudget] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (open) {
      document.body.classList.add("modal-open")
    } else {
      document.body.classList.remove("modal-open")
    }
    return () => {
      document.body.classList.remove("modal-open")
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    try {
      const raw = localStorage.getItem(POST_DRAFT_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (parsed.content || parsed.transportBudget || parsed.foodBudget || parsed.activitiesBudget) {
        if (parsed.content) setContent(parsed.content)
        if (typeof parsed.showBudget === "boolean") setShowBudget(parsed.showBudget)
        if (parsed.transportBudget) setTransportBudget(parsed.transportBudget)
        if (parsed.foodBudget) setFoodBudget(parsed.foodBudget)
        if (parsed.activitiesBudget) setActivitiesBudget(parsed.activitiesBudget)
        toast.info("Draft restored.")
      }
    } catch {
      // ignore
    }
  }, [open])

  useEffect(() => {
    if (open) {
      document.body.classList.add("modal-open")
    } else {
      document.body.classList.remove("modal-open")
    }
    return () => {
      document.body.classList.remove("modal-open")
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          POST_DRAFT_KEY,
          JSON.stringify({ content, showBudget, transportBudget, foodBudget, activitiesBudget })
        )
      } catch {
        // ignore
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [open, content, showBudget, transportBudget, foodBudget, activitiesBudget])

  if (!open) return null

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ""
    if (files.length === 0) return

    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      toast.error("Image must be less than 5MB.")
      return
    }

    setUploadingPhotos(true)
    try {
      const uploaded = await Promise.all(
        files.map((file) => uploadImage("posts", file, "post"))
      )
      setPhotoUrls((prev) => [...prev, ...uploaded])
      toast.success(`${uploaded.length} photo${uploaded.length > 1 ? "s" : ""} uploaded!`)
    } catch (err: any) {
      console.error("Photo upload failed:", err)
      toast.error(err?.message || "Failed to upload photos.")
    } finally {
      setUploadingPhotos(false)
    }
  }

  const removePhoto = (index: number) => {
    setPhotoUrls((prev) => prev.filter((_, i) => i !== index))
  }

  const resetAndClose = (clearDraft = false) => {
    setContent("")
    setPhotoUrls([])
    setShowBudget(false)
    setTransportBudget("")
    setFoodBudget("")
    setActivitiesBudget("")
    if (clearDraft) {
      try {
        localStorage.removeItem(POST_DRAFT_KEY)
      } catch {
        // ignore
      }
    }
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() && photoUrls.length === 0) {
      toast.error("Please write your travel story or add a photo.")
      return
    }

    setSubmitting(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const userId = user?.id || localStorage.getItem("user_id")
      if (!userId) {
        toast.error("Please sign in to post to the feed.")
        return
      }

      let finalContent = content.trim()
      if (showBudget && (transportBudget || foodBudget || activitiesBudget)) {
        const lines = [
          transportBudget ? `Transport: KSh ${transportBudget}` : null,
          foodBudget ? `Food: KSh ${foodBudget}` : null,
          activitiesBudget ? `Activities: KSh ${activitiesBudget}` : null,
        ].filter(Boolean)
        if (lines.length > 0) {
          finalContent = `${finalContent}\n\nTrip Budget Breakdown:\n${lines.join(" · ")}`
        }
      }

      const created = await createPost(userId, finalContent, photoUrls)
      onPostCreated?.(created)
      window.dispatchEvent(new CustomEvent("ausaguide:post-created", { detail: created }))
      toast.success("Posted to Community Feed!")
      resetAndClose(true)
    } catch (err: any) {
      console.error("Failed to create post:", err)
      toast.error(err?.message || "Failed to create post.")
    } finally {
      setSubmitting(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity duration-300 ease-out"
      onClick={() => resetAndClose(false)}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-black/5 dark:border-white/10 shadow-[0_24px_48px_rgba(0,0,0,0.2)] p-6 space-y-5 max-h-[90vh] overflow-y-auto origin-bottom transition-transform duration-300 ease-spring translate-y-0"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Create Feed Post
          </h3>
          <button
            type="button"
            onClick={() => resetAndClose(false)}
            aria-label="Close post creator"
            className="size-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Story Textarea */}
        <div className="space-y-1.5">
          <label
            htmlFor="feed-post-content"
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
          >
            Share your experience
          </label>
          <textarea
            id="feed-post-content"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's your travel story?"
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
          />
        </div>

        {/* Multiple Photo Upload */}
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handlePhotoUpload}
          />
          <button
            type="button"
            disabled={uploadingPhotos}
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[48px] rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/60 hover:border-[#0D6F73] px-4 py-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
          >
            {uploadingPhotos ? (
              <>
                <Loader2 className="size-4 animate-spin text-[#0D6F73]" />
                <span>Uploading photos...</span>
              </>
            ) : (
              <>
                <ImagePlus className="size-4 text-[#0D6F73] dark:text-teal-400" />
                <span>Upload Photos (Multiple)</span>
              </>
            )}
          </button>

          {photoUrls.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5">
              {photoUrls.map((url, idx) => (
                <div
                  key={url + idx}
                  className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700"
                >
                  <img src={url} alt={`Upload ${idx + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    aria-label="Remove photo"
                    className="absolute top-1.5 right-1.5 size-7 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Toggle: Add Trip Budget Breakdown */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Wallet className="size-4 text-[#0D6F73] dark:text-teal-400" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Add Trip Budget Breakdown
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showBudget}
              onClick={() => setShowBudget((prev) => !prev)}
              className={cn(
                "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors",
                showBudget ? "bg-[#0D6F73]" : "bg-slate-300 dark:bg-slate-700"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block size-5 rounded-full bg-white shadow-xs transition-transform",
                  showBudget ? "translate-x-5" : "translate-x-0.5"
                )}
              />
            </button>
          </div>

          {showBudget && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <input
                type="number"
                min="0"
                value={transportBudget}
                onChange={(e) => setTransportBudget(e.target.value)}
                placeholder="Transport (KES)"
                className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="number"
                min="0"
                value={foodBudget}
                onChange={(e) => setFoodBudget(e.target.value)}
                placeholder="Food (KES)"
                className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="number"
                min="0"
                value={activitiesBudget}
                onChange={(e) => setActivitiesBudget(e.target.value)}
                placeholder="Activities (KES)"
                className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting || uploadingPhotos}
          className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95 transition-transform"
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Posting...</span>
            </>
          ) : (
            <span>Post to Feed</span>
          )}
        </button>
      </form>
    </div>,
    document.body
  )
}
