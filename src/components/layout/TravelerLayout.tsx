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
  Wallet,
  Bookmark,
} from "lucide-react"
import { DashboardShell, type DashboardNavItem } from "./DashboardShell"

const TRAVELER_NAV_ITEMS: DashboardNavItem[] = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, exact: true, group: "MAIN" },
  { label: "Explore", to: "/tours", icon: Search, group: "MAIN" },
  { label: "Chats", to: "/messages", icon: MessageSquare, group: "MAIN" },
  { label: "My Tours", to: "/my-tours", icon: Briefcase, group: "WORKSPACE" },
  { label: "Financials", to: "/financials", icon: Wallet, group: "WORKSPACE" },
  { label: "Feed", to: "/feed", icon: Compass, group: "WORKSPACE" },
  { label: "My Journal", to: "/journal", icon: BookOpen, group: "WORKSPACE" },
  { label: "Saved", to: "/saved", icon: Bookmark, group: "WORKSPACE" },
  { label: "Settings", to: "/settings", icon: User, group: "ACCOUNT" },
  { label: "FAQ & Help", to: "/help", icon: HelpCircle, group: "ACCOUNT" },
]

export function TravelerLayout({ children }: { children?: React.ReactNode }) {
  return (
    <DashboardShell navItems={TRAVELER_NAV_ITEMS} roleName="Traveler">
      {children}
    </DashboardShell>
  )
}

export default TravelerLayout
