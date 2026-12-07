import { useState, useEffect, lazy, Suspense } from "react"
import { Link, useLocation } from "react-router-dom"
import {
  Home,
  Compass,
  Calendar,
  MessageSquare,
  User,
  LayoutDashboard,
  Palmtree,
  Wallet,
  ShieldCheck,
  Users,
  LogIn,
  UserPlus,
  Plus,
} from "lucide-react"
import { useUser } from "@/hooks/useUser"
import { supabase } from "@/lib/supabase"
const CreateContentModal = lazy(() =>
  import("@/components/feed/CreateContentModal").then((m) => ({
    default: m.CreateContentModal,
  }))
)
import { cn } from "@/lib/utils"

export function MobileNav() {
  const location = useLocation()
  const path = location.pathname
  const { role, user } = useUser()
  const [unreadCount, setUnreadCount] = useState(0)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    if (!user?.id) {
      setUnreadCount(0)
      return
    }

    async function fetchUnreadCount() {
      if (document.hidden) return
      try {
        const { count, error } = await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .eq("receiver_id", user?.id)
          .eq("read", false)

        if (!error) {
          setUnreadCount(count || 0)
        }
      } catch (err) {
        console.error("Failed to fetch unread count:", err)
      }
    }

    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 30000)
    const handleVisibilityChange = () => {
      if (!document.hidden) fetchUnreadCount()
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => {
      clearInterval(interval)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [user?.id])

  // Exclude from full-screen flows (auth, onboarding, call)
  const isExcluded =
    path === "/auth" ||
    path === "/onboarding" ||
    path === "/onboarding/interests" ||
    path.startsWith("/video-call")
  if (isExcluded) return null

  // ===== ROLE-BASED NAVIGATION ITEMS (4 core shortcuts) =====
  const isLoggedIn = Boolean(user || localStorage.getItem("user_id"))
  const effectiveRole = role || localStorage.getItem("user_role") || "traveler"

  // 1. Host Navigation (4 shortcuts): Dashboard, Tours, Chats, Earnings
  const hostNavItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/host/dashboard" },
    { icon: Palmtree, label: "Tours", path: "/host/tours" },
    { icon: MessageSquare, label: "Chats", path: "/messages" },
    { icon: Wallet, label: "Earnings", path: "/host/earnings" },
  ]

  // 2. Admin Navigation (4 shortcuts): Overview, Users, Tours, Bookings
  const adminNavItems = [
    { icon: ShieldCheck, label: "Overview", path: "/admin2" },
    { icon: Users, label: "Users", path: "/admin2/users" },
    { icon: Compass, label: "Tours", path: "/admin2/tours" },
    { icon: Calendar, label: "Bookings", path: "/admin2/bookings" },
  ]

  // 3. Traveler Navigation (4 shortcuts): Dashboard, Explore, Chats, Profile
  const travelerNavItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
    { icon: Compass, label: "Explore", path: "/tours" },
    { icon: MessageSquare, label: "Chats", path: "/messages" },
    { icon: User, label: "Profile", path: "/settings" },
  ]

  // 4. Visitor Navigation (not logged in): Home, Explore, Log In, Sign Up
  const visitorNavItems = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Compass, label: "Explore", path: "/tours" },
    { icon: LogIn, label: "Log In", path: "/auth?tab=signin" },
    { icon: UserPlus, label: "Sign Up", path: "/auth?tab=signup" },
  ]

  const navItems = !isLoggedIn
    ? visitorNavItems
    : effectiveRole === "host"
    ? hostNavItems
    : effectiveRole === "admin"
    ? adminNavItems
    : travelerNavItems

  const leftItems = isLoggedIn ? navItems.slice(0, 2) : navItems
  const rightItems = isLoggedIn ? navItems.slice(2, 4) : []

  const renderNavItem = (item: (typeof navItems)[number]) => {
    const isActive =
      item.path === "/"
        ? path === "/"
        : item.path.includes("?")
        ? `${location.pathname}${location.search}` === item.path
        : path === item.path || (item.path !== "/" && path.startsWith(item.path))

    const Icon = item.icon

    return (
      <Link
        key={item.label}
        to={item.path}
        className={cn(
          "relative flex flex-col items-center justify-center flex-1 h-full min-w-[52px] min-h-[44px] px-1 transition-all duration-200 rounded-xl touch-manipulation",
          isActive
            ? "text-[#0D6F73] dark:text-teal-400 font-bold"
            : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-95"
        )}
      >
        {isActive && (
          <span className="absolute top-1.5 size-1 rounded-full bg-[#0D6F73] dark:bg-teal-400 animate-in fade-in zoom-in" />
        )}
        <div className={cn("p-1 rounded-full transition-transform relative", isActive && "scale-110")}>
          <Icon className={cn("size-5 stroke-[2.2]", isActive ? "text-[#0D6F73] dark:text-teal-400" : "text-slate-500 dark:text-slate-400")} />
          {(item.label === "Messages" || item.label === "Chats") && unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white shadow-xs animate-pulse">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </div>
        <span className="text-[10px] tracking-tight leading-tight mt-0.5">{item.label}</span>
      </Link>
    )
  }

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 w-full z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-lg border-t border-slate-200/80 dark:border-slate-800 lg:hidden shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="flex items-center justify-around h-16 px-1 max-w-lg mx-auto">
          {leftItems.map(renderNavItem)}

          {isLoggedIn && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              aria-label="Create content"
              className="size-14 -mt-5 rounded-full bg-[#0D6F73] hover:bg-[#095457] text-white text-2xl font-bold shadow-lg border-4 border-[#FAF9F6] dark:border-slate-950 flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
            >
              <Plus className="size-6 stroke-[2.5]" />
            </button>
          )}

          {rightItems.map(renderNavItem)}
        </div>
      </nav>

      {createOpen && (
        <Suspense fallback={null}>
          <CreateContentModal open={createOpen} onClose={() => setCreateOpen(false)} />
        </Suspense>
      )}
    </>
  )
}

export default MobileNav
