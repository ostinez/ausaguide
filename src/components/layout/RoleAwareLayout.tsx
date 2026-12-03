import type React from "react"
import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { HostLayout } from "./HostLayout"
import { TravelerLayout } from "./TravelerLayout"

export function useIsHostRole(): boolean {
  const [isHost, setIsHost] = useState<boolean>(
    () => localStorage.getItem("user_role") === "host"
  )

  useEffect(() => {
    let active = true
    async function syncRole() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) return
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", session.user.id)
        .maybeSingle()

      if (active && profile?.role) {
        const nextIsHost = profile.role === "host"
        setIsHost(nextIsHost)
        localStorage.setItem("user_role", profile.role)
      }
    }
    syncRole()
    return () => {
      active = false
    }
  }, [])

  return isHost
}

export function RoleAwareLayout({ children }: { children?: React.ReactNode }) {
  const isHost = useIsHostRole()
  return isHost ? <HostLayout>{children}</HostLayout> : <TravelerLayout>{children}</TravelerLayout>
}

export default RoleAwareLayout
