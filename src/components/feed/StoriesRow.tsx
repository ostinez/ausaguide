import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Plus, X, ImagePlus, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { uploadImage } from "@/lib/storage"

interface StoryRecord {
  id: string
  user_id: string
  media_url?: string | null
  image_url?: string | null
  caption?: string | null
  created_at: string
  expires_at: string
  profile?: {
    full_name: string | null
    avatar_url: string | null
  } | null
}

function getInitials(name?: string | null) {
  if (!name) return "U"
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

function isVideoUrl(url: string) {
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url)
}

export function StoriesRow() {
  const [stories, setStories] = useState<StoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [activeStory, setActiveStory] = useState<StoryRecord | null>(null)
  const [storyProgress, setStoryProgress] = useState(0)
  const touchStartYRef = useRef<number | null>(null)

  // Story Creator Modal state
  const [creatorOpen, setCreatorOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [storyText, setStoryText] = useState("")
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()

  const loadStories = async () => {
    try {
      const nowIso = new Date().toISOString()
      const { data, error } = await supabase
        .from("stories")
        .select("id, user_id, media_url, image_url, created_at, expires_at, profile:profiles(full_name, avatar_url)")
        .gt("expires_at", nowIso)
        .order("created_at", { ascending: false })

      if (error) throw error
      const rawStories = (data as unknown as StoryRecord[]) ?? []
      let savedCaptions: Record<string, string> = {}
      try {
        savedCaptions = JSON.parse(localStorage.getItem("ausaguide_story_captions") || "{}")
      } catch {
        // ignore
      }
      setStories(
        rawStories.map((s) => {
          const media = s.media_url || s.image_url || ""
          return {
            ...s,
            media_url: media,
            image_url: media,
            caption: s.caption ?? (media ? savedCaptions[media] : null) ?? null,
          }
        })
      )
    } catch (err) {
      console.error("Failed to load stories:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStories()
  }, [])

  useEffect(() => {
    if (searchParams.get("create") === "story") {
      setCreatorOpen(true)
      searchParams.delete("create")
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const handler = () => setCreatorOpen(true)
    window.addEventListener("ausaguide:open-story-creator", handler)
    return () => window.removeEventListener("ausaguide:open-story-creator", handler)
  }, [])

  useEffect(() => {
    if (!activeStory) {
      setStoryProgress(0)
      return
    }
    setStoryProgress(0)
    const startTime = Date.now()
    const duration = 5000
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime
      const pct = Math.min(100, (elapsed / duration) * 100)
      setStoryProgress(pct)
      if (pct >= 100) {
        clearInterval(timer)
        const idx = stories.findIndex((s) => s.id === activeStory.id)
        if (idx >= 0 && idx < stories.length - 1) {
          setActiveStory(stories[idx + 1])
        } else {
          setActiveStory(null)
        }
      }
    }, 50)
    return () => clearInterval(timer)
  }, [activeStory, stories])

  const goToPrevStory = () => {
    if (!activeStory) return
    const idx = stories.findIndex((s) => s.id === activeStory.id)
    if (idx > 0) setActiveStory(stories[idx - 1])
  }

  const goToNextStory = () => {
    if (!activeStory) return
    const idx = stories.findIndex((s) => s.id === activeStory.id)
    if (idx >= 0 && idx < stories.length - 1) {
      setActiveStory(stories[idx + 1])
    } else {
      setActiveStory(null)
    }
  }

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const closeCreator = () => {
    setCreatorOpen(false)
    setSelectedFile(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setStoryText("")
  }

  const handleShareStory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile || uploading) {
      if (!selectedFile) toast.error("Please select a photo or video first.")
      return
    }

    setUploading(true)
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session?.user) {
        toast.error("Please sign in to post a story.")
        return
      }

      const mediaUrl = await uploadImage("stories", selectedFile, "story")
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

      const storyPayload = {
        user_id: session.user.id,
        media_url: mediaUrl,
        image_url: mediaUrl,
        expires_at: expiresAt,
      }
      console.log("POST PAYLOAD:", storyPayload)

      const { data, error } = await supabase
        .from("stories")
        .insert(storyPayload)
        .select("id, user_id, media_url, image_url, created_at, expires_at")
        .single()

      if (error) throw error

      const { data: userProfile } = await supabase
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", session.user.id)
        .maybeSingle()

      const trimmedCaption = storyText.trim()
      if (trimmedCaption) {
        try {
          const savedCaptions = JSON.parse(localStorage.getItem("ausaguide_story_captions") || "{}")
          savedCaptions[mediaUrl] = trimmedCaption
          localStorage.setItem("ausaguide_story_captions", JSON.stringify(savedCaptions))
        } catch {
          // ignore localStorage errors
        }
      }

      const newStory: StoryRecord = {
        ...(data as unknown as StoryRecord),
        profile: userProfile ?? null,
        caption: trimmedCaption || null,
      }
      setStories((prev) => [newStory, ...prev])
      toast.success("Story added! It will disappear in 24 hours.")
      closeCreator()
    } catch (err: any) {
      console.error("Story upload failed:", err)
      toast.error(err?.message || "Failed to upload story.")
    } finally {
      setUploading(false)
    }
  }

  return (
    <section
      aria-label="24-Hour Stories"
      className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80 dark:border-slate-800"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handleFilePick}
      />

      <div className="flex items-center gap-4 overflow-x-auto pb-1 pr-4 mask-fade-right">
        {/* First item: + Your Story */}
        <button
          type="button"
          onClick={() => setCreatorOpen(true)}
          className="flex flex-col items-center gap-2 shrink-0 min-h-[48px] min-w-[68px] cursor-pointer group focus:outline-none"
        >
          <div className="size-16 rounded-full border-2 border-dashed border-[#0D6F73]/50 dark:border-teal-400/50 bg-[#FAF9F6] dark:bg-slate-800 group-hover:border-[#0D6F73] group-hover:bg-[#0D6F73]/5 flex items-center justify-center transition-colors">
            <Plus className="size-5 text-[#0D6F73] dark:text-teal-400" />
          </div>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[72px]">
            Your Story
          </span>
        </button>

        {/* Active User Stories */}
        {loading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="flex flex-col items-center gap-2 shrink-0">
              <div className="size-16 rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
              <div className="h-3 w-12 rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
            </div>
          ))
        ) : (
          stories.map((story) => {
            const displayName = story.profile?.full_name?.split(" ")[0] || "Traveler"
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => setActiveStory(story)}
                className="flex flex-col items-center gap-2 shrink-0 min-h-[48px] min-w-[68px] cursor-pointer group focus:outline-none"
              >
                <div className="size-16 rounded-full p-[2.5px] bg-gradient-to-tr from-[#0D6F73] to-[#F4A261] transition-transform group-hover:scale-105">
                  <div className="size-full rounded-full bg-white dark:bg-slate-900 p-[2px] overflow-hidden flex items-center justify-center">
                    {story.profile?.avatar_url ? (
                      <img
                        src={story.profile.avatar_url}
                        alt={displayName}
                        className="size-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="size-full rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/20 text-[#0D6F73] dark:text-teal-400 text-xs font-bold flex items-center justify-center">
                        {getInitials(story.profile?.full_name)}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate max-w-[72px]">
                  {displayName}
                </span>
              </button>
            )
          })
        )}
      </div>

      {/* ── Story Creator Modal ── */}
      {creatorOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeCreator}
        >
          <form
            onSubmit={handleShareStory}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Create Story
              </h3>
              <button
                type="button"
                onClick={closeCreator}
                aria-label="Close story creator"
                className="size-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Photo / Video Upload Dropzone */}
            {previewUrl ? (
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-black">
                {selectedFile?.type.startsWith("video/") ? (
                  <video src={previewUrl} controls className="h-full w-full object-cover" />
                ) : (
                  <img src={previewUrl} alt="Story preview" className="h-full w-full object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null)
                    if (previewUrl) URL.revokeObjectURL(previewUrl)
                    setPreviewUrl(null)
                  }}
                  className="absolute top-2.5 right-2.5 size-9 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Remove media"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="aspect-video w-full rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800/60 hover:border-[#0D6F73] flex flex-col items-center justify-center gap-2 text-center p-4 cursor-pointer transition-colors"
              >
                <div className="size-11 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/20 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center">
                  <ImagePlus className="size-5" />
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Upload a photo or short video
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Expires automatically after 24 hours
                </p>
              </button>
            )}

            {/* Story Text Overlay Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="story-caption"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Add Story Text
              </label>
              <textarea
                id="story-caption"
                rows={3}
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                placeholder="Golden hour over Nairobi National Park..."
                className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
              />
            </div>

            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="w-full min-h-[48px] rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95 transition-transform duration-200"
            >
              {uploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Uploading story...</span>
                </>
              ) : (
                <span>Share to Story</span>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ── Full-Screen 9:16 Story Viewer Overlay ── */}
      {activeStory && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveStory(null)}
        >
          <div
            className="relative w-full max-w-[360px] aspect-[9/16] rounded-[2rem] overflow-hidden bg-slate-950 shadow-2xl border border-white/15 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              touchStartYRef.current = e.touches[0]?.clientY ?? null
            }}
            onTouchEnd={(e) => {
              if (touchStartYRef.current !== null) {
                const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current
                if (endY - touchStartYRef.current > 60) {
                  setActiveStory(null)
                }
              }
              touchStartYRef.current = null
            }}
          >
            {/* Tap Left / Right Navigation Zones */}
            <button
              type="button"
              aria-label="Previous story"
              onClick={goToPrevStory}
              className="absolute inset-y-16 left-0 w-1/3 z-20 cursor-pointer"
            />
            <button
              type="button"
              aria-label="Next story"
              onClick={goToNextStory}
              className="absolute inset-y-16 right-0 w-2/3 z-20 cursor-pointer"
            />
            {/* Background Media */}
            {isVideoUrl(activeStory.media_url || activeStory.image_url || "") ? (
              <video
                src={activeStory.media_url || activeStory.image_url || ""}
                autoPlay
                loop
                playsInline
                controls
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <img
                src={activeStory.media_url || activeStory.image_url || ""}
                alt={activeStory.profile?.full_name || "Story"}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}

            {/* Top Progress Bar + Author */}
            <div className="relative z-10 p-4 space-y-3 bg-gradient-to-b from-black/70 via-black/30 to-transparent">
              <div className="h-1 w-full rounded-full bg-white/30 overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-[width] duration-75 ease-linear"
                  style={{ width: `${storyProgress}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-black/50 text-white text-xs font-bold backdrop-blur-md">
                  {activeStory.profile?.full_name || "Traveler"}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveStory(null)}
                  aria-label="Close story"
                  className="min-h-[40px] min-w-[40px] rounded-full bg-black/50 text-white hover:bg-black/70 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            {/* Bottom Text Overlay */}
            {activeStory.caption && (
              <div className="relative z-10 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                <div className="rounded-2xl bg-black/45 backdrop-blur-md p-3.5 border border-white/15">
                  <p className="text-sm font-semibold text-white leading-snug">
                    {activeStory.caption}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default StoriesRow
