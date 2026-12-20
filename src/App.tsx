import { useEffect, lazy, Suspense } from "react"
import { Routes, Route, useLocation, Navigate } from "react-router-dom"
import { Analytics } from "@vercel/analytics/react"
import { SpeedInsights } from "@vercel/speed-insights/react"
import { Layout } from "@/components/layout/layout"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { trackEvent } from "@/lib/posthog"
import { ThemeProvider } from "@/contexts/ThemeContext"
import { SkeletonDashboard } from "@/components/ui/Skeleton"

const CookieBanner = lazy(() =>
  import("@/components/layout/CookieBanner").then((m) => ({ default: m.CookieBanner }))
)

const HostLayout = lazy(() => import("@/components/layout/HostLayout"))
const TravelerLayout = lazy(() => import("@/components/layout/TravelerLayout"))
const RoleAwareLayout = lazy(() => import("@/components/layout/RoleAwareLayout"))

// Eager load Home for maximum initial LCP speed
import Home from "@/pages/Home"

// Lazy-load sub-routes to slash initial JS bundle size by >85%
const ToursPage = lazy(() => import("@/pages/tours"))
const TourDetailPage = lazy(() => import("@/pages/tour-detail"))
const CheckoutPage = lazy(() => import("@/pages/checkout"))
const BookingConfirmation = lazy(() => import("@/pages/BookingConfirmation"))
const JoinTourPage = lazy(() => import("@/pages/JoinTour"))
const AuthPage = lazy(() => import("@/pages/auth"))
const DashboardPage = lazy(() => import("@/pages/TravelerDashboard"))
const HostOnboardingPage = lazy(() => import("@/pages/HostOnboarding"))
const MyToursPage = lazy(() => import("@/pages/MyTours"))
const FinancialsPage = lazy(() => import("@/pages/Financials"))
const HostEarningsDashboard = lazy(() => import("@/pages/HostEarningsDashboard"))

const Admin2Layout = lazy(() => import("@/components/admin2/Admin2Layout"))
const Admin2Overview = lazy(() => import("@/pages/admin2/Admin2Overview"))
const Admin2Users = lazy(() => import("@/pages/admin2/Admin2Users"))
const Admin2Tours = lazy(() => import("@/pages/admin2/Admin2Tours"))
const Admin2Bookings = lazy(() => import("@/pages/admin2/Admin2Bookings"))
const Admin2Waitlist = lazy(() => import("@/pages/admin2/Admin2Waitlist"))
const Admin2Verifications = lazy(() => import("@/pages/admin2/Admin2Verifications"))
const Admin2Newsletter = lazy(() => import("@/pages/admin2/Admin2Newsletter"))
const Admin2Settings = lazy(() => import("@/pages/admin2/Admin2Settings"))

const HostDashboardPage = lazy(() => import("@/pages/HostDashboardOverview"))
const HostToursPage = lazy(() => import("@/pages/HostTours"))
const HostBookingsPage = lazy(() => import("@/pages/HostBookings"))
const HostSettingsPage = lazy(() => import("@/pages/HostSettings"))
const HostJournalPage = lazy(() => import("@/pages/HostJournal"))
const HowItWorksPage = lazy(() => import("@/pages/HowItWorks"))
const SignupPage = lazy(() => import("@/pages/Signup"))
const PendingVerificationPage = lazy(() => import("@/pages/PendingVerification"))
const AccountVerifiedPage = lazy(() => import("@/pages/AccountVerified"))

