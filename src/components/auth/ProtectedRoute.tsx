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
 const [needsOnboarding, setNeedsOnboarding] = useState(false)
 const [hasAgreedToTerms, setHasAgreedToTerms] = useState(true)
 const [currentUserId, setCurrentUserId] = useState<string>("")
 const [roleDebug, setRoleDebug] = useState<{
  email?: string | null
  db_role?: string | null
 }>({})

 useEffect(() => {
 let active = true

 async function checkAuth() {
 try {
 const { data: { session } } = await supabase.auth.getSession()
 const { data: { user: authUser } } = await supabase.auth.getUser()
 const resolvedUser = authUser ?? session?.user
 if (!resolvedUser) {
 if (active) {
 setAuthenticated(false)
 setLoading(false)
 }
 return
 }

 localStorage.setItem("user_id", resolvedUser.id)

 const ADMIN_EMAIL = "ausaguides@gmail.com"
 const isAdminEmail = resolvedUser.email?.toLowerCase() === ADMIN_EMAIL
 if (isAdminEmail) {
  localStorage.setItem("user_role", "admin")
  setCurrentUserId(resolvedUser.id)
  if (active) {
   setAuthenticated(true)
   setUserRole("admin")
   setIsPendingHost(false)
   setHasAgreedToTerms(true)
   setRoleDebug({
    email: resolvedUser.email ?? null,
    db_role: "admin_bypass",
   })
   setLoading(false)
  }
  return
 }

 // Fetch all profile columns
 const { data: fetchedProfile, error: profileError } = await supabase
 .from("profiles")
 .select("*")
 .eq("id", resolvedUser.id)
 .maybeSingle()

 if (profileError) {
  console.error("ProtectedRoute profile fetch error:", profileError)
 }
 console.log("FETCHED PROFILE:", fetchedProfile)

 const cachedRole = localStorage.getItem("user_role")
 const metadataRole = resolvedUser.user_metadata?.role as string | undefined
 let profile: any = fetchedProfile
 if (!profile && !isAdminEmail) {
  const fallbackInsertRole =
   cachedRole === "admin"
    ? "admin"
    : cachedRole || metadataRole || "traveler"

  const { data: newProfile, error: createProfileError } = await supabase
   .from("profiles")
   .insert({
    id: resolvedUser.id,
    email: resolvedUser.email,
    full_name: resolvedUser.user_metadata?.full_name || "New User",
    role: fallbackInsertRole,
   })
   .select()
   .single()

  if (createProfileError) {
   console.error("ProtectedRoute profile auto-create error:", createProfileError)
  }

  profile = newProfile ?? {
   id: resolvedUser.id,
   role: cachedRole === "admin" ? "admin" : cachedRole || metadataRole || "traveler",
   full_name: resolvedUser.user_metadata?.full_name ?? "New User",
   avatar_url: null,
   is_verified: false,
   host_status: null,
   banned: false,
  }
 }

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
 const isAdmin = isAdminEmail || profile?.role === 'admin' || cachedRole === 'admin' || metadataRole === 'admin'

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
    .eq("user_id", resolvedUser.id)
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

 let resolvedRole: "admin" | "host" | "traveler" = "traveler"
 if (isAdmin) {
  resolvedRole = "admin"
 } else if (isHost || metadataRole === "host") {
  resolvedRole = "host"
 } else if (cachedRole === "admin") {
  resolvedRole = "admin"
 } else if (cachedRole === "host") {
  resolvedRole = "host"
 } else if (metadataRole === "traveler" || profile?.role === "traveler") {
  resolvedRole = "traveler"
 } else {
  resolvedRole = "traveler"
 }

 setCurrentUserId(resolvedUser.id)
 const userMetadata = resolvedUser.user_metadata || {}
 const termsInStorage =
  localStorage.getItem(`terms_agreed_${resolvedUser.id}`) === "true" ||
  localStorage.getItem("terms_agreed") === "true" ||
  localStorage.getItem("terms_accepted") === "true"
 const termsInMeta = Boolean(userMetadata.terms_agreed || userMetadata.terms_accepted)
 const termsInProfile = Boolean((profile as any)?.terms_agreed || (profile as any)?.terms_accepted)
 const isProfileAdmin = isAdmin || profile?.role === "admin"
 const agreedToTerms = isProfileAdmin ? true : (termsInStorage || termsInMeta || termsInProfile)

 if (isProfileAdmin || resolvedRole === "admin") {
  localStorage.setItem("user_role", "admin")
 } else if (profile?.role) {
  localStorage.setItem("user_role", profile.role)
 }

 const computedNeedsOnboarding = isProfileAdmin
  ? false
  : Boolean(profile && profile.onboarding_completed !== true)

 if (active) {
 setAuthenticated(true)
 setUserRole(resolvedRole)
 setIsPendingHost(isPending)
 setNeedsOnboarding(computedNeedsOnboarding)
 setHasAgreedToTerms(agreedToTerms)
 setRoleDebug({
  email: resolvedUser.email ?? null,
  db_role: profile?.role ?? null,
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

 const isAdminUser =
  roleDebug.email?.toLowerCase() === "ausaguides@gmail.com" ||
  roleDebug.db_role === "admin" ||
  userRole === "admin"

 if (!isAdminUser && needsOnboarding && location.pathname !== "/onboarding") {
 return <Navigate to="/onboarding" replace />
 }

 if (!needsOnboarding && location.pathname === "/onboarding") {
  if (isAdminUser || userRole === "admin") return <Navigate to="/admin2" replace />
  if (userRole === "host") return <Navigate to="/host/dashboard" replace />
  return <Navigate to="/dashboard" replace />
 }

 // Only show standalone Terms gate for legacy non-admin users who completed onboarding without terms_accepted
 if (!isAdminUser && !needsOnboarding && !hasAgreedToTerms && location.pathname !== "/onboarding") {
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
 const effectiveRole = isAdminUser ? "admin" : (userRole as any)

 console.log("PROTECTED ROUTE EVALUATION:", {
  path: window.location.pathname,
  email: roleDebug.email,
  userRole: effectiveRole,
  allowedRoles: allowedRoles,
 })

 if (!isAdminUser && allowedRoles && allowedRoles.length > 0) {
 const role = effectiveRole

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
 } else {
 return <Navigate to="/dashboard" replace />
 }
 }
 }

 console.log("ROLE RESOLUTION:", {
  email: roleDebug.email,
  db_role: roleDebug.db_role,
  local_storage_role: localStorage.getItem("user_role"),
  final_role: userRole,
 })

 return children ? <>{children}</> : <Outlet />
}
