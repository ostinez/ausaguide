import { useState, useRef, useCallback, useEffect } from "react"
import { Link } from "react-router-dom"
import { useUser } from "@/hooks/useUser"
import {
  ArrowRight,
  ShieldCheck,
  Video,
  DollarSign,
  Users,
  Compass,
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Umbrella,
  Droplets,
  Heart,
  CreditCard,
  Mountain,
  LayoutDashboard,
} from "lucide-react"
import "./image-stream-hero.css"

export interface ScenarioPair {
  id: string
  category: "mountain" | "beach" | "safari" | "waterfall" | "pets" | "pricing"
  categoryLabel: string
  icon: React.ComponentType<{ className?: string }>
  trap: {
    title: string
    scenario: string
    image: string
    location: string
    problem: string
    badge: string
    details: string[]
  }
  smart: {
    title: string
    scenario: string
    image: string
    location: string
    solution: string
    badge: string
    details: string[]
  }
}

export const SCENARIO_PAIRS: ScenarioPair[] = [
  {
    id: "mountain",
    category: "mountain",
    categoryLabel: "Mountain & Weather",
    icon: Mountain,
    trap: {
      title: "Zero-Visibility Rain & Fog Trap",
      scenario: "Unchecked Monsoon Weather",
      image: "/images/hero/option_c_foggy.jpg",
      location: "Mount Kenya Alpine Tarn · Freezing Monsoon Fog Trap",
      problem: "Hiker booked without local weather verification. The entire peak was swallowed in freezing torrential rain, zero visibility, and impenetrable fog.",
      badge: "Fogged Out & Ruined",
      details: [
        "Unverified forecast missed high-altitude localized monsoon",
        "Impassable knee-deep mud ruts trapped transport vehicles",
        "0% visibility with freezing rain ruining the entire trek",
        "No live local host to advise postponing to the clear window",
      ],
    },
    smart: {
      title: "Crystal-Clear Golden Sunrise Summit",
      scenario: "Scouted Local Weather Window",
      image: "/images/hero/option_c_sunrise.jpg",
      location: "Mount Kenya Alpine Tarn · Crystal Sunrise Clarity",
      solution: "Local verified reconnaissance confirmed crystal-clear skies, dry alpine trails, and radiant golden sunrise illumination.",
      badge: "Scouted Sunrise Clarity",
      details: [
        "Verified summit visibility & dry ridge conditions by resident alpine scout",
        "Breathtaking 360° views of Batian & Nelion peaks in golden sunlight",
        "Optimal morning departure scheduled according to micro-climate patterns",
        "100% confidence before spending thousands on summit permits and gear",
      ],
    },
  },
  {
    id: "beach",
    category: "beach",
    categoryLabel: "Beach & Coast",
    icon: Umbrella,
    trap: {
      title: "Overcrowded Tourist Trap Beach",
      scenario: "Commercial Noise & Trash",
      image: "/images/corridor/trap_beach.jpg",
      location: "Commercial Strip, Mombasa Coast",
      problem: "Packed shoulder-to-shoulder with aggressive touts, littered sand, and overpriced staged beach stalls.",
      badge: "Overrun & Noisy",
      details: [
        "Unfiltered marketing photos hid the massive overcrowding",
        "Persistent touts and aggressive vendors every 2 minutes",
        "Littered sand with zero quiet relaxation space",
        "Wasted full vacation day and heavy transport costs",
      ],
    },
    smart: {
      title: "Private Secluded Watamu Cove",
      scenario: "Live-Verified Hidden Paradise",
      image: "/images/corridor/smart_beach.jpg",
      location: "Watamu Marine Sanctuary, Kenya",
      solution: "Discovered via live host video scouting. Pristine turquoise waters, quiet sands, and an authentic dhow sailboat.",
      badge: "Verified Secluded",
      details: [
        "Verified uncrowded via live host video stream",
        "Direct connection with authentic local dhow captains",
        "100% crystal turquoise water and clean coral sands",
        "Zero vendor harassment and total peace of mind",
      ],
    },
  },
  {
    id: "safari",
    category: "safari",
    categoryLabel: "Wildlife Safari",
    icon: Compass,
    trap: {
      title: "Failed Safari Van Breakdown",
      scenario: "Unvetted Budget Safari Trap",
      image: "/images/corridor/trap_safari_breakdown.jpg",
      location: "Maasai Mara Hinterland Dirt Road",
      problem: "Budget operator used a dilapidated minivan that overheated and broke down in the mud with no backup support.",
      badge: "Stranded 5+ Hours",
      details: [
        "Fake online reviews hid poorly maintained vehicles",
        "Stranded in the midday heat with no cell reception",
        "Missed the annual wildebeest river crossing",
        "Unlicensed operator refused to issue a refund",
      ],
    },
    smart: {
      title: "Reliable Certified 4x4 Safari Cruiser",
      scenario: "Certified Local Maasai Guide",
      image: "/images/corridor/smart_safari_guide.jpg",
      location: "Maasai Mara National Reserve, Kenya",
      solution: "Vetted 4x4 Land Cruiser with an experienced certified local guide tracking animal movements in real time.",
      badge: "Vetted & Certified",
      details: [
        "Custom heavy-duty 4x4 with open safari roof",
        "Licensed Maasai naturalist guide with 10+ years experience",
        "Live radio coordination for rare big cat sightings",
        "Ausaguide trip guarantee & breakdown replacement coverage",
      ],
    },
  },
  {
    id: "waterfall",
    category: "waterfall",
    categoryLabel: "Highland Waterfalls",
    icon: Droplets,
    trap: {
      title: "Misleading 'Hidden Falls' Trickle",
      scenario: "Bait-and-Switch Fake Photos",
      image: "/images/corridor/trap_waterfall.jpg",
      location: "Dry Highway Roadside, Rural Kenya",
      problem: "Advertised as a secluded tropical paradise, but was actually a dirty roadside runoff trickle behind a rusty fence.",
      badge: "Bait & Switch",
      details: [
        "Stock photos from 10 years ago used in marketing",
        "Located right next to a noisy, dusty highway",
        "Paid entry fee to an unauthorized roadside tout",
        "Disappointing dry season trickle with muddy puddle",
      ],
    },
    smart: {
      title: "Breathtaking Aberdare Forest Falls",
      scenario: "Exact Reconnaissance Delivered",
      image: "/images/corridor/smart_waterfall.jpg",
      location: "Aberdare Rainforest Canopy, Kenya",
      solution: "Live video reconnaissance verified the real current water flow and trail condition before paying a cent.",
      badge: "Live Recon Verified",
      details: [
        "Current water volume verified 24 hours in advance",
        "Guided rainforest trek along pristine moss-covered paths",
        "Magnificent cascading emerald pool swimming experience",
        "Accurate difficulty rating & genuine local insights",
      ],
    },
  },
  {
    id: "pets",
    category: "pets",
    categoryLabel: "Pet-Friendly Stay",
    icon: Heart,
    trap: {
      title: "Turned Away at Lodge Gate",
      scenario: "False 'Pet-Friendly' Listing",
      image: "/images/corridor/trap_no_pets.jpg",
      location: "Mara River Safari Lodge Entrance Gate",
      problem: "Website claimed 'pets welcome', but armed gate security strictly denied entry due to outdated online rules.",
      badge: "Entry Denied",
      details: [
        "Misleading portal filter with unverified pet rules",
        "Forced to pay an emergency boarding fee 40km away",
        "Vacation ruined before check-in even began",
        "Non-refundable upfront payment lost completely",
      ],
    },
    smart: {
      title: "Warmly Welcomed at Eco-Lodge",
      scenario: "Host-Confirmed Pet Policy",
      image: "/images/corridor/smart_pet_friendly.jpg",
      location: "Eco-Lodge Veranda, Great Rift Valley",
      solution: "Local host double-checked pet amenities, designated dog trails, and fresh water bowls directly with the lodge.",
      badge: "Host-Confirmed",
      details: [
        "Host directly contacted lodge manager before confirmation",
        "Dedicated pet-friendly terrace with fresh water bowl",
        "Safe walking trails mapped away from wildlife zones",
        "Zero awkward surprises at check-in gate",
      ],
    },
  },
  {
    id: "pricing",
    category: "pricing",
    categoryLabel: "Pricing & Flexibility",
    icon: CreditCard,
    trap: {
      title: "Surprise Cash Fees Argument",
      scenario: "Hidden Charges & Shady Operators",
      image: "/images/corridor/trap_extra_fees.jpg",
      location: "Roadside Booking Office, Kenya",
      problem: "Shady operator demanded 40% extra cash at the curb for 'fuel surcharges' and 'park entrance' not included in base fare.",
      badge: "+40% Surprise Fees",
      details: [
        "Hidden terms buried in fine print at checkout",
        "Aggressive curb extortion right before departure",
        "No digital paper trail or dispute mechanism",
        "Stressful argument ruined travel group mood",
      ],
    },
    smart: {
      title: "100% Transparent Zero-Fee Flexibility",
      scenario: "Transparent Direct Pricing",
      image: "/images/corridor/smart_flex_booking.jpg",
      location: "Fair Travel Kenya Cafe, Naivasha",
      solution: "All-inclusive pricing with digital Escrow via IntaSend. Free date switches and seamless itinerary tweaks.",
      badge: "Zero Hidden Fees",
      details: [
        "100% all-inclusive pricing with complete breakdown",
        "Funds held securely in escrow until tour completes",
        "Free date modifications up to 24 hours prior",
        "Direct in-app messaging with your verified guide",
      ],
    },
  },
]

