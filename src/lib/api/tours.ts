import { supabase } from "@/lib/supabase"
import type { Tour, Profile, TourCategory, TourType } from "@/lib/types"
import type { ProfileRow, TourRow } from "@/lib/database.types"

// Optimized targeted column selection for tour cards & listings
// Avoids transferring heavy unneeded columns while preserving joined host info
export const TOUR_CARD_SELECT = `
  id,
  host_id,
  title,
  short_description,
  price,
  currency,
  duration_hours,
  max_guests,
  location_name,
  latitude,
  longitude,
  category,
  tour_type,
  images,
  is_published,
  rating,
  review_count,
  views,
  physical_price,
  virtual_price,
  created_at,
  host:profiles (
    id,
    full_name,
    avatar_url,
    is_verified,
    verified_guide,
    host_tier,
    host_status,
    trust_score
  )
`

// Safe fallback for tour cards if newly added joined columns (e.g., trust_score)
// are missing in the current database schema
export const TOUR_CARD_SELECT_SAFE = `
  id,
  host_id,
  title,
  short_description,
  price,
  currency,
  duration_hours,
  max_guests,
  location_name,
  latitude,
  longitude,
  category,
  tour_type,
  images,
  is_published,
  rating,
  review_count,
  views,
  physical_price,
  virtual_price,
  created_at,
  host:profiles (
    id,
    full_name,
    avatar_url,
    is_verified,
    verified_guide,
    host_tier
  )
`

// Full select for detail views and administrative editing
export const TOUR_DETAIL_SELECT = `
  *,
  host:profiles (
    id,
    email,
    full_name,
    avatar_url,
    role,
    bio,
    location,
    phone,
    languages,
    host_type,
    is_verified,
    host_tier,
    host_status,
    verified_guide,
    rejected_as_guide,
    license_url,
    license_status,
    trust_score,
    created_at,
    updated_at
  )
`

// Safe fallback for tour detail if optional joined columns do not exist
export const TOUR_DETAIL_SELECT_SAFE = `
  *,
  host:profiles (
    id,
    email,
    full_name,
    avatar_url,
    role,
    bio,
    location,
    phone,
    languages,
    host_type,
    is_verified,
    host_tier,
    host_status,
    verified_guide,
    rejected_as_guide,
    license_url,
    license_status,
    created_at,
    updated_at
  )
`

/**
 * Checks if a Supabase PostgREST error is caused by a missing database column
 * (PostgreSQL error code 42703 or explicit message).
 */
export function isMissingColumnError(error: any): boolean {
  if (!error) return false
  const msg = String(error.message || "").toLowerCase()
  const code = String(error.code || "")
  return code === "42703" || msg.includes("does not exist") || msg.includes("trust_score")
}

export function mapProfile(row?: Partial<ProfileRow> | null): Profile {
  const r = row ?? {}
  const now = new Date().toISOString()
  return {
    id: r.id || "",
    email: r.email || "",
    full_name: r.full_name || "Local Host",
    avatar_url: r.avatar_url || null,
    role: r.role || "host",
    bio: r.bio || "",
    location: r.location || "",
    phone: r.phone || "",
    languages: r.languages ?? [],
    host_type: r.host_type ?? null,
    is_verified: r.is_verified ?? false,
    host_tier: (r as any).host_tier ?? null,
    host_status:
      (r as any).host_status ??
      ((r as any).verified_guide ? "certified_guide" : "local_host"),
    verified_guide: (r as any).verified_guide ?? false,
    rejected_as_guide: (r as any).rejected_as_guide ?? false,
    license_url: (r as any).license_url ?? null,
    license_status: (r as any).license_status ?? null,
    // Graceful fallback: default to 100 if trust_score is missing or null
    trust_score: Number((r as any).trust_score ?? 100),
    created_at: r.created_at ?? now,
    updated_at: r.updated_at ?? now,
  }
}

function normalizeTourType(type?: string): TourType {
  return type === "virtual" ? "virtual" : "in_person"
}

