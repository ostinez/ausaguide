import type React from "react"
import { Link } from "react-router-dom"
import {
  LayoutDashboard,
  Map,
  CalendarCheck,
  MessageSquare,
  Settings,
  Plus,
} from "lucide-react"
import { DashboardShell, type DashboardNavItem } from "./DashboardShell"

const HOST_NAV_ITEMS: DashboardNavItem[] = [
  { label: "Overview", to: "/host/dashboard", icon: LayoutDashboard, exact: true },
  { label: "My Tours", to: "/host/tours/new", icon: Map },
  { label: "Bookings", to: "/host/dashboard?tab=bookings", icon: CalendarCheck },
  { label: "Messages", to: "/messages", icon: MessageSquare },
  { label: "Settings", to: "/settings", icon: Settings },
]

export function HostLayout({ children }: { children?: React.ReactNode }) {
  const createTourButton = (
    <Link
      to="/host/tours/new"
      className="flex items-center justify-center gap-2 w-full rounded-2xl bg-[#0D6F73] hover:bg-[#095457] text-white font-bold py-2.5 px-4 text-sm shadow-sm transition-all"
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
