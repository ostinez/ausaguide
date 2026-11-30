import React from "react"
import { useNavigate, useLocation, Link } from "react-router-dom"
import { Compass, ArrowRight, User, Search } from "lucide-react"
import NotificationBell from "./NotificationBell"
import "./StaggeredMenu.css"

export interface MenuItem {
  label: string
  ariaLabel?: string
  link?: string
  onClick?: (e?: React.MouseEvent) => void
}

export interface SocialItem {
  label: string
  link: string
}

export interface StaggeredMenuProps {
  position?: "left" | "right"
  colors?: string[]
  items?: MenuItem[]
  socialItems?: SocialItem[]
  displaySocials?: boolean
  displayItemNumbering?: boolean
  className?: string
  logoUrl?: string
  menuButtonColor?: string
  openMenuButtonColor?: string
  accentColor?: string
  changeMenuColorOnOpen?: boolean
  isFixed?: boolean
  closeOnClickAway?: boolean
  onMenuOpen?: () => void
  onMenuClose?: () => void
  onItemClick?: (item: MenuItem) => void
}

export const StaggeredMenu: React.FC<StaggeredMenuProps> = ({
  position = "right",
  className,
  logoUrl = "",
  accentColor = "var(--primary)",
  isFixed = true,
}) => {
  const navigate = useNavigate()
  const location = useLocation()
  const userId = typeof window !== "undefined" ? localStorage.getItem("user_id") : null

  return (
    <div
      className={(className ? className + " " : "") + "staggered-menu-wrapper" + (isFixed ? " fixed-wrapper" : "")}
      style={accentColor ? ({ "--sm-accent": accentColor } as React.CSSProperties) : undefined}
      data-position={position}
    >
      <header
        className="staggered-menu-header flex items-center justify-between gap-2 sm:gap-4"
        aria-label="Main navigation header"
      >
        {!(
          location.pathname.startsWith("/dashboard") ||
          location.pathname.startsWith("/admin") ||
          location.pathname.startsWith("/host/") ||
          location.pathname.startsWith("/settings")
        ) &&
          logoUrl && (
            <div
              className="sm-logo shrink-0 flex items-center gap-2"
              aria-label="Logo"
              onClick={() => navigate("/")}
              style={{ cursor: "pointer" }}
            >
              <img
                src={logoUrl}
                alt="Ausaguide Logo"
                className="sm-logo-img h-9 sm:h-10 w-auto rounded-lg block object-contain transition-all duration-300 hover:drop-shadow-[0_0_8px_rgba(49,121,120,0.6)]"
                draggable={false}
              />
              <span className="text-base sm:text-lg font-bold text-white tracking-tight hidden sm:inline-block font-headline">
                Ausaguide
              </span>
            </div>
          )}

        {/* Desktop Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const input = (e.currentTarget.elements.namedItem("q") as HTMLInputElement | null)?.value?.trim()
            navigate(input ? `/explore?q=${encodeURIComponent(input)}` : "/explore")
          }}
          className="hidden md:flex items-center flex-1 max-w-sm mx-2"
        >
          <div className="relative w-full flex items-center">
            <Search className="size-3.5 text-muted-foreground absolute left-3 pointer-events-none" />
            <input
              name="q"
              type="text"
              placeholder="Search Kenya tours & hosts..."
              className="w-full rounded-full border border-border/80 bg-background/80 pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#0D6F73]"
            />
          </div>
        </form>

        {/* Integrated Early Access Notification Badge / Waitlist Link */}
        {location.pathname !== "/waitlist" && (
          <Link
            to="/waitlist"
            className="sm-nav-early-access group inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-xs font-semibold transition-all duration-300 shrink-0"
          >
            <Compass className="size-3.5 text-[#317978] group-hover:scale-110 transition-transform shrink-0" />
            <span className="hidden lg:inline font-medium">Early Access — Join waitlist</span>
            <span className="inline lg:hidden font-bold">Early Access</span>
            <ArrowRight className="size-3 text-[#599D9C] group-hover:translate-x-0.5 transition-transform shrink-0" />
          </Link>
        )}

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {location.pathname !== "/explore" && (
            <Link
              to="/explore"
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <Compass className="size-3.5 text-primary" />
              <span>Explore</span>
            </Link>
          )}

          {userId && location.pathname !== "/host/signup" && (
            <div className="relative z-50 flex items-center gap-2">
              <NotificationBell />
              <Link
                to={localStorage.getItem("user_role") === "host" ? "/host/dashboard" : "/dashboard"}
                aria-label="My Profile"
                className="flex size-9 items-center justify-center rounded-full border border-[#0D6F73]/30 bg-white/90 text-[#0D6F73] hover:bg-[#0D6F73] hover:text-white transition-colors shadow-xs"
              >
                <User className="size-4" />
              </Link>
            </div>
          )}

          {!userId && (
            <div className="flex items-center gap-2 sm:gap-2.5">
              <Link
                to="/auth?tab=signin"
                className="inline-flex items-center justify-center rounded-full border border-[#0D6F73] bg-white/95 px-4 py-1.5 text-xs sm:text-sm font-bold text-[#0D6F73] hover:bg-[#0D6F73]/10 transition-colors"
              >
                Log In
              </Link>
              <Link
                to="/auth?tab=signup"
                className="inline-flex items-center justify-center rounded-full bg-[#F4A261] hover:bg-[#e5924f] px-4 py-1.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </header>
    </div>
  )
}

export default StaggeredMenu
