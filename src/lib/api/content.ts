import { supabase } from "../supabase";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface PostLiker {
  user_id: string;
  created_at?: string;
  profile?: { full_name: string; avatar_url: string | null };
}

export interface TripBudgetBreakdown {
  transport?: number;
  food?: number;
  activities?: number;
  total?: number;
  tag?: string;
  strict_budget_tips?: string;
  frustrations?: string;
  worth_it_splurges?: string;
}

export interface Post {
  id: string;
  user_id: string;
  journal_id?: string | null;
  content: string;
  image_url: string | null;
  image_urls?: string[] | null;
  budget_breakdown?: TripBudgetBreakdown | null;
  created_at: string;
  updated_at: string;
  view_count?: number;
  profiles?: {
    id?: string;
    full_name: string;
    avatar_url: string | null;
    is_verified?: boolean;
    role?: string;
    host_status?: string | null;
  } | null;
  author?: {
    id?: string;
    full_name: string;
    avatar_url: string | null;
    is_verified?: boolean;
    role?: string;
    host_tier?: string | null;
    host_status?: string | null;
  };
  instagram?: string | null;
  tiktok?: string | null;
  facebook?: string | null;
  reddit?: string | null;
  likes?: PostLiker[];
  saves?: { user_id: string }[];
  comments_count?: number;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  likes_count?: number;
  liked_by_me?: boolean;
  author?: {
    id?: string;
    full_name: string;
    avatar_url: string | null;
    role?: string;
    host_tier?: string | null;
  };
}

export interface Journal {
  id: string;
  user_id: string;
  title: string;
  content: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  view_count?: number;
  author?: { full_name: string; avatar_url: string | null };
  instagram?: string | null;
  tiktok?: string | null;
  facebook?: string | null;
  reddit?: string | null;
}

