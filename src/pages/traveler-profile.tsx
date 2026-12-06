import { useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import { MapPin, ShieldCheck, Calendar, ArrowLeft, Globe, User, BookOpen, Quote } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { SkeletonProfile } from "@/components/ui/Skeleton"
import { supabase } from "@/lib/supabase"
import { getHostInitials } from "@/lib/tour-utils"
import { formatSocialLink } from "@/lib/utils"
import { DirectMessageButton } from "@/components/common/DirectMessageButton"
import { FollowButton } from "@/components/common/FollowButton"

const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
 <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
 <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
 <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
 </svg>
)

const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (
 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
 <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
 </svg>
)


interface Profile {
 id: string
 full_name: string
 avatar_url: string | null
 role: string
 bio: string | null
 location: string | null
 languages: string[]
 created_at: string
 tiktok?: string | null
 instagram?: string | null
 facebook?: string | null
 reddit?: string | null
}

interface JournalPost {
 id: string
 title: string
 content: string
 description?: string
 location: string | null
 image_urls: string[]
 created_at: string
}

interface Review {
 id: string
 rating: number
 comment: string | null
 created_at: string
 tour?: { title: string }
}

export default function TravelerProfilePage() {
 const { id } = useParams<{ id: string }>()
 const [profile, setProfile] = useState<Profile | null>(null)
 const [journals, setJournals] = useState<JournalPost[]>([])
 const [reviews, setReviews] = useState<Review[]>([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState<string | null>(null)
 const [travelBuddiesCount, setTravelBuddiesCount] = useState(0)

 useEffect(() => {
 if (!id) return

 async function loadData() {
 setLoading(true)
 try {
 // 1. Fetch profile
 const { data: prof, error: profErr } = await supabase
 .from("profiles")
 .select("id, full_name, avatar_url, bio, location, languages, created_at, tiktok, instagram, facebook, reddit")
 .eq("id", id)
 .maybeSingle()

 if (profErr) {
 setError("Traveler profile not found.")
 setLoading(false)
 return
 }
 if (!prof) {
 setError("Traveler profile not found.")
 setLoading(false)
 return
 }
 setProfile(prof as unknown as Profile)

 // 2. Fetch public journal posts
 const { data: jrns, error: jrnErr } = await supabase
 .from("journal_entries")
 .select("id, title, location, description, image_urls, created_at")
 .eq("user_id", id)
 .eq("is_public", true)
 .order("created_at", { ascending: false })

 if (jrnErr) throw jrnErr
 setJournals((jrns ?? []) as unknown as JournalPost[])

 // 3. Fetch reviews written by the traveler (left on tours)
 const { data: revs, error: revErr } = await supabase
 .from("reviews")
 .select(`
 id,
 rating,
 comment,
 created_at,
 tour:tours (
 title
 )
 `)
 .eq("user_id", id)
 .order("created_at", { ascending: false })

 if (revErr) throw revErr
 setReviews((revs ?? []) as unknown as Review[])

 // 4. Fetch Travel Buddies count from follows table
 const { count: buddiesCount } = await supabase
 .from("follows")
 .select("id", { count: "exact", head: true })
 .eq("following_id", id)
 .eq("status", "accepted")
 setTravelBuddiesCount(buddiesCount ?? 0)

 } catch (err) {
 console.error(err)
 setError("Profile not found")
 } finally {
 setLoading(false)
 }
 }

 loadData()
 }, [id])

 if (loading) {
 return <SkeletonProfile />
 }

 if (error || !profile) {
 return (
 <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
 <p className="text-lg font-semibold text-destructive">{error || "Profile not found"}</p>
 <Link to="/dashboard" className="mt-4">
 <Button variant="outline" className="rounded-full">
 <ArrowLeft className="mr-2 size-4" /> Back to Dashboard
 </Button>
 </Link>
 </div>
 )
 }

 const initials = getHostInitials(profile.full_name)

 return (
 <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white pt-20 pb-24 animate-in fade-in duration-300">
 <div className="relative z-10 mx-auto max-w-5xl px-4">
 {/* Back Button */}
 <Link to="/dashboard" className="mb-6 inline-flex">
 <Button variant="ghost" className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-full">
 <ArrowLeft className="mr-2 size-4" /> Back to Dashboard
 </Button>
 </Link>

 <div className="grid grid-cols-1 gap-8 lg:grid-cols-[360px_1fr]">
 {/* Sidebar Info Card (Large Top-Aligned Header Image + Floating Overlay) */}
 <div className="space-y-6">
 <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_12px_36px_rgb(0,0,0,0.08)] overflow-hidden">
 <div className="relative h-[340px] w-full overflow-hidden bg-gradient-to-br from-[#F4A261]/30 to-[#0D6F73]/30">
 {profile.avatar_url ? (
 <img
 src={profile.avatar_url}
 alt={profile.full_name}
 className="h-full w-full object-cover object-top"
 />
 ) : (
 <div className="h-full w-full flex items-center justify-center text-5xl font-black text-slate-700/40 dark:text-white/30">
 {initials}
 </div>
 )}
 <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent dark:from-slate-900 dark:via-slate-900/85 dark:to-transparent" />

 <div className="absolute top-4 left-4">
 <span className="px-3 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white capitalize">
 {profile.role || "Traveler"}
 </span>
 </div>

 <div className="absolute inset-x-0 bottom-0 p-5 space-y-3">
 <div>
 <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
 {profile.full_name}
 </h2>
 {profile.location && (
 <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1 mt-0.5">
 <MapPin className="size-3.5 text-[#0D6F73] dark:text-teal-400" />
 {profile.location}
 </p>
 )}
 </div>

 <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white/90 dark:bg-slate-800/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700 p-2.5 text-center">
 <div>
 <p className="text-sm font-extrabold text-slate-900 dark:text-white">{travelBuddiesCount}</p>
 <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Travel Buddies</p>
 </div>
 <div className="border-x border-slate-200 dark:border-slate-700">
 <p className="text-sm font-extrabold text-slate-900 dark:text-white">{journals.length}</p>
 <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Journals</p>
 </div>
 <div>
 <p className="text-sm font-extrabold text-slate-900 dark:text-white">{reviews.length}</p>
 <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Reviews</p>
 </div>
 </div>

 {id && (
 <div className="flex items-center gap-2">
 <div className="flex-1 [&>button]:w-full [&>button]:min-h-[48px] [&>button]:rounded-full">
 <FollowButton
 targetUserId={id}
 targetUserName={profile.full_name}
 size="default"
 />
 </div>
 <div className="flex-1 [&>button]:w-full [&>button]:min-h-[48px] [&>button]:rounded-full">
 <DirectMessageButton
 hostId={id}
 hostName={profile.full_name}
 label="Message"
 />
 </div>
 </div>
 )}
 </div>
 </div>

 <div className="p-5 space-y-2 border-t border-slate-100 dark:border-slate-800 text-left text-xs text-slate-500 dark:text-slate-400">
 <div className="flex items-center gap-2">
 <Globe className="size-3.5 text-[#0D6F73] dark:text-teal-400 shrink-0" />
 <span>Speaks: {profile.languages.join(", ")}</span>
 </div>
 <div className="flex items-center gap-2">
 <Calendar className="size-3.5 shrink-0" />
 <span>Member since {new Date(profile.created_at).getFullYear()}</span>
 </div>

 {/* Social Links */}
 {(profile.instagram || profile.facebook || profile.tiktok || profile.reddit) && (
 <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border/40 mt-3">
 {profile.instagram && (
 <a
 href={formatSocialLink("instagram", profile.instagram)}
 target="_blank"
 rel="noopener noreferrer"
 className="p-1.5 rounded-full bg-card shadow-modern border border-border hover:border-primary hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
 title="Instagram"
 >
 <InstagramIcon className="size-3.5" />
 </a>
 )}
 {profile.facebook && (
 <a
 href={formatSocialLink("facebook", profile.facebook)}
 target="_blank"
 rel="noopener noreferrer"
 className="p-1.5 rounded-full bg-card shadow-modern border border-border hover:border-primary hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
 title="Facebook"
 >
 <FacebookIcon className="size-3.5" />
 </a>
 )}
 {profile.tiktok && (
 <a
 href={formatSocialLink("tiktok", profile.tiktok)}
 target="_blank"
 rel="noopener noreferrer"
 className="px-2.5 py-1 rounded-full bg-card shadow-modern border border-border hover:border-primary hover:bg-primary/10 text-[10px] font-bold text-muted-foreground hover:text-primary transition-colors font-mono tracking-tighter"
 title="TikTok"
 >
 TikTok
 </a>
 )}
 {profile.reddit && (
 <a
 href={formatSocialLink("reddit", profile.reddit)}
 target="_blank"
 rel="noopener noreferrer"
 className="px-2.5 py-1 rounded-full bg-card shadow-modern border border-border hover:border-primary hover:bg-primary/10 text-[10px] font-bold text-muted-foreground hover:text-primary transition-colors font-mono tracking-tighter"
 title="Reddit"
 >
 Reddit
 </a>
 )}
 </div>
 )}
            </div>
          </div>
        </div>

 {/* Main Profile Tabs Content */}
 <div className="space-y-6">
 {/* Bio Section */}
 <Card className="border-border/60 bg-card shadow-modern ">
 <CardHeader>
 <CardTitle className="flex items-center gap-2 text-base">
 <User className="size-4 text-primary" /> About {profile.full_name.split(" ")[0]}
 </CardTitle>
 </CardHeader>
 <CardContent>
 <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
 {profile.bio || "This traveler hasn't written a bio yet."}
 </p>
 </CardContent>
 </Card>

 {/* Public Journal Entries */}
 <Card className="border-border/60 bg-card shadow-modern ">
 <CardHeader>
 <CardTitle className="flex items-center gap-2 text-base">
 <BookOpen className="size-4 text-primary" /> Travel Journal Posts ({journals.length})
 </CardTitle>
 <CardDescription>Public stories shared by this traveler</CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 {journals.length === 0 ? (
 <p className="text-sm text-muted-foreground italic">No public journal posts yet.</p>
 ) : (
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 {journals.map((post) => (
 <div key={post.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
 <h4 className="font-bold text-foreground text-sm truncate">{post.title}</h4>
 {post.location && (
 <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
 <MapPin className="size-3 text-primary" />
 <span>{post.location}</span>
 </div>
 )}
 <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
 {post.description || post.content}
 </p>
 <div className="text-[10px] text-muted-foreground pt-1">
 {new Date(post.created_at).toLocaleDateString("en-KE")}
 </div>
 </div>
 ))}
 </div>
 )}
 </CardContent>
 </Card>

 {/* Guest Reviews */}
 <Card className="border-border/60 bg-card shadow-modern ">
 <CardHeader>
 <CardTitle className="flex items-center gap-2 text-base">
 <Quote className="size-4 text-teal" /> Reviews Left as a Guest ({reviews.length})
 </CardTitle>
 <CardDescription>Feedback this traveler submitted for hosted experiences</CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 {reviews.length === 0 ? (
 <p className="text-sm text-muted-foreground italic">No reviews submitted yet.</p>
 ) : (
 <div className="space-y-4">
 {reviews.map((review) => (
 <div key={review.id} className="border-b border-border/40 pb-4 last:border-0 last:pb-0">
 <div className="flex items-center justify-between">
 <h4 className="font-bold text-foreground text-xs">
 {review.tour?.title || "Hosted Tour"}
 </h4>
 <div className="flex items-center gap-1 text-xs">
 <ShieldCheck className="size-3 text-[#317978]" />
 <span className="font-semibold">{review.rating}</span>
 </div>
 </div>
 <p className="text-xs text-muted-foreground italic mt-2">
 "{review.comment || "No written review comments"}"
 </p>
 <p className="text-[10px] text-muted-foreground/60 mt-1">
 Reviewed on {new Date(review.created_at).toLocaleDateString("en-KE")}
 </p>
 </div>
 ))}
 </div>
 )}
 </CardContent>
 </Card>
 </div>
 </div>
 </div>
 </div>
 )
}
