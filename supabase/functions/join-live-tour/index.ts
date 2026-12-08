import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }

  try {
    const body = await req.json().catch(() => null)
    const tokenCode = String(body?.token_code || "").trim().toUpperCase()

    if (!tokenCode) {
      return new Response(JSON.stringify({ error: "Invalid or used token." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? ""
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: "Server configuration error." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    })

    // 1. Lookup unused token
    const { data: tokenRow, error: tokenErr } = await admin
      .from("booking_tokens")
      .select("id, booking_id, is_used")
      .eq("token_code", tokenCode)
      .eq("is_used", false)
      .maybeSingle()

    if (tokenErr || !tokenRow) {
      return new Response(JSON.stringify({ error: "Invalid or used token." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    // 2. Fetch associated booking's daily_room_url before consuming token
    const { data: bookingRow, error: bookingErr } = await admin
      .from("bookings")
      .select("id, daily_room_url")
      .eq("id", tokenRow.booking_id)
      .maybeSingle()

    if (bookingErr || !bookingRow?.daily_room_url) {
      return new Response(
        JSON.stringify({ error: "Live video room is not ready yet. Please check with your host." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      )
    }

    // 3. Atomically mark token as used
    const { data: updated, error: updateErr } = await admin
      .from("booking_tokens")
      .update({ is_used: true })
      .eq("id", tokenRow.id)
      .eq("is_used", false)
      .select("id")
      .maybeSingle()

    if (updateErr || !updated) {
      return new Response(JSON.stringify({ error: "Invalid or used token." }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    return new Response(
      JSON.stringify({
        daily_room_url: bookingRow.daily_room_url,
        booking_id: bookingRow.id,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    )
  } catch (err) {
    console.error("[join-live-tour] Unexpected error:", err)
    return new Response(JSON.stringify({ error: "Invalid or used token." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }
})
