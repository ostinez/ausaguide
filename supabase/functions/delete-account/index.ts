// @ts-nocheck — Deno edge function: type-checked by Deno LSP, not Node TS
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

/**
 * delete-account Supabase Edge Function
 *
 * Authenticates the caller via their Bearer JWT, removes dependent user records,
 * and permanently deletes the user from auth.users using the Admin API.
 */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get("Authorization")
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const token = authHeader.replace("Bearer ", "")
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || ""
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

    // Verify caller identity from JWT
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token)

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid authorization token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const userId = user.id
    const body = await req.json().catch(() => ({}))
    const reason = typeof body?.reason === "string" ? body.reason : "Not specified"

    // Fetch existing profile name before anonymizing
    const { data: existingProfile } = await supabaseAdmin
      .from("profiles")
      .select("full_name, email")
      .eq("id", userId)
      .maybeSingle()

    const oldName = existingProfile?.full_name || user.user_metadata?.full_name || "Unknown User"
    console.log(`[delete-account] Soft-deleting profile for user ${userId} (${oldName})`)

    // Soft-delete profile row (anonymize PII, keep referential integrity)
    const { error: softDeleteError } = await supabaseAdmin
      .from("profiles")
      .update({
        full_name: "Deleted User",
        email: `deleted_${userId}@ausaguide.com`,
        is_deleted: true,
        bio: null,
        phone: null,
        avatar_url: null,
      })
      .eq("id", userId)

    if (softDeleteError) {
      console.error("[delete-account] profiles soft-delete failed:", softDeleteError)
      return new Response(JSON.stringify({ error: softDeleteError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    // Log admin alert for welcome@ausaguide.com
    const alertPayload = {
      recipient_email: "welcome@ausaguide.com",
      event_type: "account_deleted",
      user_id: userId,
      old_name: oldName,
      reason,
      created_at: new Date().toISOString(),
    }
    const { error: alertError } = await supabaseAdmin
      .from("admin_alerts")
      .insert(alertPayload)

    if (alertError) {
      console.warn("[delete-account] admin_alerts insert failed, falling back to system_settings:", alertError.message)
      await supabaseAdmin
        .from("system_settings")
        .upsert({
          key: `deleted_account_${userId}_${Date.now()}`,
          value: alertPayload,
        })
    }

    // Permanently delete user from auth.users so they can no longer sign in
    const { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(userId)
    if (deleteUserError) {
      console.error("[delete-account] auth.admin.deleteUser failed:", deleteUserError)
      return new Response(JSON.stringify({ error: deleteUserError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    return new Response(
      JSON.stringify({ success: true, message: "Account deleted successfully" }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    )
  } catch (err: any) {
    console.error("[delete-account] Unexpected error:", err)
    return new Response(
      JSON.stringify({ error: err?.message || "Failed to delete account" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    )
  }
})
