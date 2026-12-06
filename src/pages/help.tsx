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

const CATEGORIES = [
  {
    title: "Getting Started",
    desc: "Account setup, profiles, and live tour previews.",
    icon: Rocket,
    accent: false,
  },
  {
    title: "Booking & Payments",
    desc: "M-Pesa, card payments, refunds, and receipts.",
    icon: CreditCard,
    accent: false,
  },
  {
    title: "Safety & Verification",
    desc: "Verified local guides, TRA licenses, and live checks.",
    icon: ShieldCheck,
    accent: false,
  },
  {
    title: "Hosting",
    desc: "Creating tours, payouts, and host guidelines.",
    icon: Home,
    accent: true,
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
    a: "Click \"Become a Host\" in Settings or the sidebar to submit your profile, ID, and optional TRA guide license for review.",
  },
]

export default function HelpPage() {
  const [search, setSearch] = useState("")

  const filteredFaqs = FAQS.filter(
    (item) =>
      item.q.toLowerCase().includes(search.toLowerCase()) ||
      item.a.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="min-h-full bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white space-y-8 pb-16">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          How can we help you?
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Search our knowledge base or browse popular topics.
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

      {/* Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon
          return (
            <div
              key={cat.title}
              className="rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:-translate-y-1 transition-all duration-200 space-y-2"
            >
              <div
                className={
                  cat.accent
                    ? "size-10 rounded-2xl bg-[#F4A261]/20 text-[#d97d34] dark:text-[#F4A261] flex items-center justify-center"
                    : "size-10 rounded-2xl bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400 flex items-center justify-center"
                }
              >
                <Icon className="size-5" />
              </div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">{cat.title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{cat.desc}</p>
            </div>
          )
        })}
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
