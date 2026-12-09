import { useEffect, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { Menu, X, Globe, LogOut, Settings, LayoutDashboard, ChevronDown, MessageSquare, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { fetchProfileById } from "@/lib/api/hosts"
import type { Profile } from "@/lib/types"
import { supabase } from "@/lib/supabase"
import NotificationBell from "@/components/ui/NotificationBell"
import { getHostInitials } from "@/lib/tour-utils"

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  const userId = localStorage.getItem("user_id")
  const [profile, setProfile] = useState<Profile | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!userId) {
      setProfile(null)
      return
    }
    async function loadProfile() {
      try {
        const p = await fetchProfileById(userId!)
        setProfile(p)
        if (p) {
          const isLocal = p.host_tier === "local_host" || p.host_type === "local_host" || (p.host_type as string) === "local"
          const isVerifiedHost = p.role === "host" && Boolean(
            p.host_status === "certified_guide" || 
            p.license_status === "approved" || 
            p.verification_status === "approved" || 
            p.verification_status === "verified" || 
            p.is_verified || 
            (isLocal && p.license_status !== "pending" && (p.status === "active" || p.verification_status === "verified"))
          )
          const effectiveRole = p.role === "admin" ? "admin" : (isVerifiedHost ? "host" : "traveler")
          localStorage.setItem("user_role", effectiveRole)
        }
      } catch (err) {
        console.error("Failed to load profile in navbar", err)
      }
    }
    loadProfile()
  }, [userId])

  useEffect(() => {
    if (!userId) {
      setUnreadCount(0)
      return
    }

    async function fetchUnreadCount() {
      try {
        const { count, error } = await supabase
          .from("messages")
          .select("*", { count: "exact", head: true })
          .eq("receiver_id", userId)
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

    return () => {
      clearInterval(interval)
    }
  }, [userId])

  const isLocal = profile?.host_tier === "local_host" || profile?.host_type === "local_host" || (profile?.host_type as string) === "local"
  const isVerifiedHost = profile?.role === "host" && Boolean(
    profile?.host_status === "certified_guide" || 
    profile?.license_status === "approved" || 
    profile?.verification_status === "approved" || 
    profile?.verification_status === "verified" || 
    profile?.is_verified || 
    (isLocal && profile?.license_status !== "pending" && (profile?.status === "active" || profile?.verification_status === "verified"))
  )
  const userRole = profile?.role === "admin" ? "admin" : (isVerifiedHost ? "host" : "traveler")
  const userInitials = profile?.full_name ? getHostInitials(profile.full_name) : "U"

  async function handleSignOut() {
    try {
      await supabase.auth.signOut()
    } catch (e) {
      console.warn("SignOut failed or session already cleared:", e)
    }
    localStorage.removeItem("user_id")
    localStorage.removeItem("user_role")
    window.location.href = "/"
  }

  let navLinks: { href: string; label: string }[] = []

  if (!userId) {
    navLinks = [
      { href: "/tours", label: "Explore" },
      { href: "/tours", label: "Tours" },
      { href: "/waitlist", label: "Waitlist" },
      { href: "/tree-planting", label: "Tree Planting" },
      { href: "/mental-health", label: "Mental Health" },
      { href: "/help", label: "Help" },
    ]
  } else if (userRole === "admin") {
    navLinks = [
      { href: "/admin2", label: "Dashboard" },
      { href: "/admin2?tab=users", label: "Users" },
      { href: "/admin2?tab=tours", label: "Tours" },
      { href: "/admin2?tab=bookings", label: "Bookings" },
      { href: "/admin2?tab=settings", label: "Settings" },
    ]
  } else if (userRole === "host") {
    navLinks = [
      { href: "/host/dashboard", label: "Dashboard" },
      { href: "/host/tours", label: "Tours" },
      { href: "/host/bookings", label: "Bookings" },
      { href: "/host/earnings", label: "Earnings" },
      { href: "/host/journal", label: "Journal" },
    ]
  } else {
    // Traveler
    navLinks = [
      { href: "/tours", label: "Explore" },
      { href: "/feed", label: "Feed" },
      { href: "/tours", label: "Tours" },
      { href: "/wishlist", label: "Wishlist" },
      { href: "/journal", label: "Journal" },
      { href: "/dashboard", label: "Dashboard" },
    ]
  }

  const isActive = (href: string) =>
    location.pathname === href ||
    (href.includes("?") && location.pathname + location.search === href)

  return (
    <header className="fixed top-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-7xl z-50 transition-all duration-300">
      <nav className="mx-auto flex h-14 items-center justify-between px-6 bg-card shadow-modern border border-border rounded-full shadow-lg">
        {/* Logo */}
        <Link to="/" className="group flex items-center gap-2.5">
          <img
            src="/logo-primary.png"
            alt="Ausaguide"
            width={32}
            height={32}
            className="h-8 w-8 rounded-lg block object-contain transition-all duration-300 group-hover:scale-105 group-hover:drop-shadow-[0_0_10px_rgba(49,121,120,0.6)]"
            onError={(e) => {
              e.currentTarget.style.display = "none"
              const fb = document.getElementById("navbar-brand-fallback")
              if (fb) fb.style.display = "flex"
            }}
          />
          <span className="text-lg font-black tracking-tight text-white group-hover:text-[#B7E6E5] transition-colors">
            Ausaguide
          </span>
          <div id="navbar-brand-fallback" className="items-center gap-2" style={{ display: "none" }}>
            <Globe className="size-6 text-brand" />
            <span className="text-xl font-bold tracking-tight bg-linear-to-r from-brand to-brand-light bg-clip-text text-transparent">
              Ausaguide
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link key={link.href} to={link.href}>
              <span
                className={cn(
                  "relative px-3.5 py-1.5 text-sm font-medium rounded-full transition-all duration-200 block",
                  isActive(link.href)
                    ? "bg-brand/15 text-brand font-semibold"
                    : "text-foreground/75 hover:text-foreground hover:bg-secondary"
                )}
              >
                {link.label}
              </span>
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {userId && <NotificationBell />}
          {userId && unreadCount > 0 && (
            <Link
              to="/messages"
              className="hidden md:flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 transition-colors animate-pulse"
              title="View unread messages"
            >
              <MessageSquare className="size-3 text-primary" />
              <span>{unreadCount}</span>
            </Link>
          )}

          <div className="hidden items-center gap-2 md:flex">
            {userId ? (
              <div className="flex items-center gap-2">
                {/* Profile Avatar Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 rounded-xl border border-border bg-white/5 px-3 py-1.5 hover:bg-white/10 hover:border-[#0D6F73]/40 transition-all duration-200 group">
                      <span className="flex size-7 items-center justify-center rounded-full bg-linear-to-br from-[#0D6F73] to-[#0D6F73] text-xs font-bold text-white shrink-0">
                        {userInitials}
                      </span>
                      <span className="text-sm font-medium text-white/80 group-hover:text-white max-w-[100px] truncate">
                        {profile?.full_name?.split(" ")[0] || "Account"}
                      </span>
                      <ChevronDown className="size-3.5 text-white/40 group-hover:text-white/70 transition-transform group-data-[state=open]:rotate-180" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={8}
                    className="w-52 bg-card shadow-modern border-border rounded-xl shadow-xl shadow-black/30"
                  >
                    <DropdownMenuLabel className="px-3 py-2.5">
                      <p className="text-sm font-semibold text-white truncate">{profile?.full_name || "Account"}</p>
                      <p className="text-xs text-white/40 capitalize mt-0.5">{userRole}</p>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-white/10" />
                    <DropdownMenuItem asChild className="text-white/70 hover:text-white hover:bg-white/10 cursor-pointer rounded-lg mx-1">
                      <Link
                        to={userRole === "host" ? "/host/dashboard" : userRole === "admin" ? "/admin2" : "/dashboard"}
                        className="flex items-center gap-2.5 px-2 py-2"
                      >
                        <LayoutDashboard className="size-4 text-[#0D6F73]" />
                        Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="text-white/70 hover:text-white hover:bg-white/10 cursor-pointer rounded-lg mx-1">
                      <Link to="/follow-requests" className="flex items-center gap-2.5 px-2 py-2">
                        <Users className="size-4 text-[#0D6F73]" />
                        Connections & Requests
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="text-white/70 hover:text-white hover:bg-white/10 cursor-pointer rounded-lg mx-1">
                      <Link to="/settings" className="flex items-center gap-2.5 px-2 py-2">
                        <Settings className="size-4 text-[#0D6F73]" />
                        Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-white/10" />
                    <DropdownMenuItem
                      onClick={handleSignOut}
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer rounded-lg mx-1 mb-1 gap-2.5"
                    >
                      <LogOut className="size-4" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/auth">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white/70 hover:text-white border border-border hover:border-border hover:bg-white/10"
                  >
                    Log In
                  </Button>
                </Link>
                <Link to="/onboarding">
                  <Button
                    size="sm"
                    className="bg-linear-to-r from-[#0D6F73] to-[#0D6F73] text-white border-0 hover:opacity-90 hover:shadow-md hover:shadow-[#0D6F73]/30 transition-all duration-200 font-semibold"
                  >
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden text-white/70 hover:text-white hover:bg-white/10">
                {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-background/95 border-border">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2.5">
                  <img
                    src="/logo-primary.png"
                    alt="Ausaguide"
                    width={28}
                    height={28}
                    className="h-7 w-7 rounded-lg block object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = "none"
                      const fb = document.getElementById("navbar-brand-fallback-mobile")
                      if (fb) fb.style.display = "flex"
                    }}
                  />
                  <span className="text-lg font-black tracking-tight text-white">Ausaguide</span>
                  <div id="navbar-brand-fallback-mobile" className="items-center gap-2" style={{ display: "none" }}>
                    <Globe className="size-5 text-[#0D6F73]" />
                    <span className="font-bold bg-linear-to-r from-[#0D6F73] to-[#0D6F73] bg-clip-text text-transparent">Ausaguide</span>
                  </div>
                </SheetTitle>
              </SheetHeader>

              <div className="mt-6 flex flex-col gap-1 px-2">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    onClick={() => setMobileOpen(false)}
                  >
                    <span
                      className={cn(
                        "flex w-full items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                        isActive(link.href)
                          ? "bg-linear-to-r from-[#0D6F73]/20 to-[#0D6F73]/20 text-white border border-[#0D6F73]/20"
                          : "text-white/60 hover:text-white hover:bg-white/10"
                      )}
                    >
                      {link.label}
                    </span>
                  </Link>
                ))}

                <div className="my-3 h-px bg-border" />

                {userId ? (
                  <>
                    {/* Mobile profile card */}
                    {profile && (
                      <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 border border-border mb-2">
                        <span className="flex size-9 items-center justify-center rounded-full bg-linear-to-br from-[#0D6F73] to-[#0D6F73] text-sm font-bold text-white shrink-0">
                          {userInitials}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{profile.full_name}</p>
                          <p className="text-xs text-white/40 capitalize">{userRole}</p>
                        </div>
                      </div>
                    )}

                    {unreadCount > 0 && (
                      <div className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-[#0D6F73] bg-carbon-dark shadow-modern-glow border border-brand text-brand hover:bg-carbon/10 border border-[#0D6F73]/20 rounded-xl mb-2">
                        <MessageSquare className="size-4" />
                        <span>{unreadCount} unread messages</span>
                      </div>
                    )}

                    <Link to="/settings" onClick={() => setMobileOpen(false)}>
                      <span className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-white/60 hover:text-white hover:bg-white/10 transition-all">
                        <Settings className="size-4 text-[#0D6F73]" /> Settings
                      </span>
                    </Link>


                    <button
                      onClick={() => { handleSignOut(); setMobileOpen(false) }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all mt-1"
                    >
                      <LogOut className="size-4" /> Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/auth" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full mt-1 border-border text-white/70 hover:text-white hover:bg-white/10">
                        Log In
                      </Button>
                    </Link>
                    <Link to="/onboarding" onClick={() => setMobileOpen(false)}>
                      <Button className="w-full mt-2 bg-linear-to-r from-[#0D6F73] to-[#0D6F73] text-white border-0 hover:opacity-90 font-semibold">
                        Sign Up
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  )
}