const HostProfilePage = lazy(() => import("@/pages/host-profile"))
const NewTourPage = lazy(() => import("@/pages/new-tour"))
const EditTourPage = lazy(() => import("@/pages/edit-tour"))
const NotFound = lazy(() => import("@/pages/not-found"))
const HelpPage = lazy(() => import("@/pages/help"))
const WishlistPage = lazy(() => import("@/pages/wishlist"))
const SettingsPage = lazy(() => import("@/pages/settings"))
const MessagesPage = lazy(() => import("@/pages/messages"))
const TreePlantingPage = lazy(() => import("@/pages/TreePlanting"))
const TreePlantedPage = lazy(() => import("@/pages/TreePlanted"))
const MentalHealthPage = lazy(() => import("@/pages/MentalHealth"))
const TravelCommitmentThankYouPage = lazy(() => import("@/pages/TravelCommitmentThankYou"))
const ThankYouPage = lazy(() => import("@/pages/ThankYou"))
const HostWaitlistPage = lazy(() => import("@/pages/host-waitlist"))
const WaitlistPage = lazy(() => import("@/pages/Waitlist"))
const AboutPage = lazy(() => import("@/pages/about"))
const FounderPage = lazy(() => import("@/pages/Founder"))
const JournalPage = lazy(() => import("@/pages/Journal"))
const JournalCreatePage = lazy(() => import("@/pages/JournalCreate"))
const JournalReaderPage = lazy(() => import("@/pages/JournalReader"))
const FeedPage = lazy(() => import("@/pages/Feed"))
const TravelerProfilePage = lazy(() => import("@/pages/traveler-profile"))
const TermsPage = lazy(() => import("@/pages/legal/terms"))
const PrivacyPage = lazy(() => import("@/pages/legal/privacy"))
const AuthCallbackPage = lazy(() => import("@/pages/AuthCallback"))
const HostFeedPage = lazy(() => import("@/pages/HostFeed"))
const SavedPage = lazy(() => import("@/pages/Saved"))
const OnboardingPage = lazy(() => import("@/pages/Onboarding"))
const OnboardingInterestsPage = lazy(() => import("@/pages/OnboardingInterests"))
const ResetPasswordPage = lazy(() => import("@/pages/ResetPassword"))
const EmailPreferencesPage = lazy(() => import("@/pages/email-preferences"))
const AdminSetupPage = lazy(() => import("@/pages/AdminSetup"))
const LogoutPage = lazy(() => import("@/pages/Logout"))
const NotificationsPage = lazy(() => import("@/pages/notifications"))
const FollowRequestsPage = lazy(() => import("@/pages/follow-requests"))
const PaymentSuccessPage = lazy(() => import("@/pages/PaymentSuccess"))
const HealthPage = lazy(() => import("@/pages/Health"))

