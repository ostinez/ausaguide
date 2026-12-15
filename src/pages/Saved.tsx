import { Bookmark } from "lucide-react"
import { SavedTabsSection } from "@/pages/traveler-profile"

export default function SavedPage() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
            <Bookmark className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Saved</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your bookmarked tours, feed posts, and travel journals.
            </p>
          </div>
        </div>

        <SavedTabsSection />
      </div>
    </div>
  )
}
