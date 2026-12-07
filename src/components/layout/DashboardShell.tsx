import { useEffect, useState, lazy, Suspense } from "react"
import { createPortal } from "react-dom"
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom"
import { LogOut, Menu, Moon, Plus, Sun, User, X } from "lucide-react"
import NotificationBell from "@/components/ui/NotificationBell"
import { MobileNav } from "@/components/layout/MobileNav"
import { GlobalUrgentHostNotifier } from "@/components/common/GlobalUrgentHostNotifier"
import { supabase } from "@/lib/supabase"
import { useTheme } from "@/contexts/ThemeContext"
import { cn } from "@/lib/utils"

const CreateContentModal = lazy(() =>
  import("@/components/feed/CreateContentModal").then((m) => ({
    default: m.CreateContentModal,
  }))
)

export interface DashboardNavItem {
  label: string
  to: string
  icon: React.ElementType
  exact?: boolean
}

export interface DashboardShellProps {
  navItems: DashboardNavItem[]
  roleName: string
  variant?: "default" | "rail"
  sidebarAction?: React.ReactNode
  children?: React.ReactNode
}

function isNavItemActive(item: DashboardNavItem, pathname: string, search: string): boolean {
  const [targetPath, targetQuery] = item.to.split("?")
  if (targetQuery) {
    return pathname === targetPath && search === `?${targetQuery}`
  }
  if (item.exact || targetPath === "/") {
    return pathname === targetPath && !search
  }
  if (targetPath === "/host/dashboard") {
    return (pathname === "/host/dashboard" || pathname === "/host-dashboard") && !search
  }
  return pathname === targetPath || pathname.startsWith(`${targetPath}/`)
}

/**
 * Shared Option C (Airbnb-inspired) workspace shell with a fixed desktop
 * left sidebar, mobile top header + hamburger drawer, bottom MobileNav,
 * and warm cream (#FAF9F6) main content area.
 */