export function mapTour(
  row: Partial<TourRow> & {
    host?: Partial<ProfileRow> | null
  }
): Tour {
  const now = row.created_at ?? new Date().toISOString()
  const hostProfile = row.host

  return {
    id: row.id || "",
    host_id: row.host_id || "",
    title: row.title || "",
    description: row.description || row.short_description || "",
    short_description: row.short_description || "",
    price: Number(row.price ?? 0),
    currency: row.currency || "KES",
    duration_hours: Number(row.duration_hours ?? 1),
    max_guests: row.max_guests ?? 10,
    location_name: row.location_name || "",
    latitude: Number(row.latitude ?? -1.2921),
    longitude: Number(row.longitude ?? 36.8219),
    category: (row.category as TourCategory) || "nature",
    tour_type: normalizeTourType(row.tour_type),
    images: row.images ?? [],
    highlights: row.highlights ?? [],
    is_published: row.is_published ?? true,
    rating: Number(row.rating ?? 5),
    review_count: row.review_count ?? 0,
    availability: (row as any).availability ?? {},
    status: (row as any).status ?? (row.is_published ? "published" : "draft"),
    tags: (row as any).tags ?? [],
    meeting_point: (row as any).meeting_point ?? null,
    guest_requirements: (row as any).guest_requirements ?? null,
    what_to_bring: (row as any).what_to_bring ?? null,
    views: Number((row as any).views ?? 0),
    physical_price: (row as any).physical_price ? Number((row as any).physical_price) : undefined,
    virtual_price: (row as any).virtual_price ? Number((row as any).virtual_price) : undefined,
    created_at: now,
    updated_at: row.updated_at ?? now,
    host: hostProfile ? mapProfile(hostProfile) : undefined,
  }
}

/**
 * Fetch tours with optional pagination (limit/offset) for high performance.
 * Uses targeted column selection and joins host info in a single query.
 */
export interface TourFilterOptions {
  limit?: number
  offset?: number
  search?: string
  category?: string
  location?: string
  minPrice?: number
  maxPrice?: number
}

export async function fetchTours(options?: TourFilterOptions): Promise<Tour[]> {
  const buildQuery = (selectClause: string) => {
    let query = supabase
      .from("tours")
      .select(selectClause)
      .eq("is_published", true)
      .order("created_at", { ascending: false })

    if (options?.search && options.search.trim()) {
      const s = `%${options.search.trim()}%`
      query = query.or(`title.ilike.${s},location_name.ilike.${s},short_description.ilike.${s}`)
    }

    if (options?.category && options.category !== "all") {
      query = query.eq("category", options.category)
    }

    if (options?.location && options.location !== "all") {
      query = query.ilike("location_name", `%${options.location}%`)
    }

    if (options?.minPrice !== undefined) {
      query = query.gte("price", options.minPrice)
    }

    if (options?.maxPrice !== undefined) {
      query = query.lte("price", options.maxPrice)
    }

    if (options?.limit) {
      const from = options.offset || 0
      const to = from + options.limit - 1
      query = query.range(from, to)
    }

    return query
  }

  let data: any = null
  let error: any = null

  const initialRes = await buildQuery(TOUR_CARD_SELECT)
  data = initialRes.data
  error = initialRes.error

  // If a joined column like trust_score is missing in the database schema, gracefully fall back to safe select
  if (error && isMissingColumnError(error)) {
    console.warn("fetchTours: joined column missing from database schema, falling back to safe select:", error.message)
    const fallbackRes = await buildQuery(TOUR_CARD_SELECT_SAFE)
    data = fallbackRes.data
    error = fallbackRes.error
  }

  if (error) throw error
  const mapped: Tour[] = (data ?? []).map((row: any) => mapTour(row))
  return mapped.sort((a: Tour, b: Tour) => Number(b.host?.trust_score ?? 100) - Number(a.host?.trust_score ?? 100))
}

