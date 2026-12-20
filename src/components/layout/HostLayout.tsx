import type React from "react"
import { Link } from "react-router-dom"
import {
  LayoutDashboard,
  Map,
  CalendarCheck,
  Wallet,
  BookOpen,
  MessageSquare,
  Newspaper,
  Settings,
  Plus,
} from "lucide-react"
import { DashboardShell, type DashboardNavItem } from "./DashboardShell"

const HOST_NAV_ITEMS: DashboardNavItem[] = [
  { label: "Dashboard", to: "/host/dashboard", icon: LayoutDashboard, exact: true },
  { label: "Manage Tours", to: "/host/tours", icon: Map },
  { label: "Bookings", to: "/host/bookings", icon: CalendarCheck },
  { label: "Earnings", to: "/host/earnings", icon: Wallet },
  { label: "Confirmed Travelers", to: "/messages", icon: MessageSquare },
  { label: "Feed", to: "/host/feed", icon: Newspaper },
  { label: "Journal", to: "/host/journal", icon: BookOpen },
  { label: "Settings", to: "/settings", icon: Settings },
]

export function HostLayout({ children }: { children?: React.ReactNode }) {
  const createTourButton = (
    <Link
      to="/host/tours/new"
      className="flex items-center justify-center gap-2 w-full min-h-[48px] rounded-full bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold px-4 text-sm shadow-sm transition-all"
    >
      <Plus className="size-4" />
      <span>Create Tour</span>
    </Link>
  )

  return (
    <DashboardShell
      navItems={HOST_NAV_ITEMS}
      roleName="Host Workspace"
      sidebarAction={createTourButton}
    >
      {children}
    </DashboardShell>
  )
}

export default HostLayout