function PageLoader() {
  return (
    <div className="min-h-screen w-full bg-[#FAF9F6] dark:bg-slate-950 p-4 sm:p-6">
      <SkeletonDashboard />
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function RoleAwareSettings() {
  const role = localStorage.getItem("user_role")
  return role === "host" ? <HostSettingsPage /> : <SettingsPage />
}

/**
 * App Component
 * 
 * Root component that defines client-side routes, page view analytics tracking,
 * layout wrappers, and authentication protection gates.
 */
export default function App() {
  const location = useLocation()

  useEffect(() => {
    trackEvent("$pageview", {
      path: location.pathname,
      search: location.search,
      url: window.location.href,
    })
  }, [location])

  return (
    <ThemeProvider>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/tours/:id" element={<TourDetailPage />} />
            <Route path="/checkout/:tourId" element={<CheckoutPage />} />
            <Route path="/payment-success" element={<PaymentSuccessPage />} />
            <Route path="/confirmation/:id" element={<BookingConfirmation />} />
            <Route path="/join" element={<JoinTourPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/login" element={<Navigate to="/auth?tab=signin" replace />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/onboarding/interests" element={<OnboardingInterestsPage />} />
            <Route path="/host/signup" element={<Navigate to="/host-onboarding" replace />} />
            <Route path="/host/:id" element={<HostProfilePage />} />
            <Route path="/admin/*" element={<Navigate to="/admin2" replace />} />
            <Route path="/notifications" element={<NotificationsPage />} />

            {/* Public routes */}
            <Route path="/about" element={<AboutPage />} />
            <Route path="/founder" element={<FounderPage />} />
            <Route path="/host-waitlist" element={<HostWaitlistPage />} />
            <Route path="/waitlist" element={<WaitlistPage />} />
            <Route path="/email-preferences" element={<EmailPreferencesPage />} />

            {/* Temporary admin setup page - remove after first login */}
            <Route path="/admin-setup" element={<AdminSetupPage />} />
            <Route path="/logout" element={<LogoutPage />} />
            <Route path="/traveler/:id" element={<TravelerProfilePage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/pending-verification" element={<PendingVerificationPage />} />
            <Route path="/account-verified" element={<AccountVerifiedPage />} />
            <Route path="/host-verified" element={<Navigate to="/account-verified" replace />} />
            <Route path="/tree-planting" element={<TreePlantingPage />} />
            <Route path="/tree-planted" element={<TreePlantedPage />} />
            <Route path="/mental-health" element={<MentalHealthPage />} />
            <Route path="/travel-commitment-thank-you" element={<TravelCommitmentThankYouPage />} />
            <Route path="/thank-you" element={<ThankYouPage />} />
            <Route path="/health" element={<HealthPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Host Workspace (Option C Sidebar + MobileNav) */}
          <Route element={<ProtectedRoute allowedRoles={["host", "admin"]} />}>
            <Route element={<HostLayout />}>
              <Route path="/host-dashboard" element={<HostDashboardPage />} />
              <Route path="/host/dashboard" element={<HostDashboardPage />} />
              <Route path="/host/bookings" element={<HostBookingsPage />} />
              <Route path="/host/tours" element={<HostToursPage />} />
              <Route path="/host/journal" element={<HostJournalPage />} />
              <Route path="/host/feed" element={<HostFeedPage />} />
              <Route path="/host/settings" element={<HostSettingsPage />} />
              <Route path="/host/earnings" element={<HostEarningsDashboard />} />
              <Route path="/dashboard/earnings" element={<HostEarningsDashboard />} />
              <Route path="/host/tours/new" element={<NewTourPage />} />
              <Route path="/create-tour" element={<NewTourPage />} />
              <Route path="/host/tours/:id/edit" element={<EditTourPage />} />
            </Route>
          </Route>

          {/* Traveler Workspace (Option C Sidebar + MobileNav) */}
          <Route element={<ProtectedRoute allowedRoles={["traveler", "host", "admin"]} />}>
            <Route path="/host-onboarding" element={<HostOnboardingPage />} />
            <Route element={<TravelerLayout />}>
              <Route path="/saved" element={<SavedPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/tours" element={<ToursPage />} />
              <Route path="/financials" element={<FinancialsPage />} />
              <Route path="/my-tours" element={<MyToursPage />} />
              <Route path="/bookings" element={<Navigate to="/my-tours" replace />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/journal/create" element={<JournalCreatePage />} />
              <Route path="/journal/:id" element={<JournalReaderPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/follow-requests" element={<FollowRequestsPage />} />
            </Route>
            {/* Shared Routes (Render HostLayout for Hosts, TravelerLayout for Travelers) */}
            <Route element={<RoleAwareLayout />}>
              <Route path="/feed" element={<FeedPage />} />
              <Route path="/feed/post/:postId" element={<FeedPage />} />
              <Route path="/profile" element={<Navigate to="/settings" replace />} />
              <Route path="/settings" element={<RoleAwareSettings />} />
              <Route path="/profile/edit" element={<RoleAwareSettings />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/messages/:conversationId" element={<MessagesPage />} />
            </Route>
          </Route>

          {/* Admin v2 Dashboard (Standalone Layout) */}
          <Route path="/admin2" element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route element={<Admin2Layout />}>
              <Route index element={<Admin2Overview />} />
              <Route path="users" element={<Admin2Users />} />
              <Route path="tours" element={<Admin2Tours />} />
              <Route path="bookings" element={<Admin2Bookings />} />
              <Route path="waitlist" element={<Admin2Waitlist />} />
              <Route path="verifications" element={<Admin2Verifications />} />
              <Route path="newsletter" element={<Admin2Newsletter />} />
              <Route path="settings" element={<Admin2Settings />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
      <Suspense fallback={null}>
        <CookieBanner />
      </Suspense>
      <Analytics />
      <SpeedInsights />
    </ThemeProvider>
  )
}