export function DashboardShell({
  navItems,
  roleName,
  variant = "default",
  sidebarAction,
  children,
}: DashboardShellProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const [createOpen, setCreateOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const isRail = variant === "rail"

  useEffect(() => {
    if (drawerOpen) {
      document.body.classList.add("modal-open")
    } else {
      document.body.classList.remove("modal-open")
    }
    return () => {
      document.body.classList.remove("modal-open")
    }
  }, [drawerOpen])

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.error("Logout failed:", err)
    } finally {
      localStorage.clear()
      setDrawerOpen(false)
      navigate("/")
    }
  }

  return (
    <div className="min-h-svh overflow-x-hidden bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white">
      {/* ── Desktop Fixed Left Sidebar (lg and up) ───────────────────── */}
      <aside
        className={cn(
          "hidden lg:flex lg:fixed lg:top-4 lg:bottom-4 lg:left-4 lg:z-40 lg:flex-col rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-[0_8px_30px_rgb(0,0,0,0.04)]",
          isRail
            ? "lg:w-[76px] hover:lg:w-64 transition-[width] duration-200 ease-out group/rail overflow-hidden hover:shadow-xl"
            : "lg:w-64"
        )}
      >
        {/* Brand Header */}
        <div className={cn("flex items-center justify-between py-5 border-b border-slate-100 dark:border-slate-800", isRail ? "px-4" : "px-5")}>
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo-primary.png"
              alt="Ausaguide Logo"
              className="h-9 w-auto rounded-lg object-contain shrink-0"
            />
            <div
              className={cn(
                "min-w-0",
                isRail && "opacity-0 group-hover/rail:opacity-100 transition-opacity duration-150 whitespace-nowrap"
              )}
            >
              <span className="block text-base font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                Ausaguide
              </span>
              <span className="inline-block text-[11px] font-bold text-[#0D6F73] dark:text-teal-400 bg-[#0D6F73]/10 dark:bg-teal-500/15 px-2 py-0.5 rounded-full truncate">
                {roleName}
              </span>
            </div>
          </Link>
        </div>

        {/* Optional Role Action (e.g., + Create Tour) */}
        {sidebarAction && <div className="px-4 pt-4">{sidebarAction}</div>}

        {/* Primary Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label={`${roleName} navigation`}>
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isNavItemActive(item, location.pathname, location.search)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "w-full flex items-center gap-3.5 px-3.5 py-3 my-0.5 min-h-[48px] rounded-2xl text-sm font-semibold transition-all",
                  active
                    ? "bg-[#0D6F73] text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-white" : "text-[#0D6F73] dark:text-teal-400"
                  )}
                />
                <span
                  className={cn(
                    "truncate",
                    isRail && "opacity-0 group-hover/rail:opacity-100 transition-opacity duration-150 whitespace-nowrap"
                  )}
                >
                  {item.label}
                </span>
              </Link>
            )
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-slate-100 dark:border-slate-800 p-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 min-h-[48px] px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-red-400 hover:bg-rose-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer",
              isRail && "opacity-0 group-hover/rail:opacity-100 transition-opacity duration-150 whitespace-nowrap"
            )}
          >
            <LogOut className="size-3.5 shrink-0" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* ── Mobile & Tablet Top Header & Secondary Drawer (< lg) ──────── */}
      <header className="sticky top-0 z-40 flex lg:hidden items-center justify-between px-4 pt-[env(safe-area-inset-top,0px)] min-h-14 h-auto py-2 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="flex min-h-[48px] min-w-[48px] -ml-2 items-center justify-center rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <Menu className="size-5" />
          </button>
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <img
              src="/logo-primary.png"
              alt="Ausaguide Logo"
              className="h-8 w-auto rounded-lg object-contain shrink-0"
            />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-extrabold text-sm text-slate-900 dark:text-white">Ausaguide</span>
              <span className="text-[10px] font-bold text-[#0D6F73] dark:text-teal-400 bg-[#0D6F73]/10 dark:bg-teal-500/15 px-2 py-0.5 rounded-full truncate">
                {roleName}
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {theme === "dark" ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
          </button>
          <NotificationBell />
          <Link
            to="/settings"
            aria-label="Profile settings"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 hover:bg-[#0D6F73]/20 transition-colors"
          >
            <User className="size-4" />
          </Link>
        </div>
      </header>

      {/* ── Main Content Area ─────────────────────────────────────────── */}
      <div className={cn("min-h-svh flex flex-col bg-[#FAF9F6] dark:bg-slate-950", isRail ? "lg:pl-[104px]" : "lg:pl-[280px]")}>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          <div className="max-w-7xl mx-auto">
            {/* Desktop Top Header Bar */}
            <header className="hidden lg:flex justify-end items-center h-16 mb-4 gap-3">
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                aria-label="Create content"
                title="Create Story, Journal or Post"
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-transform cursor-pointer active:scale-95"
              >
                <Plus className="size-5" />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-slate-700 dark:text-slate-200 hover:border-[#0D6F73]/40 dark:hover:border-teal-500/40 transition-colors cursor-pointer active:scale-95"
              >
                {theme === "dark" ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
              </button>
              <NotificationBell />
              <Link
                to="/settings"
                className="flex items-center gap-2.5 min-h-[48px] px-3.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:border-[#0D6F73]/40 dark:hover:border-teal-500/40 transition-colors"
                title="Account Settings"
              >
                <span className="size-8 rounded-full bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center shrink-0">
                  <User className="size-4" />
                </span>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 max-w-[140px] truncate">
                  {localStorage.getItem("user_name") || "Account"}
                </span>
              </Link>
            </header>

            {children ?? <Outlet />}
          </div>
        </main>
      </div>

      {/* ── Mobile Slide-over Navigation Drawer (< lg) ──────────────── */}
      {drawerOpen &&
        createPortal(
          <div className="fixed inset-0 z-[100] lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60 transition-opacity duration-300 ease-out"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[#FAF9F6] dark:bg-slate-950 border-r border-black/5 dark:border-white/10 flex flex-col shadow-[0_24px_48px_rgba(0,0,0,0.2)] origin-bottom transition-transform duration-300 ease-spring translate-x-0">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <Link
                to="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2.5 min-w-0"
              >
                <img
                  src="/logo-primary.png"
                  alt="Ausaguide Logo"
                  className="h-8 w-auto rounded-lg object-contain shrink-0"
                />
                <div className="min-w-0">
                  <span className="block text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    Ausaguide
                  </span>
                  <span className="inline-block text-[10px] font-bold text-[#0D6F73] dark:text-teal-400 bg-[#0D6F73]/10 dark:bg-teal-500/15 px-2 py-0.5 rounded-full truncate">
                    {roleName}
                  </span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            {sidebarAction && (
              <div className="px-4 pt-4" onClick={() => setDrawerOpen(false)}>
                {sidebarAction}
              </div>
            )}

            <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label={`${roleName} mobile drawer`}>
              {navItems.map((item) => {
                const Icon = item.icon
                const active = isNavItemActive(item, location.pathname, location.search)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      "w-full flex items-center gap-3.5 px-3.5 py-3 my-0.5 min-h-[48px] rounded-2xl text-sm font-semibold transition-all",
                      active
                        ? "bg-[#0D6F73] text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active ? "text-white" : "text-[#0D6F73] dark:text-teal-400"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                )
              })}
            </nav>

            <div className="border-t border-slate-100 dark:border-slate-800 p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-2xl text-sm font-bold text-rose-600 dark:text-red-400 bg-rose-50 dark:bg-red-950/30 hover:bg-rose-100 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
              >
                <LogOut className="size-4 shrink-0" />
                <span>Log out</span>
              </button>
            </div>
          </aside>
        </div>,
        document.body
      )}

      <GlobalUrgentHostNotifier />
      <MobileNav />
      {createOpen && (
        <Suspense fallback={null}>
          <CreateContentModal open={createOpen} onClose={() => setCreateOpen(false)} />
        </Suspense>
      )}
    </div>
  )
}

export default DashboardShell
