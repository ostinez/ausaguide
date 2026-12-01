import { useState, useEffect } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useUser } from "@/hooks/useUser"
import { HeroSection } from "@/components/landing/HeroSection"
import { UrgentMatchModal } from "@/components/ui/UrgentMatchModal"
import { ToursPreview } from "@/components/landing/tours-preview"
import { DiscoverToursStack } from "@/components/landing/discover-tours-stack"
import { ImpactPreview } from "@/components/landing/impact-preview"
import { CTASection } from "@/components/landing/cta-section"
import { TikTokWidget } from "@/components/home/TikTokWidget"
import { useSEO } from "@/hooks/useSEO"
import { JsonLd } from "@/components/seo/JsonLd"
import ProfileCard from "@/components/ui/ProfileCard"
import founderPhoto from "../assets/images/founder/austin-mbote.webp"
import { ArrowRight } from "lucide-react"

export default function Home() {
  const navigate = useNavigate()
  const { role, loading: userLoading } = useUser()
  const [urgentMatchOpen, setUrgentMatchOpen] = useState(false)

  // Redirect hosts and admins directly to their dedicated workspaces
  useEffect(() => {
    if (!userLoading && role) {
      if (role === "host") {
        navigate("/host/dashboard", { replace: true })
      } else if (role === "admin") {
        navigate("/admin2", { replace: true })
      }
    }
  }, [role, userLoading, navigate])

  useSEO({
    title: "See the world live before you go. | Ausaguide",
    description:
      "Ausaguide is a live-video marketplace connecting travelers with local hosts globally. See the real destination live before you book. Launching first in Nairobi, Kenya.",
    keywords: "live video tours, global travel, local guides, authentic travel, Kenya, Nairobi tours, try before you fly",
    url: "https://ausaguide.com",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "Ausaguide",
      "url": "https://ausaguide.com",
      "image": "https://ausaguide.com/og-image.png",
      "thumbnailUrl": "https://ausaguide.com/logo-mark.png",
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://ausaguide.com/tours?search={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    }
  })

  return (
    <div className="relative overflow-hidden min-h-screen pb-24 md:pb-0">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TravelAgency",
          "name": "Ausaguide",
          "url": "https://ausaguide.com",
          "logo": "https://ausaguide.com/logo-mark.png",
          "description": "See destinations live before you book. Connect with real locals in Kenya for unfiltered virtual tours.",
          "image": "https://ausaguide.com/og-image.png",
          "address": {
            "@type": "PostalAddress",
            "addressCountry": "KE"
          }
        }}
      />
      <div id="hero" className="w-full bg-transparent">
        <HeroSection />
      </div>

      <section className="w-full py-10 px-4 border-b border-[#235E5D]/30 relative overflow-hidden bg-gradient-to-b from-transparent via-[#0D6F73]/5 to-transparent">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6 p-5 sm:p-8 rounded-3xl border border-[#235E5D]/40 bg-card/40 backdrop-blur-md shadow-xl">
          <div className="space-y-2 text-center sm:text-left">
            <span className="text-[11px] font-bold uppercase tracking-widest text-primary px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
              Interactive Guide
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
              Curious how Ausaguide works?
            </h2>
            <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
              Explore how travelers experience Kenya live before booking, and how vetted local guides share their world.
            </p>
          </div>
          <Link
            to="/how-it-works"
            className="w-full sm:w-auto min-h-[48px] rounded-full px-8 py-3.5 bg-gradient-to-r from-[#0D6F73] to-teal-500 hover:from-[#095255] hover:to-teal-600 text-white font-bold text-sm shadow-lg shadow-[#0D6F73]/20 flex items-center justify-center gap-2 shrink-0 transition-all hover:scale-[1.02]"
          >
            <span>See How It Works</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* Action Selector Section */}
      <section className="bg-transparent py-20 px-6 relative overflow-hidden flex flex-col items-center border-b border-[#235E5D]/40">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-[#317978]/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="relative z-10 w-full max-w-4xl mx-auto space-y-10">
          <div className="text-center space-y-3">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">What are you looking for?</h2>
            <p className="text-sm text-[#599D9C] max-w-md mx-auto leading-relaxed">
              Explore planned local journeys or match instantly with an active guide nearby.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            {/* Waitlist Early Access Card */}
            <Link 
              to="/waitlist" 
              className="group relative rounded-2xl p-6 sm:p-8 tactile-glow-card flex flex-col justify-between min-h-[11rem] cursor-pointer border border-[#E07A5F]/30 hover:border-[#E07A5F]/60"
            >
              <div className="space-y-2">
                <h3 className="text-lg sm:text-xl font-bold text-white group-hover:text-[#FDFBF7] transition-colors flex flex-wrap items-center justify-between gap-2">
                  <span>Early Access Waitlist</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E07A5F]/20 text-[#E07A5F] border border-[#E07A5F]/30 shrink-0">Launching in Nairobi</span>
                </h3>
                <p className="text-xs text-[#599D9C] leading-relaxed">
                  Payments paused for compliance. Join the early access waitlist for priority access and founder perks.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#E07A5F] group-hover:underline">
                <span>Join the Waitlist</span>
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>

            {/* Find a Host Card */}
            <button 
              type="button"
              onClick={() => setUrgentMatchOpen(true)}
              className="group relative rounded-2xl p-6 sm:p-8 tactile-glow-card flex flex-col justify-between min-h-[11rem] cursor-pointer text-left w-full"
            >
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white group-hover:text-[#B7E6E5] transition-colors">Find a Host Now</h3>
                <p className="text-xs text-[#599D9C] leading-relaxed">
                  Connect live and matching with nearby hosts for real-time guidance.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#B7E6E5] group-hover:underline">
                <span>Match Instantly</span>
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          </div>
        </div>
      </section>

      <UrgentMatchModal isOpen={urgentMatchOpen} onClose={() => setUrgentMatchOpen(false)} />

      <div className="defer-render">
        <ToursPreview />
      </div>
      <div className="defer-render">
        <DiscoverToursStack />
      </div>
      <div className="defer-render">
        <ImpactPreview />
      </div>
      <div className="defer-render">
        <TikTokWidget />
      </div>
      <div className="defer-render">
        <CTASection />
      </div>

      {/* Founder Section */}
      <section className="bg-transparent py-20 px-6 border-t border-[#235E5D]/40 relative overflow-hidden flex flex-col items-center">
        {/* Subtle background effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#317978]/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="text-center mb-8 relative z-10">
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">Meet the Founder</h2>
          <p className="text-[#599D9C] mt-2 text-sm sm:text-base font-semibold">Built for connection, powered by people</p>
        </div>
        
        <div className="flex justify-center w-full max-w-sm relative z-10">
          <ProfileCard
            name="Austin M. Mbote"
            title="Founder & Lead Developer"
            status="Building connections"
            contactText="Let's Connect"
            avatarUrl={founderPhoto}
            showUserInfo={true}
            enableTilt={true}
            enableMobileTilt={true}
            behindGlowEnabled={true}
            behindGlowColor="rgba(49, 121, 120, 0.4)"
            innerGradient="linear-gradient(145deg, rgba(24, 73, 72, 0.8), rgba(17, 59, 58, 0.9))"
            onContactClick={() => window.open('https://www.linkedin.com/in/austin-murithi-5343aa402', '_blank')}
            onAvatarClick={() => window.location.href = '/about#founder-story'}
          />
        </div>
      </section>
    </div>
  )
}
