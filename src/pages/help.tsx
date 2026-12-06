import { useState } from "react"
import {
  Search,
  Rocket,
  CreditCard,
  ShieldCheck,
  Home,
  ChevronDown,
  Smartphone,
  Play,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface GuideItem {
  title: string
  steps: string
}

interface HelpCategory {
  id: string
  title: string
  desc: string
  icon: React.ElementType
  accent: boolean
  guides: GuideItem[]
}

const CATEGORIES: HelpCategory[] = [
  {
    id: "getting-started",
    title: "Getting Started",
    desc: "Account setup, profiles, and live tour previews.",
    icon: Rocket,
    accent: false,
    guides: [
      {
        title: "How to complete your profile",
        steps:
          'Go to Settings -> Profile. Upload a photo, write a bio, and set your location.',
      },
      {
        title: "How to book your first tour",
        steps:
          'Go to Explore, find a tour, and click "Book Tour". Follow the M-Pesa prompt on your phone.',
      },
      {
        title: "How to become a Host",
        steps:
          'Go to Settings -> Click "Become a Host". Wait for Admin approval, then complete the 3-step Host Onboarding.',
      },
    ],
  },
  {
    id: "booking-payments",
    title: "Booking & Payments",
    desc: "M-Pesa, card payments, refunds, and receipts.",
    icon: CreditCard,
    accent: false,
    guides: [
      {
        title: "How M-Pesa payments work",
        steps:
          "When you book, you'll receive an M-Pesa STK Push on your phone. Enter your PIN to confirm.",
      },
      {
        title: "How refunds work",
        steps:
          'If a host cancels, the money is automatically refunded to your M-Pesa. If you cancel, check the tour\'s "Cancellation Policy" (usually free up to 24 hours before).',
      },
      {
        title: "Why am I not seeing my booking?",
        steps:
          'Refresh the page or check the "My Tours" tab. If it\'s still missing, check your M-Pesa messages to confirm the payment went through.',
      },
    ],
  },
  {
    id: "safety-verification",
    title: "Safety & Verification",
    desc: "Verified local guides, TRA licenses, and live checks.",
    icon: ShieldCheck,
    accent: false,
    guides: [
      {
        title: "How hosts are verified",
        steps:
          'We manually review host IDs, TRA licenses, and conduct background checks before granting the "Verified" badge.',
      },
      {
        title: "What is the SOS button?",
        steps:
          "Inside the Chat/Live Video room, there is a red SOS button. If you feel unsafe, tap it. Our team will be alerted. Please attach a screenshot or recording of the incident.",
      },
      {
        title: "How to spot a scam",
        steps:
          "Never send money outside of AusaGuide. Hosts who ask for direct M-Pesa transfers are violating our terms.",
      },
    ],
  },
  {
    id: "hosting",
    title: "Hosting",
    desc: "Creating tours, payouts, and host guidelines.",
    icon: Home,
    accent: true,
    guides: [
      {
        title: "How to create a tour",
        steps:
          'Go to Host Dashboard -> Click "Create Tour". Fill in the 3 steps (Cover, Details, Price). Your tour will go live immediately.',
      },
      {
        title: "When do I get paid?",
        steps:
          'After the tour is completed, you (the Host) click "Complete Tour" in the Chat. The Traveler confirms, and 80% of the funds are sent to your M-Pesa within minutes.',
      },
      {
        title: "What is the Cost Calculator?",
        steps:
          "Use it to calculate your profit margin before creating a tour. Input your transport, data, and park fees to ensure you are making a profit.",
      },
    ],
  },
]

const FAQS = [
  {
    q: "How do live virtual tour previews work before I book?",
    a: "You can book a quick live video session with a verified local host to inspect destinations, ask questions in real time, and verify conditions before committing to an in-person trip.",
  },
  {
    q: "When can I message a host directly?",
    a: "For community safety, direct messaging unlocks automatically once you have a booking record with that host.",
  },
  {
    q: "How do I become a verified host on AusaGuide?",
    a: 'Go to Settings and click "Become a Host" to submit your request for Admin approval, then complete the 3-step Host Onboarding.',
  },
]

export default function HelpPage() {
  const [search, setSearch] = useState("")
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>("getting-started")

  const filteredFaqs = FAQS.filter(
    (item) =>
      item.q.toLowerCase().includes(search.toLowerCase()) ||
      item.a.toLowerCase().includes(search.toLowerCase())
  )

  const selectedCategory = CATEGORIES.find((c) => c.id === activeCategoryId) ?? null

  return (
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-8 pb-16">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          How can we help you?
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Search our knowledge base or click a topic below for step-by-step guides.
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-xl">
        <Search className="size-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search help articles..."
          className="w-full rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-11 pr-5 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0D6F73]/30"
        />
      </div>

      {/* Clickable Category Cards + Expanded Guide Panel */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon
            const isSelected = activeCategoryId === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setActiveCategoryId((prev) => (prev === cat.id ? null : cat.id))
                }
                aria-expanded={isSelected}
                className={cn(
                  "text-left rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white dark:bg-slate-900 border transition-all duration-200 space-y-2 cursor-pointer hover:-translate-y-1",
                  isSelected
                    ? "border-[#0D6F73] ring-2 ring-[#0D6F73]/20"
                    : "border-slate-200/80 dark:border-slate-800"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={
                      cat.accent
                        ? "size-10 rounded-2xl bg-[#F4A261]/20 text-[#d97d34] dark:text-[#F4A261] flex items-center justify-center"
                        : "size-10 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center"
                    }
                  >
                    <Icon className="size-5" />
                  </div>
                  <ChevronDown
                    className={cn(
                      "size-4 text-slate-400 transition-transform duration-200",
                      isSelected && "rotate-180 text-[#0D6F73] dark:text-teal-400"
                    )}
                  />
                </div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {cat.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{cat.desc}</p>
              </button>
            )
          })}
        </div>

        {/* Expanded Category Guides */}
        {selectedCategory && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-6 mt-2 border border-slate-200 dark:border-slate-800 space-y-3 animate-in fade-in duration-150">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {selectedCategory.title} — Step-by-Step Guides
              </h3>
              <button
                type="button"
                onClick={() => setActiveCategoryId(null)}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-2.5">
              {selectedCategory.guides.map((guide, idx) => (
                <details
                  key={guide.title}
                  open={idx === 0}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/60 p-4"
                >
                  <summary className="cursor-pointer font-bold text-sm text-slate-900 dark:text-white list-none flex items-center justify-between gap-3">
                    <span>{guide.title}</span>
                    <ChevronDown className="size-4 text-slate-400 shrink-0" />
                  </summary>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {guide.steps}
                  </p>
                </details>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Popular Questions Accordion */}
      <div className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white mb-2">
          Popular Questions
        </h2>

        {filteredFaqs.map((faq, idx) => (
          <details
            key={faq.q}
            open={idx === 0}
            className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-800/70 p-4"
          >
            <summary className="cursor-pointer font-bold text-sm text-slate-900 dark:text-white list-none flex items-center justify-between gap-3">
              <span>{faq.q}</span>
              <ChevronDown className="size-4 text-slate-400 shrink-0" />
            </summary>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{faq.a}</p>
          </details>
        ))}
      </div>

      {/* Dark Bottom CTA */}
      <div className="rounded-3xl p-8 bg-slate-950 dark:bg-slate-900 border border-transparent dark:border-slate-800 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h3 className="text-xl font-black tracking-tight">Get the AusaGuide App</h3>
          <p className="text-xs text-slate-300 dark:text-slate-400 mt-1">
            Explore live tours, chat with hosts, and access your tickets anywhere.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="rounded-2xl bg-white text-slate-950 px-5 py-2.5 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Smartphone className="size-4" />
            App Store
          </button>
          <button
            type="button"
            className="rounded-2xl bg-white/10 border border-white/20 text-white px-5 py-2.5 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Play className="size-4" />
            Google Play
          </button>
        </div>
      </div>
    </div>
  )
}
