import React from "react"
import { AlertTriangle, RefreshCw, Home, Trash2 } from "lucide-react"
import { logErrorToDatabase } from "@/lib/errorLogger"

interface ErrorBoundaryProps {
  children?: React.ReactNode
  fallback?: React.ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class GlobalErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("[GlobalErrorBoundary] Uncaught application error:", error, errorInfo)
    logErrorToDatabase("global_error_boundary", error, {
      componentStack: errorInfo.componentStack,
    })

    // Check if error is due to a stale chunk from a previous deployment
    const isChunkError =
      error?.message?.includes("Failed to fetch dynamically imported module") ||
      error?.message?.includes("Importing a module script failed") ||
      error?.message?.includes("error loading dynamically imported module")

    if (isChunkError) {
      const lastReload = sessionStorage.getItem("chunk_reload_time")
      const now = Date.now()
      if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
        sessionStorage.setItem("chunk_reload_time", String(now))
        this.handleReload()
      }
    }
  }

  handleReload = async () => {
    try {
      if ("caches" in window) {
        const cacheKeys = await caches.keys()
        await Promise.all(cacheKeys.map((k) => caches.delete(k)))
      }
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations()
        await Promise.all(registrations.map((r) => r.unregister()))
      }
    } catch (_) {}
    window.location.reload()
  }

  handleHardReset = async () => {
    try {
      if ("caches" in window) {
        const cacheKeys = await caches.keys()
        await Promise.all(cacheKeys.map((k) => caches.delete(k)))
      }
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations()
        await Promise.all(registrations.map((r) => r.unregister()))
      }
      localStorage.clear()
      sessionStorage.clear()
    } catch (e) {
      console.warn("Storage reset warning:", e)
    }
    window.location.href = "/"
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col items-center justify-center p-6 text-center select-none">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-6 animate-in fade-in zoom-in duration-300">
            <div className="size-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-500">
              <AlertTriangle className="size-8 animate-pulse" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Something went wrong
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                An unexpected error occurred while loading this page. You can refresh or clear your local cache to recover.
              </p>
            </div>

            {import.meta.env.DEV && this.state.error && (
              <div className="text-left bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-[11px] font-mono text-red-600 dark:text-red-300 max-h-32 overflow-y-auto leading-relaxed">
                {this.state.error.message || String(this.state.error)}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-xs font-bold transition duration-200 cursor-pointer shadow-md"
              >
                <RefreshCw className="size-3.5" />
                <span>Reload Page</span>
              </button>
              <button
                type="button"
                onClick={this.handleHardReset}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-slate-700 transition duration-200 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>Clear Cache & Reset</span>
              </button>
            </div>

            <div className="pt-2">
              <a
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <Home className="size-3.5" />
                <span>Back to Ausaguide Home</span>
              </a>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default GlobalErrorBoundary
