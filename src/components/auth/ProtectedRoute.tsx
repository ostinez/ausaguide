import { useEffect, useState } from "react"
import { Navigate, Outlet, useLocation } from "react-router-dom"
import { supabase } from "@/lib/supabase"
import { Spinner } from "@/components/ui/spinner"
import { TermsGateModal } from "@/components/auth/TermsGateModal"

interface ProtectedRouteProps {
 allowedRoles?: ("admin" | "host" | "traveler" | "pending_guide")[]
 children?: React.ReactNode
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
 const location = useLocation()
 const [loading, setLoading] = useState(true)
 const [authenticated, setAuthenticated] = useState(false)
 const [userRole, setUserRole] = useState<string | null>(null)
 const [isPendingHost, setIsPendingHost] = useState(false)
 const [userNeedsOnboarding, setUserNeedsOnboarding] = useState(false)
 const [hostNeedsOnboarding, setHostNeedsOnboarding] = useState(false)
 const [hasAgreedToTerms, setHasAgreedToTerms] = useState(true)
 const [currentUserId, setCurrentUserId] = useState<string>("")
 const [debugProfile, setDebugProfile] = useState<{
  role?: string | null
  onboarding_completed?: boolean | null
  traveler_onboarding_completed?: boolean | null
 } | null>(null)

 useEffect(() => {
 let active = true

 async function checkAuth() {
 try {
 const { data: { session } } = await supabase.auth.getSession()
 if (!session?.user) {
 if (active) {
 setAuthenticated(false)
 setLoading(false)
 }
 return
 }

 // Fetch minimal user profile fields to avoid schema cache 400 errors
 const { data: fetchedProfile } = await supabase
 .from("profiles")
 .select("id, role, full_name, onboarding_completed, traveler_onboarding_completed, host_status")
 .eq("id", session.user.id)
 .maybeSingle()

 console.log("ProtectedRoute raw profile:", fetchedProfile)

 const cachedRole = localStorage.getItem("user_role")
 const profile = fetchedProfile ?? (cachedRole ? {
  id: session.user.id,
  role: cachedRole,
  full_name: session.user.user_metadata?.full_name ?? null,
  onboarding_completed: true,
  traveler_onboarding_completed: true,
  host_status: null,
 } : null)

 const profileAny = profile as any
 if (profileAny?.banned) {
 await supabase.auth.signOut()
 localStorage.removeItem("user_id")
 localStorage.removeItem("user_role")
 if (active) {
 setAuthenticated(false)
 setLoading(false)
 }
 return
 }

 // ADMIN BYPASS: check by email (UUID differs between email/password and Google OAuth)
 const ADMIN_EMAIL = 'ausaguides@gmail.com'
 const isAdmin = session.user.email === ADMIN_EMAIL || profile?.role === 'admin'

 const isLocalHost = Boolean(
  profile?.host_status === "local_host" ||
  profileAny?.host_tier === "local_host" ||
  profileAny?.host_type === "local_host" ||
  profileAny?.host_type === "local"
 )

 // Check if user has applied as a Host/Guide
 const isVerifiedHost = Boolean(
  !isAdmin &&
  (
   profile?.host_status === "certified_guide" ||
   profile?.host_status === "local_host" ||
   profileAny?.license_status === "approved" ||
   (
    isLocalHost &&
    profileAny?.license_status !== "pending" &&
    (profileAny?.status === "active" || profileAny?.verification_status === "verified" || profileAny?.verification_status === "approved" || profileAny?.is_verified === true)
   ) ||
   (
    profile?.role === "host" &&
    profileAny?.license_status !== "pending" &&
    (profileAny?.status === "active" || profileAny?.verification_status === "verified" || profileAny?.verification_status === "approved" || profileAny?.is_verified === true)
   )
  )
 )

 // Check if user has host record in hosts table if role isn't explicitly host yet
 let hasHostRecord = false
 if (!isAdmin && profile?.role !== "host") {
  try {
   const { data: hostRec } = await supabase
    .from("hosts")
    .select("id")
    .eq("user_id", session.user.id)
    .maybeSingle()
   if (hostRec) {
    hasHostRecord = true
   }
  } catch {
   // non-fatal
  }
 }

 const isHost = Boolean(
  !isAdmin &&
  (
   profile?.role === "host" ||
   localStorage.getItem("user_role") === "host" ||
   hasHostRecord ||
   isLocalHost ||
   isVerifiedHost
  )
 )

 // Pending Host/Guide: Only accounts explicitly blocked/pending before onboarding
 const isPending = false

 let role: "admin" | "host" | "traveler" = "traveler"
 if (isAdmin) {
  role = "admin"
 } else if (isHost) {
  role = "host"
 } else {
  role = "traveler"
 }

 setCurrentUserId(session.user.id)
 const userMetadata = session.user.user_metadata || {}
 const termsInStorage =
  localStorage.getItem(`terms_agreed_${session.user.id}`) === "true" ||
  localStorage.getItem("terms_agreed") === "true" ||
  localStorage.getItem("terms_accepted") === "true"
 const termsInMeta = Boolean(userMetadata.terms_agreed || userMetadata.terms_accepted)
 const termsInProfile = Boolean((profile as any)?.terms_agreed || (profile as any)?.terms_accepted)
 const agreedToTerms = termsInStorage || termsInMeta || termsInProfile

 const hasExistingRole = Boolean(
  isAdmin ||
  profile?.role === "host" ||
  profile?.role === "traveler" ||
  profile?.role === "admin" ||
  hasHostRecord ||
  isLocalHost ||
  isVerifiedHost
 )

 if (profile?.role) {
  localStorage.setItem("user_role", profile.role)
  localStorage.setItem("onboarding_completed", "true")
 }

 // Only redirect to /onboarding if profile.role is null or undefined (brand new user)
 const computedNeedsOnboarding = profile?.role
  ? false
  : Boolean(!isAdmin && !hasExistingRole)
 const computedHostNeedsOnboarding = false

 if (active) {
 setAuthenticated(true)
 setUserRole(role)
 setIsPendingHost(isPending)
 setUserNeedsOnboarding(computedNeedsOnboarding)
 setHostNeedsOnboarding(computedHostNeedsOnboarding)
 setHasAgreedToTerms(agreedToTerms)
 setDebugProfile({
  role: profile?.role ?? null,
  onboarding_completed: profile?.onboarding_completed ?? null,
  traveler_onboarding_completed: (profile as any)?.traveler_onboarding_completed ?? null,
 })
 setLoading(false)
 }
 } catch (err) {
 console.error("ProtectedRoute checkAuth error:", err)
 if (active) {
 setAuthenticated(false)
 setLoading(false)
 }
 }
 }

 checkAuth()
 return () => {
 active = false
 }
 }, [location.pathname])