/**
 * Fetch featured tours for the landing page with targeted columns and single join.
 */
export async function fetchFeaturedTours(limit = 6): Promise<Tour[]> {
  let data: any = null
  let error: any = null

  const initialRes = await supabase
    .from("tours")
    .select(TOUR_CARD_SELECT)
    .eq("is_published", true)
    .order("rating", { ascending: false })
    .order("review_count", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit)

  data = initialRes.data
  error = initialRes.error

  if (error && isMissingColumnError(error)) {
    console.warn("fetchFeaturedTours: column missing from schema, retrying with safe select:", error.message)
    const fallbackRes = await supabase
      .from("tours")
      .select(TOUR_CARD_SELECT_SAFE)
      .eq("is_published", true)
      .order("rating", { ascending: false })
      .order("review_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit)
    data = fallbackRes.data
    error = fallbackRes.error
  }

  if (error) throw error
  return (data ?? []).map((row: any) => mapTour(row))
}

export async function fetchTourById(id: string): Promise<Tour | null> {
  let data: any = null
  let error: any = null

  const initialRes = await supabase
    .from("tours")
    .select(TOUR_DETAIL_SELECT)
    .eq("id", id)
    .maybeSingle()

  data = initialRes.data
  error = initialRes.error

  if (error && isMissingColumnError(error)) {
    console.warn("fetchTourById: column missing from schema, retrying with safe select:", error.message)
    const fallbackRes = await supabase
      .from("tours")
      .select(TOUR_DETAIL_SELECT_SAFE)
      .eq("id", id)
      .maybeSingle()
    data = fallbackRes.data
    error = fallbackRes.error
  }

  if (error) throw error
  if (!data) return null
  return mapTour(data as any)
}

export async function fetchToursByHostId(hostId: string): Promise<Tour[]> {
  let data: any = null
  let error: any = null

  const initialRes = await supabase
    .from("tours")
    .select(TOUR_CARD_SELECT)
    .eq("host_id", hostId)
    .order("created_at", { ascending: false })

  data = initialRes.data
  error = initialRes.error

  if (error && isMissingColumnError(error)) {
    console.warn("fetchToursByHostId: column missing from schema, retrying with safe select:", error.message)
    const fallbackRes = await supabase
      .from("tours")
      .select(TOUR_CARD_SELECT_SAFE)
      .eq("host_id", hostId)
      .order("created_at", { ascending: false })
    data = fallbackRes.data
    error = fallbackRes.error
  }

  if (error) throw error
  return (data ?? []).map((row: any) => mapTour(row))
}

export async function createTour(tourData: Partial<Tour>): Promise<Tour> {
  const { data: { user } } = await supabase.auth.getUser()
  const resolvedHostId = user?.id || tourData.host_id

  const insertPayload = {
    host_id: resolvedHostId,
    title: tourData.title,
    description: tourData.description,
    short_description: tourData.short_description || tourData.description?.substring(0, 150) || "",
    price: tourData.price,
    currency: tourData.currency || "KES",
    duration_hours: tourData.duration_hours,
    max_guests: tourData.max_guests || 10,
    location_name: tourData.location_name,
    latitude: tourData.latitude || -1.2921,
    longitude: tourData.longitude || 36.8219,
    category: tourData.category,
    tour_type: tourData.tour_type || "in_person",
    images: tourData.images || [],
    highlights: tourData.highlights || [],
    is_published: true,
    status: "published",
    availability: tourData.availability || {},
    tags: tourData.tags || [],
    meeting_point: tourData.meeting_point || null,
    guest_requirements: tourData.guest_requirements || null,
    what_to_bring: tourData.what_to_bring || null,
    physical_price: tourData.physical_price,
    virtual_price: tourData.virtual_price,
    ...((tourData as any).start_date ? { start_date: (tourData as any).start_date } : {}),
    ...((tourData as any).end_date ? { end_date: (tourData as any).end_date } : {}),
  }

  try {
    const { data, error } = await supabase
      .from("tours")
      .insert(insertPayload)
      .select(TOUR_DETAIL_SELECT)
      .single()

    if (!error && data) {
      return mapTour(data as any)
    }
    if (error) {
      console.warn("createTour detailed select returned error, falling back to simple select:", error.message)
    }
  } catch (err) {
    console.warn("createTour detailed select threw exception, trying fallback:", err)
  }

  // Resilient fallback select: insert or re-fetch with simple select
  const { data: fallbackData, error: fallbackErr } = await supabase
    .from("tours")
    .insert(insertPayload)
    .select("id, host_id, title, description, short_description, price, currency, duration_hours, max_guests, location_name, latitude, longitude, category, tour_type, images, highlights, status, is_published, created_at, updated_at")
    .single()

  if (fallbackErr) throw fallbackErr
  return mapTour(fallbackData as any)
}

export async function updateTour(id: string, tourData: Partial<Tour>): Promise<Tour> {
  const updatePayload: any = {
    title: tourData.title,
    description: tourData.description,
    short_description: tourData.short_description,
    price: tourData.price,
    currency: tourData.currency,
    duration_hours: tourData.duration_hours,
    max_guests: tourData.max_guests,
    location_name: tourData.location_name,
    latitude: tourData.latitude,
    longitude: tourData.longitude,
    category: tourData.category,
    tour_type: tourData.tour_type,
    images: tourData.images,
    highlights: tourData.highlights,
    status: tourData.status,
    is_published:
      tourData.is_published !== undefined
        ? tourData.is_published
        : tourData.status !== undefined
        ? tourData.status === "published"
        : undefined,
    availability: tourData.availability,
    tags: tourData.tags,
    meeting_point: tourData.meeting_point,
    guest_requirements: tourData.guest_requirements,
    what_to_bring: tourData.what_to_bring,
    physical_price: tourData.physical_price,
    virtual_price: tourData.virtual_price,
    start_date: (tourData as any).start_date,
    end_date: (tourData as any).end_date,
  }

  // Strip undefined
  Object.keys(updatePayload).forEach((key) => {
    if (updatePayload[key] === undefined) delete updatePayload[key]
  })

  let data: any = null
  let error: any = null

  const initialRes = await supabase
    .from("tours")
    .update(updatePayload)
    .eq("id", id)
    .select(TOUR_DETAIL_SELECT)
    .single()

  data = initialRes.data
  error = initialRes.error

  if (error && isMissingColumnError(error)) {
    console.warn("updateTour: detailed select failed with missing column, falling back to safe select:", error.message)
    const fallbackRes = await supabase
      .from("tours")
      .update(updatePayload)
      .eq("id", id)
      .select(TOUR_DETAIL_SELECT_SAFE)
      .single()
    data = fallbackRes.data
    error = fallbackRes.error
  }

  if (error) throw error
  return mapTour(data as any)
}

export async function deleteTour(id: string): Promise<void> {
  const { error } = await supabase
    .from("tours")
    .delete()
    .eq("id", id)

  if (error) throw error
}

export async function uploadTourImage(file: File): Promise<string> {
  const fileExt = file.name.split(".").pop()
  const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`
  const filePath = `${fileName}`

  const { error } = await supabase.storage
    .from("tour-images")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    })

  if (error) throw error

  const {
    data: { publicUrl },
  } = supabase.storage.from("tour-images").getPublicUrl(filePath)

  return publicUrl
}

export async function incrementTourViews(tourId: string): Promise<void> {
  const { error } = await supabase.rpc("increment_tour_view", { tour_id: tourId })
  if (error) {
    console.warn("RPC failed, falling back to direct update", error)
    const { data } = await supabase.from("tours").select("views").eq("id", tourId).maybeSingle()
    const currentViews = Number(data?.views || 0)
    await supabase.from("tours").update({ views: currentViews + 1 } as any).eq("id", tourId)
  }
}
