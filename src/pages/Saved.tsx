import { Bookmark } from "lucide-react"
import { SavedTabsSection } from "@/pages/traveler-profile"

export default function SavedPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      <div className="flex items-center gap-3">
        <div className="size-11 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
          <Bookmark className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Saved
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Your bookmarked tours, feed posts, and travel journals.
          </p>
        </div>
      </div>

      <SavedTabsSection />
    </div>
  )
}
