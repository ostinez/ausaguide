import { Link } from "react-router-dom"
import { Compass } from "lucide-react"

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] px-4 py-12">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8 max-w-md mx-auto mt-20 text-center flex flex-col items-center gap-4">
        <div className="size-14 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73] flex items-center justify-center">
          <Compass className="size-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-2xl font-black text-slate-900">Page Not Found</h1>
          <p className="text-sm text-slate-600">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>
        </div>
        <Link
          to="/"
          className="mt-2 bg-[#0D6F73] hover:bg-[#095457] text-white rounded-full min-h-[48px] px-8 text-sm font-bold inline-flex items-center justify-center transition-colors"
        >
          Return Home
        </Link>
      </div>
    </div>
  )
}
