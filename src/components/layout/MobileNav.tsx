import { useState, useEffect } from "react"
import { Link, useLocation } from "react-router-dom"
import {
  Home,
  Compass,
  Calendar,
  MessageSquare,
  User,
  LayoutDashboard,
  CalendarCheck,
  Palmtree,
  Wallet,
  ShieldCheck,
  Users,
  Settings,
  LogIn,
  UserPlus,
} from "lucide-react"
import { useUser } from "@/hooks/useUser"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"

export function MobileNav() {
  const location = useLocation()
  const path = location.pathname
  const { role, user } = useUser()
  const [unreadCount, setUnreadCount] = useState(0)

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

  // ===== ROLE-BASED NAVIGATION ITEMS =====

  // 1. Host Navigation: Dashboard, Bookings, Messages, Tours, Earnings
  const hostNavItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/host/dashboard" },
    { icon: CalendarCheck, label: "Bookings", path: "/host/dashboard?tab=bookings" },
    { icon: MessageSquare, label: "Messages", path: "/messages" },
    { icon: Palmtree, label: "Tours", path: "/host/dashboard?tab=tours" },
    { icon: Wallet, label: "Earnings", path: "/dashboard/earnings" },
  ]

  // 2. Admin Navigation: Overview, Users, Tours, Bookings, Settings
  const adminNavItems = [
    { icon: ShieldCheck, label: "Overview", path: "/admin2" },
    { icon: Users, label: "Users", path: "/admin2/users" },
    { icon: Compass, label: "Tours", path: "/admin2/tours" },
    { icon: Calendar, label: "Bookings", path: "/admin2/bookings" },
    { icon: Settings, label: "Settings", path: "/admin2/settings" },
  ]

  // 3. Traveler Navigation: Home, Explore, Bookings, Messages, Profile
  const travelerNavItems = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Compass, label: "Explore", path: "/tours" },
    { icon: Calendar, label: "Bookings", path: "/dashboard" },
    { icon: MessageSquare, label: "Messages", path: "/messages" },
    { icon: User, label: "Profile", path: "/settings" },
  ]

  // 4. Visitor Navigation (not logged in): Home, Explore, Log In, Sign Up
  const visitorNavItems = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Compass, label: "Explore", path: "/tours" },
    { icon: LogIn, label: "Log In", path: "/auth?tab=signin" },
    { icon: UserPlus, label: "Sign Up", path: "/auth?tab=signup" },
  ]

  const navItems = !user
    ? visitorNavItems
    : role === "host"
    ? hostNavItems
    : role === "admin"
    ? adminNavItems
    : travelerNavItems

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 w-full z-50 bg-card/95 backdrop-blur-lg border-t border-border/80 lg:hidden shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="flex items-center justify-around h-16 px-1 max-w-lg mx-auto">
        {navItems.map((item) => {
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
                "relative flex flex-col items-center justify-center flex-1 h-full min-w-[56px] min-h-[44px] px-1 transition-all duration-200 rounded-xl touch-manipulation",
                isActive
                  ? "text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground active:scale-95"
              )}
            >
              {isActive && (
                <span className="absolute top-1.5 size-1 rounded-full bg-primary animate-in fade-in zoom-in" />
              )}
              <div className={cn("p-1 rounded-full transition-transform relative", isActive && "scale-110")}>
                <Icon className={cn("size-5 stroke-[2.2]", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.label === "Messages" && unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white shadow-xs animate-pulse">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] tracking-tight leading-tight mt-0.5">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export default MobileNav
