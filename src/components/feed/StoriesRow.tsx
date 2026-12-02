import { useEffect, useRef, useState } from "react"
import { Plus, Loader2, X } from "lucide-react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase"
import { uploadImage } from "@/lib/storage"

interface StoryRecord {
  id: string
  user_id: string
  image_url: string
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

export function StoriesRow() {
  const [stories, setStories] = useState<StoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [activeStory, setActiveStory] = useState<StoryRecord | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const loadStories = async () => {
    try {
      const nowIso = new Date().toISOString()
      const { data, error } = await supabase
        .from("stories")
        .select("id, user_id, image_url, created_at, expires_at, profile:profiles(full_name, avatar_url)")
        .gt("expires_at", nowIso)
        .order("created_at", { ascending: false })

      if (error) throw error
      setStories((data as unknown as StoryRecord[]) ?? [])
    } catch (err) {
      console.error("Failed to load stories:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStories()
  }, [])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setUploading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        toast.error("Please sign in to add a story.")
        return
      }

      const imageUrl = await uploadImage("stories", file, "story")
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

      const { error } = await supabase.from("stories").insert({
        user_id: user.id,
        image_url: imageUrl,
        expires_at: expiresAt,
      })

      if (error) throw error

      toast.success("Story added for 24 hours!")
      await loadStories()
    } catch (err: any) {
      console.error("Failed to upload story:", err)
      toast.error(err?.message || "Failed to upload story.")
    } finally {
      setUploading(false)
    }
  }

  return (
    <section
      aria-label="24-Hour Stories"
      className="bg-white rounded-3xl p-4 sm:p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200/80"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="flex items-center gap-4 overflow-x-auto pb-1">
        {/* First item: Your Story */}
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center gap-2 shrink-0 min-h-[48px] min-w-[68px] cursor-pointer group focus:outline-none"
        >
          <div className="size-16 rounded-full border-2 border-dashed border-[#0D6F73]/50 bg-[#FAF9F6] group-hover:border-[#0D6F73] group-hover:bg-[#0D6F73]/5 flex items-center justify-center transition-colors">
            {uploading ? (
              <Loader2 className="size-5 text-[#0D6F73] animate-spin" />
            ) : (
              <Plus className="size-5 text-[#0D6F73]" />
            )}
          </div>
          <span className="text-xs font-semibold text-slate-700 truncate max-w-[72px]">
            {uploading ? "Uploading..." : "Your Story"}
          </span>
        </button>

        {/* Active User Stories */}
        {loading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="flex flex-col items-center gap-2 shrink-0">
              <div className="size-16 rounded-full bg-slate-100 animate-pulse" />
              <div className="h-3 w-12 rounded-full bg-slate-100 animate-pulse" />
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
                  <div className="size-full rounded-full bg-white p-[2px] overflow-hidden flex items-center justify-center">
                    {story.profile?.avatar_url ? (
                      <img
                        src={story.profile.avatar_url}
                        alt={displayName}
                        className="size-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="size-full rounded-full bg-[#0D6F73]/10 text-[#0D6F73] text-xs font-bold flex items-center justify-center">
                        {getInitials(story.profile?.full_name)}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-600 truncate max-w-[72px]">
                  {displayName}
                </span>
              </button>
            )
          })
        )}
      </div>

      {/* Minimalist Story Viewer Modal */}
      {activeStory && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveStory(null)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl overflow-hidden bg-slate-950 shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-3 inset-x-3 z-10 flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-black/50 text-white text-xs font-semibold backdrop-blur-md">
                {activeStory.profile?.full_name || "Traveler"}
              </span>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                aria-label="Close story"
                className="min-h-[48px] min-w-[48px] rounded-full bg-black/50 text-white hover:bg-black/70 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>
            <img
              src={activeStory.image_url}
              alt={activeStory.profile?.full_name || "Story"}
              className="w-full max-h-[75vh] object-cover"
            />
          </div>
        </div>
      )}
    </section>
  )
}

export default StoriesRow