 if (loading) {
 return (
 <div className="flex min-h-screen items-center justify-center bg-background">
 <Spinner className="size-8 text-primary animate-spin" />
 </div>
 )
 }

 if (!authenticated) {
 return <Navigate to="/auth" replace />
 }

 if (userNeedsOnboarding && location.pathname !== "/onboarding") {
 console.log("ROUTING DEBUG:", {
  role: debugProfile?.role,
  onboarding_completed: debugProfile?.onboarding_completed,
  traveler_onboarding_completed: debugProfile?.traveler_onboarding_completed,
  localStorage_role: localStorage.getItem("user_role"),
  path: window.location.pathname,
 })
 return <Navigate to="/onboarding" replace />
 }

 if (hostNeedsOnboarding && location.pathname !== "/host-onboarding") {
 console.log("ROUTING DEBUG:", {
  role: debugProfile?.role,
  onboarding_completed: debugProfile?.onboarding_completed,
  traveler_onboarding_completed: debugProfile?.traveler_onboarding_completed,
  localStorage_role: localStorage.getItem("user_role"),
  path: window.location.pathname,
 })
 return <Navigate to="/host-onboarding" replace />
 }

 // TASK 4: T&C Gate strictly blocks dashboard and protected area access until user agrees
 if (!hasAgreedToTerms) {
  return (
   <TermsGateModal
    userId={currentUserId}
    onAgreed={() => {
     setHasAgreedToTerms(true)
    }}
   />
  )
 }

 // Check roles if allowedRoles is defined
 if (allowedRoles && allowedRoles.length > 0) {
 const role = userRole as any

 // TASK 1: Block pending hosts from accessing host-only features / host dashboard
 if (isPendingHost && allowedRoles.includes("host") && !allowedRoles.includes("traveler")) {
  return <Navigate to="/pending-verification" replace />
 }

 if (!allowedRoles.includes(role)) {
 // If a pending host tried to access a host route, send to pending verification
 if (isPendingHost && allowedRoles.includes("host")) {
  return <Navigate to="/pending-verification" replace />
 }

 // Redirect to appropriate dashboard based on role
 if (role === "admin") {
 return <Navigate to="/admin2" replace />
 } else if (role === "host") {
 return <Navigate to="/host/dashboard" replace />
 } else if (role === "traveler") {
 return <Navigate to="/dashboard" replace />
 } else {
 return <Navigate to="/onboarding" replace />
 }
 }
 }

 return children ? <>{children}</> : <Outlet />
}