export function ImageStreamHero() {
  const { user, role } = useUser()
  const [activeScenarioIndex, setActiveScenarioIndex] = useState<number>(0)
  const [sliderPosition, setSliderPosition] = useState<number>(50)
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [showDetails, setShowDetails] = useState<boolean>(false)

  const isAuthenticated = Boolean(user?.id || localStorage.getItem("user_id"))
  const resolvedRole = role || localStorage.getItem("user_role")
  const dashboardRoute =
    resolvedRole === "host"
      ? "/host/dashboard"
      : resolvedRole === "admin"
      ? "/admin2"
      : "/dashboard"

  const sliderRef = useRef<HTMLDivElement>(null)
  const currentScenario = SCENARIO_PAIRS[activeScenarioIndex]

  // Preload all 6 scenario image pairs in browser cache immediately on mount for 0ms latency
  useEffect(() => {
    SCENARIO_PAIRS.forEach((scenario) => {
      const img1 = new Image()
      img1.src = scenario.smart.image
      const img2 = new Image()
      img2.src = scenario.trap.image
    })
  }, [])

  // Handle Drag / Pointer Movement on the Before-After Slider
  const handleMove = useCallback((clientX: number) => {
    if (!sliderRef.current) return
    const rect = sliderRef.current.getBoundingClientRect()
    const x = clientX - rect.left
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100))
    setSliderPosition(percent)
  }, [])

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!isDragging) return
      handleMove(e.touches[0].clientX)
    },
    [isDragging, handleMove]
  )

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return
      handleMove(e.clientX)
    },
    [isDragging, handleMove]
  )

  const handlePointerUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove)
      window.addEventListener("mouseup", handlePointerUp)
      window.addEventListener("touchmove", handleTouchMove)
      window.addEventListener("touchend", handlePointerUp)
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove)
      window.removeEventListener("mouseup", handlePointerUp)
      window.removeEventListener("touchmove", handleTouchMove)
      window.removeEventListener("touchend", handlePointerUp)
    }
  }, [isDragging, handleMouseMove, handlePointerUp, handleTouchMove])

  const nextScenario = () => {
    setActiveScenarioIndex((prev) => (prev + 1) % SCENARIO_PAIRS.length)
  }

  const prevScenario = () => {
    setActiveScenarioIndex((prev) => (prev - 1 + SCENARIO_PAIRS.length) % SCENARIO_PAIRS.length)
  }

  return (
    <section className="relative overflow-hidden w-full bg-[#FAF9F6] text-slate-900 py-6 sm:py-10 px-3 sm:px-6 lg:px-8 border-b border-slate-200/80">
      <div className="relative z-10 max-w-6xl mx-auto space-y-6">
        {/* ── 1. Balanced Widescreen Hero Canvas ── */}
        <div className="bg-white overflow-hidden rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div
            ref={sliderRef}
            className="hero-widescreen-container relative w-full cursor-ew-resize select-none overflow-hidden"
            onMouseDown={(e) => {
              setIsDragging(true)
              handleMove(e.clientX)
            }}
            onTouchStart={(e) => {
              setIsDragging(true)
              handleMove(e.touches[0].clientX)
            }}
          >
            {/* ── All Scenario Layers Pre-Rendered for Instant 0ms Full-Speed Switching ── */}
            {SCENARIO_PAIRS.map((scenario, idx) => {
              const isActive = activeScenarioIndex === idx
              return (
                <div
                  key={scenario.id}
                  className={`absolute inset-0 w-full h-full ${
                    isActive ? "opacity-100 z-10 pointer-events-auto" : "opacity-0 z-0 pointer-events-none"
                  }`}
                  style={{ willChange: "opacity" }}
                >
                  {/* Right Layer: Scouted Reality */}
                  <img
                    src={scenario.smart.image}
                    alt={scenario.smart.title}
                    className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
                    loading="eager"
                    fetchPriority={isActive ? "high" : "auto"}
                    decoding="async"
                  />

                  {/* Left Layer: Bad Cold Weather / Trap (Clipped via clipPath) */}
                  <div
                    className="absolute inset-0 w-full h-full pointer-events-none z-15 overflow-hidden"
                    style={{ clipPath: `polygon(0 0, ${sliderPosition}% 0, ${sliderPosition}% 100%, 0 100%)` }}
                  >
                    <img
                      src={scenario.trap.image}
                      alt={scenario.trap.title}
                      className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
                      loading="eager"
                      fetchPriority={isActive ? "high" : "auto"}
                      decoding="async"
                    />
                  </div>
                </div>
              )
            })}

            {/* Top Right Icon Badge (Scouted Reality) */}
            <div 
              className="absolute top-3 right-3 sm:top-4 sm:right-5 z-25 pointer-events-none" 
              title={`Scouted: ${currentScenario.smart.badge}`}
            >
              <div className="flex size-8 sm:size-9 items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-emerald-400/50 text-emerald-300 shadow-lg shadow-black/40 transition-transform duration-200">
                <Check className="size-4 text-emerald-300 stroke-[3]" />
              </div>
            </div>

            {/* Top Left Icon Badge (Trap / Risk) */}
            <div 
              className="absolute top-3 left-3 sm:top-4 sm:left-5 z-25 pointer-events-none" 
              title={`Trap: ${currentScenario.trap.badge}`}
            >
              <div className="flex size-8 sm:size-9 items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-red-500/50 text-red-400 shadow-lg shadow-black/40 transition-transform duration-200">
                <AlertTriangle className="size-4 text-red-400" />
              </div>
            </div>

            {/* ── Center Metallic Slider Handle ── */}
            <div className="slider-handle-line" style={{ left: `${sliderPosition}%` }}>
              <div className="slider-handle-button" aria-label="Drag to compare before and after">
                <div className="flex items-center gap-0.5">
                  <ChevronLeft className="size-3.5 text-slate-800 stroke-[3]" />
                  <ChevronRight className="size-3.5 text-slate-800 stroke-[3]" />
                </div>
              </div>
            </div>
          </div>

          {/* Optional Story Intel Drawer */}
          {showDetails && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 sm:p-6 bg-[#FAF9F6] border-t border-slate-200/80 animate-in fade-in duration-200">
              <div className="p-4 rounded-2xl bg-white border border-red-200 space-y-2">
                <p className="text-xs font-bold text-red-600 uppercase tracking-wider">The Weather Disappointment:</p>
                <p className="text-xs text-slate-700 leading-relaxed">{currentScenario.trap.problem}</p>
                <ul className="space-y-1 pt-1">
                  {currentScenario.trap.details.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                      <AlertTriangle className="size-3 text-red-500 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-[#0D6F73]/25 space-y-2">
                <p className="text-xs font-bold text-[#0D6F73] uppercase tracking-wider">The Scouted Local Reality:</p>
                <p className="text-xs text-slate-900 leading-relaxed">{currentScenario.smart.solution}</p>
                <ul className="space-y-1 pt-1">
                  {currentScenario.smart.details.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                      <Check className="size-3 text-[#0D6F73] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Scenario Carousel Switcher & Intel Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 sm:p-4 bg-white border-t border-slate-200/80">
            {/* Category Switcher Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none flex-nowrap shrink">
              {SCENARIO_PAIRS.map((item, idx) => {
                const active = activeScenarioIndex === idx
                const TabIcon = item.icon
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveScenarioIndex(idx)}
                    className={`flex items-center gap-1.5 min-h-[48px] px-4 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 active:scale-95 ${
                      active
                        ? "bg-[#0D6F73] text-white border border-[#0D6F73]"
                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <TabIcon className="size-3.5" />
                    <span>{item.categoryLabel}</span>
                  </button>
                )
              })}
            </div>

            {/* Action Buttons: View Intel & Navigation */}
            <div className="flex items-center gap-2 ml-auto shrink-0">
              <button
                onClick={() => setShowDetails(!showDetails)}
                className={`flex items-center gap-1.5 min-h-[48px] px-4 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 active:scale-95 border ${
                  showDetails
                    ? "bg-[#0D6F73] text-white border-[#0D6F73]"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
                aria-expanded={showDetails}
                aria-label={showDetails ? "Hide Intel Details" : "View Intel Details"}
              >
                <Info className={showDetails ? "size-3.5 text-white" : "size-3.5 text-[#0D6F73]"} />
                <span>{showDetails ? "Hide Intel" : "View Intel"}</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  onClick={prevScenario}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer active:scale-95"
                  title="Previous Scenario"
                  aria-label="Previous Scenario"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  onClick={nextScenario}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer active:scale-95"
                  title="Next Scenario"
                  aria-label="Next Scenario"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Primary Call to Action Bar ── */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 sm:p-8 text-center space-y-4">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight font-headline max-w-2xl mx-auto">
            See the world live before you go.{" "}
            <span className="block mt-1 text-[#0D6F73]">
              Travel authentically, anywhere.
            </span>
          </h1>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl mx-auto">
            Connect live with vetted local hosts who scout, verify, and guide your journey—before you spend a cent. Launching first in Kenya.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1 max-w-md mx-auto">
            {isAuthenticated ? (
              <Link
                to={dashboardRoute}
                className="w-full sm:w-auto px-7 bg-[#0D6F73] hover:bg-[#095457] text-white font-bold rounded-full text-sm flex items-center justify-center gap-2 cursor-pointer min-h-[48px] transition-colors"
              >
                <LayoutDashboard className="size-4" />
                <span>Go to Dashboard</span>
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <Link
                to="/waitlist"
                className="w-full sm:w-auto px-8 bg-[#0D6F73] hover:bg-[#095457] text-white font-bold rounded-full text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer min-h-[48px] transition-colors"
              >
                <span>Join the Waitlist</span>
                <ArrowRight className="size-4 stroke-[2.5]" />
              </Link>
            )}
            <Link
              to="/tours"
              className="w-full sm:w-auto px-7 bg-[#F4A261] hover:bg-[#e78f48] text-slate-950 font-bold rounded-full text-sm flex items-center justify-center gap-2 cursor-pointer min-h-[48px] transition-colors"
            >
              <Compass className="size-4" />
              <span>Explore Live Tours</span>
            </Link>
          </div>
        </div>

        {/* ── Trust Badges Row ── */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-4 sm:p-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 text-center">
            {[
              { icon: ShieldCheck, label: "Vetted Local Guides", desc: "100% background checked" },
              { icon: Video, label: "Live Video Recon", desc: "See it real-time before paying" },
              { icon: DollarSign, label: "Zero Hidden Fees", desc: "Transparent escrow pricing" },
              { icon: Users, label: "Community Protected", desc: "Safe verified local tours" },
            ].map((badge, idx) => {
              const Icon = badge.icon
              return (
                <div key={idx} className="flex flex-col items-center justify-center gap-1 p-2">
                  <div className="p-2.5 rounded-2xl bg-[#0D6F73]/10 text-[#0D6F73]">
                    <Icon className="size-4 sm:size-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-900 mt-0.5">{badge.label}</span>
                  <span className="text-[11px] text-slate-600">{badge.desc}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export default ImageStreamHero

