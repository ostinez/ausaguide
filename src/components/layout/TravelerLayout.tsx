import type React from "react"
import { Home, Compass, Calendar, MessageSquare, User } from "lucide-react"
import { DashboardShell, type DashboardNavItem } from "./DashboardShell"

const TRAVELER_NAV_ITEMS: DashboardNavItem[] = [
  { label: "Home", to: "/", icon: Home, exact: true },
  { label: "Explore", to: "/tours", icon: Compass },
  { label: "Bookings", to: "/dashboard", icon: Calendar },
  { label: "Messages", to: "/messages", icon: MessageSquare },
  { label: "Profile", to: "/settings", icon: User },
]

export function TravelerLayout({ children }: { children?: React.ReactNode }) {
  return (
    <DashboardShell navItems={TRAVELER_NAV_ITEMS} roleName="Traveler" variant="rail">
      {children}
    </DashboardShell>
  )
}

export default TravelerLayout