// ─── Posts ────────────────────────────────────────────────────────────────────
export async function fetchPosts(offset = 0, limit = 20): Promise<Post[]> {
  const from = offset;
  const to = offset + limit - 1;

  // Layer 1: Try rich query with related tables
  try {
    const { data, error } = await supabase
      .from("posts")
      .select(
        "*, profiles!posts_user_id_fkey(id, full_name, avatar_url, is_verified), likes(user_id, created_at, profile:profiles(full_name, avatar_url)), saves(user_id), comments(id)",
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (!error && data) {
      return data.map((row: any) => {
        const joinedProfile = Array.isArray(row.profiles)
          ? row.profiles[0]
          : row.profiles;
        return {
          ...row,
          profiles: joinedProfile ?? null,
          author: joinedProfile ?? {
            full_name: "Anonymous Traveler",
            avatar_url: null,
          },
          likes: (row.likes || []).map((l: any) => ({
            user_id: l.user_id,
            created_at: l.created_at,
            profile: Array.isArray(l.profile) ? l.profile[0] : l.profile,
          })),
          saves: row.saves || [],
          comments_count: (row.comments || []).length,
          view_count: row.view_count ?? 0,
        };
      });
    }
    if (error) {
      console.warn(
        "[fetchPosts] Primary rich query failed, attempting safe fallback:",
        error.message,
      );
    }
  } catch (err) {
    console.warn("[fetchPosts] Primary rich query exception:", err);
  }

  // Layer 2: Safe query with author profile only (skips nested likes/saves/comments)
  try {
    const { data, error } = await supabase
      .from("posts")
      .select(
        "*, profiles!posts_user_id_fkey(id, full_name, avatar_url, is_verified)",
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (!error && data) {
      return data.map((row: any) => {
        const joinedProfile = Array.isArray(row.profiles)
          ? row.profiles[0]
          : row.profiles;
        return {
          ...row,
          profiles: joinedProfile ?? null,
          author: joinedProfile ?? {
            full_name: "Anonymous Traveler",
            avatar_url: null,
          },
          likes: [],
          saves: [],
          comments_count: 0,
          view_count: row.view_count ?? 0,
        };
      });
    }
    if (error) {
      console.warn(
        "[fetchPosts] Secondary query failed, attempting raw query:",
        error.message,
      );
    }
  } catch (err) {
    console.warn("[fetchPosts] Secondary query exception:", err);
  }

  // Layer 3: Raw posts query (no joins)
  try {
    const { data, error } = await supabase
      .from("posts")
      .select(
        "id, user_id, content, image_url, image_urls, view_count, instagram, tiktok, facebook, reddit, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (!error && data) {
      return data.map((row: any) => ({
        ...row,
        profiles: null,
        author: { full_name: "Anonymous Traveler", avatar_url: null },
        likes: [],
        saves: [],
        comments_count: 0,
        view_count: row.view_count ?? 0,
      }));
    }
  } catch (err) {
    console.error("[fetchPosts] Raw posts query failed:", err);
  }

  return [];
}

export async function fetchPostLikers(postId: string): Promise<PostLiker[]> {
  const { data, error } = await supabase
    .from("likes")
    .select("user_id, created_at, profile:profiles(full_name, avatar_url)")
    .eq("post_id", postId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((l: any) => ({
    user_id: l.user_id,
    created_at: l.created_at,
    profile: Array.isArray(l.profile) ? l.profile[0] : l.profile,
  }));
}

export async function createPost(
  userId: string,
  content: string,
  imageUrls?: string[],
  _socials?: {
    instagram?: string | null;
    tiktok?: string | null;
    facebook?: string | null;
    reddit?: string | null;
  },
  budgetBreakdown?: {
    transport?: number;
    food?: number;
    activities?: number;
    total?: number;
  } | null,
): Promise<Post> {
  const uploadedUrls = imageUrls && imageUrls.length > 0 ? imageUrls : [];
  const payload: Record<string, any> = {
    user_id: userId,
    content,
    image_url: uploadedUrls[0] ?? null,
    image_urls: uploadedUrls,
    media_urls: uploadedUrls,
  };
  if (budgetBreakdown) {
    payload.budget_breakdown = budgetBreakdown;
  }
  console.log("POST PAYLOAD:", payload);
  const { data, error } = await supabase
    .from("posts")
    .insert(payload)
    .select("*")
    .single();
  if (error) throw error;

  const { data: userProfile } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, is_verified, role, host_status")
    .eq("id", userId)
    .maybeSingle();

  return {
    ...(data as any),
    profiles: userProfile ?? null,
    author: userProfile ?? {
      full_name: "Anonymous Traveler",
      avatar_url: null,
    },
  };
}

export async function updatePost(
  id: string,
  content: string,
  imageUrl?: string | null,
  socials?: {
    instagram?: string | null;
    tiktok?: string | null;
    facebook?: string | null;
    reddit?: string | null;
  },
): Promise<void> {
  const { error } = await supabase
    .from("posts")
    .update({
      content,
      image_url: imageUrl ?? null,
      instagram: socials?.instagram || null,
      tiktok: socials?.tiktok || null,
      facebook: socials?.facebook || null,
      reddit: socials?.reddit || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw error;
}

export async function deletePost(id: string): Promise<void> {
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) throw error;
}

// ─── Journals ────────────────────────────────────────────────────────────────
export async function fetchJournals(userId?: string): Promise<Journal[]> {
  let query = supabase
    .from("journals")
    .select("*, author:profiles(full_name, avatar_url)")
    .not("user_id", "is", null)
    .not(
      "title",
      "in",
      '("The Maasai Mara Chronicles","Diani Coastal Tides","Nairobi Wild & Urban")',
    )
    .order("created_at", { ascending: false });
  if (userId) {
    query = query.eq("user_id", userId);
  } else {
    query = query.eq("is_public", true);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((row: any) => ({
    ...row,
    author: Array.isArray(row.author) ? row.author[0] : row.author,
  }));
}

export async function createJournal(
  userId: string,
  title: string,
  content: string,
  imageUrl?: string,
  socials?: {
    instagram?: string | null;
    tiktok?: string | null;
    facebook?: string | null;
    reddit?: string | null;
  },
): Promise<Journal> {
  const { data, error } = await supabase
    .from("journals")
    .insert({
      user_id: userId,
      title,
      content,
      image_url: imageUrl ?? null,
      is_public: true,
      instagram: socials?.instagram || null,
      tiktok: socials?.tiktok || null,
      facebook: socials?.facebook || null,
      reddit: socials?.reddit || null,
    })
    .select("*, author:profiles(full_name, avatar_url)")
    .single();
  if (error) throw error;
  return {
    ...(data as any),
    author: Array.isArray((data as any).author)
      ? (data as any).author[0]
      : (data as any).author,
  };
}

export async function updateJournal(
  id: string,
  title: string,
  content: string,
  imageUrl?: string | null,
  socials?: {
    instagram?: string | null;
    tiktok?: string | null;
    facebook?: string | null;
    reddit?: string | null;
  },
): Promise<void> {
  const { error } = await supabase
    .from("journals")
    .update({
      title,
      content,
      image_url: imageUrl ?? null,
      instagram: socials?.instagram || null,
      tiktok: socials?.tiktok || null,
      facebook: socials?.facebook || null,
      reddit: socials?.reddit || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteJournal(id: string): Promise<void> {
  const { error } = await supabase.from("journals").delete().eq("id", id);
  if (error) throw error;
}

// ─── Likes, Follows, Saves API ──────────────────────────────────────────────

export async function toggleLike(
  postId: string,
  userId: string,
  liked: boolean,
): Promise<void> {
  if (liked) {
    const { error } = await supabase
      .from("likes")
      .insert({ post_id: postId, user_id: userId });
    if (error && error.code !== "23505") throw error;
  } else {
    const { error } = await supabase
      .from("likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", userId);
    if (error) throw error;
  }
}

export async function toggleSave(
  postId: string,
  userId: string,
  saved: boolean,
): Promise<void> {
  if (saved) {
    const { error } = await supabase
      .from("saves")
      .insert({ post_id: postId, user_id: userId });
    if (error && error.code !== "23505") throw error;
  } else {
    const { error } = await supabase
      .from("saves")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", userId);
    if (error) throw error;
  }
}

export async function toggleFollow(
  followerId: string,
  followingId: string,
  following: boolean,
): Promise<void> {
  if (following) {
    let isPrivate = false;
    try {
      const { data: targetProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", followingId)
        .maybeSingle();
      if (targetProfile && (targetProfile as any).is_private === true) {
        isPrivate = true;
      }
    } catch {
      isPrivate = false;
    }

    const status = isPrivate ? "pending" : "accepted";

    try {
      const { error } = await supabase.from("follows").upsert(
        {
          follower_id: followerId,
          following_id: followingId,
          status,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "follower_id,following_id" },
      );
      if (error && error.code !== "23505")
        console.warn("[toggleFollow] upsert warning:", error);
    } catch (err) {
      console.warn("[toggleFollow] follow error:", err);
    }
  } else {
    try {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower_id", followerId)
        .eq("following_id", followingId);
      if (error) console.warn("[toggleFollow] unfollow warning:", error);
    } catch (err) {
      console.warn("[toggleFollow] unfollow error:", err);
    }
  }
}

export async function fetchUserFollows(userId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", userId)
      .eq("status", "accepted");
    if (error) {
      console.warn("[fetchUserFollows] Non-fatal query error:", error.message);
      return [];
    }
    return (data ?? []).map((r: any) => r.following_id);
  } catch (err) {
    console.warn("[fetchUserFollows] Caught exception:", err);
    return [];
  }
}

export async function trackView(
  targetType: "tour" | "post" | "journal" | "host",
  targetId: string,
  userId: string | null,
): Promise<boolean> {
  const sessionKey = `viewed_${targetType}_${targetId}`;
  if (sessionStorage.getItem(sessionKey)) {
    return false; // debounced once per session per target
  }

  // Set session storage item to block duplicates
  sessionStorage.setItem(sessionKey, "1");

  // Generate or get session ID
  let sessionId = sessionStorage.getItem("ausaguide_session_id");
  if (!sessionId) {
    sessionId =
      typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);
    sessionStorage.setItem("ausaguide_session_id", sessionId);
  }

  try {
    const { error } = await supabase.from("views").insert({
      user_id: userId || null,
      target_type: targetType,
      target_id: targetId,
      session_id: sessionId,
    });
    if (error) {
      console.error(
        `Failed to track view for ${targetType} ${targetId}:`,
        error,
      );
      return false;
    }
    return true;
  } catch (err) {
    console.error("View tracking error:", err);
    return false;
  }
}

// ─── Comments API ──────────────────────────────────────────────────────────

export async function fetchPostComments(
  postId: string,
  currentUserId?: string | null,
): Promise<Comment[]> {
  const { data, error } = await supabase
    .from("comments")
    .select("id, post_id, author_id, content, parent_id, created_at, likes_count")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  const rows = data ?? [];
  if (rows.length === 0) return [];

  const commentIds = rows.map((r: any) => r.id).filter(Boolean) as string[];
  const authorIds = Array.from(
    new Set(rows.map((r: any) => r.author_id).filter(Boolean)),
  ) as string[];

  const profileMap = new Map<string, any>();
  if (authorIds.length > 0) {
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url, role, host_status")
      .in("id", authorIds);
    for (const p of profilesData ?? []) {
      profileMap.set(p.id, p);
    }
  }

  const likedCommentIds = new Set<string>();
  if (currentUserId && commentIds.length > 0) {
    const { data: likesData } = await supabase
      .from("comment_likes")
      .select("comment_id")
      .in("comment_id", commentIds)
      .eq("user_id", currentUserId);
    for (const l of likesData ?? []) {
      likedCommentIds.add((l as any).comment_id);
    }
  }

  return rows.map((row: any) => ({
    id: row.id,
    post_id: row.post_id,
    user_id: row.author_id,
    content: row.content,
    created_at: row.created_at,
    author: profileMap.get(row.author_id) ?? undefined,
    likes_count: Number(row.likes_count ?? 0),
    liked_by_me: likedCommentIds.has(row.id),
  }));
}

export async function addComment(
  postId: string,
  userId: string,
  content: string,
): Promise<Comment> {
  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: postId,
      author_id: userId,
      content: content.trim(),
      parent_id: null,
    })
    .select("id, post_id, author_id, content, parent_id, created_at")
    .single();

  if (error) throw error;

  const { data: authorProfile } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, role, host_status")
    .eq("id", userId)
    .maybeSingle();

  return {
    ...(data as any),
    user_id: (data as any).author_id,
    author: authorProfile ?? undefined,
    likes_count: 0,
    liked_by_me: false,
  };
}

export async function toggleCommentLike(
  commentId: string,
  userId: string,
  liked: boolean,
): Promise<void> {
  try {
    if (liked) {
      const { error } = await supabase
        .from("comment_likes")
        .insert({ comment_id: commentId, user_id: userId });
      if (error && error.code !== "23505") throw error;
    } else {
      const { error } = await supabase
        .from("comment_likes")
        .delete()
        .eq("comment_id", commentId)
        .eq("user_id", userId);
      if (error) throw error;
    }
  } catch (err) {
    console.error("toggleCommentLike error:", err);
    throw err;
  }
}

export async function deleteComment(commentId: string): Promise<void> {
  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId);
  if (error) throw error;
}
