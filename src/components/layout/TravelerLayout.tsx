import type React from "react"
import {
  LayoutDashboard,
  Search,
  Briefcase,
  MessageSquare,
  Compass,
  BookOpen,
  User,
  HelpCircle,
} from "lucide-react"
import { DashboardShell, type DashboardNavItem } from "./DashboardShell"

const TRAVELER_NAV_ITEMS: DashboardNavItem[] = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, exact: true },
  { label: "Explore", to: "/tours", icon: Search },
  { label: "My Tours", to: "/my-tours", icon: Briefcase },
  { label: "Chats", to: "/messages", icon: MessageSquare },
  { label: "Feed", to: "/feed", icon: Compass },
  { label: "My Journal", to: "/journal", icon: BookOpen },
  { label: "Profile Settings", to: "/settings", icon: User },
  { label: "FAQ & Help", to: "/help", icon: HelpCircle },
]

export function TravelerLayout({ children }: { children?: React.ReactNode }) {
  return (
    <DashboardShell navItems={TRAVELER_NAV_ITEMS} roleName="Traveler">
      {children}
    </DashboardShell>
  )
}

export default TravelerLayout
