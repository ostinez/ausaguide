import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { useLocation, useNavigate } from "react-router-dom"
import { BookOpen, CirclePlus, MapPin, PenSquare, X } from "lucide-react"
import { CreatePostModal } from "@/components/feed/CreatePostModal"

interface CreateContentModalProps {
  open: boolean
  onClose: () => void
}

export function CreateContentModal({ open, onClose }: CreateContentModalProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const [postModalOpen, setPostModalOpen] = useState(false)
  const isHost = localStorage.getItem("user_role") === "host"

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

  const handleAddToStory = () => {
    onClose()
    if (location.pathname === "/feed") {
      window.dispatchEvent(new CustomEvent("ausaguide:open-story-creator"))
    } else {
      navigate("/feed?create=story")
    }
  }

  const handleWriteJournal = () => {
    onClose()
    navigate("/journal/create")
  }

  const handleCreatePost = () => {
    onClose()
    setPostModalOpen(true)
  }

  return (
    <>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity duration-300 ease-out"
            onClick={onClose}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-black/5 dark:border-white/10 shadow-[0_24px_48px_rgba(0,0,0,0.2)] p-6 space-y-4 origin-bottom transition-transform duration-300 ease-spring translate-y-0"
            >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Create &amp; Share
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose what you want to share with the AusaGuide community.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close create menu"
                className="size-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* 1. Add to Story */}
              <button
                type="button"
                onClick={handleAddToStory}
                className="w-full min-h-[72px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/60 hover:border-[#0D6F73] p-4 flex items-center gap-4 text-left transition-all ease-strong-out cursor-pointer active:scale-[0.97]"
              >
                <div className="size-12 rounded-2xl bg-[#F4A261]/20 text-[#d97d34] dark:text-[#F4A261] flex items-center justify-center shrink-0">
                  <CirclePlus className="size-6" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Add to Story
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Share a 24-hour photo or video moment
                  </p>
                </div>
              </button>

              {/* 2. Write Journal Entry */}
              <button
                type="button"
                onClick={handleWriteJournal}
                className="w-full min-h-[72px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/60 hover:border-[#0D6F73] p-4 flex items-center gap-4 text-left transition-all ease-strong-out cursor-pointer active:scale-[0.97]"
              >
                <div className="size-12 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/20 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center shrink-0">
                  <BookOpen className="size-6" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Write Journal Entry
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Publish a multi-chapter travel story
                  </p>
                </div>
              </button>

              {/* 3. Create Feed Post */}
              <button
                type="button"
                onClick={handleCreatePost}
                className="w-full min-h-[72px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/60 hover:border-[#0D6F73] p-4 flex items-center gap-4 text-left transition-all ease-strong-out cursor-pointer active:scale-[0.97]"
              >
                <div className="size-12 rounded-2xl bg-[#0D6F73] text-white flex items-center justify-center shrink-0">
                  <PenSquare className="size-6" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Create Feed Post
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Post photos, tips &amp; trip budgets to the feed
                  </p>
                </div>
              </button>

              {/* 4. Create a New Tour (Hosts only) */}
              {isHost && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    navigate("/host/tours/new")
                  }}
                  className="w-full min-h-[72px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/60 hover:border-[#0D6F73] p-4 flex items-center gap-4 text-left transition-all ease-strong-out cursor-pointer active:scale-[0.97]"
                >
                  <div className="size-12 rounded-2xl bg-[#F4A261] text-slate-950 flex items-center justify-center shrink-0">
                    <MapPin className="size-6" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Create a New Tour
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Publish a new virtual or in-person experience
                    </p>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      <CreatePostModal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
      />
    </>
  )
}
