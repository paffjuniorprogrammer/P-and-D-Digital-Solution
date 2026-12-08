import { createClient } from "npm:@supabase/supabase-js@2";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(supabaseUrl, serviceRoleKey);
const encoder = new TextEncoder();
const TOKEN_PREFIX = "pnd_admin_v1.";
const TOKEN_TTL_SECONDS = 8 * 60 * 60;
const GOOGLE_SCOPE = "https://www.googleapis.com/auth/business.manage";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function base64url(input: Uint8Array | string) {
  const bytes = typeof input === "string" ? encoder.encode(input) : input;
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64url(input: string) {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - input.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function sha256(value: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
  return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hmac(value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(serviceRoleKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}

async function createToken() {
  const payload = base64url(JSON.stringify({
    sub: "admin",
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS
  }));
  return TOKEN_PREFIX + payload + "." + await hmac(payload);
}

async function isAuthorized(req: Request) {
  const header = req.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "");
  if (!token.startsWith(TOKEN_PREFIX)) return false;
  const raw = token.slice(TOKEN_PREFIX.length);
  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return false;
  const expected = await hmac(payload);
  if (signature.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < signature.length; i++) mismatch |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
  if (mismatch !== 0) return false;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
    return parsed.sub === "admin" && Number(parsed.exp) > Math.floor(Date.now() / 1000);
  } catch (_) {
    return false;
  }
}

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

function getGoogleConfig() {
  const clientId = Deno.env.get("GOOGLE_CLIENT_ID");
  const clientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET");
  const redirectUri = Deno.env.get("GOOGLE_REDIRECT_URI");
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("Google integration is not configured in Supabase secrets.");
  }
  return { clientId, clientSecret, redirectUri };
}

async function getGoogleAccessToken() {
  const { data, error } = await db.from("google_connections").select("*").eq("id", true).maybeSingle();
  if (error || !data) throw new Error("Connect a Google Business Profile account first.");
  if (new Date(data.expires_at).getTime() > Date.now() + 60_000) return data.access_token;

  const config = getGoogleConfig();
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: data.refresh_token,
      grant_type: "refresh_token"
    })
  });
  const token = await tokenResponse.json();
  if (!tokenResponse.ok || !token.access_token) throw new Error("Google token refresh failed.");
  await db.from("google_connections").update({
    access_token: token.access_token,
    expires_at: new Date(Date.now() + Number(token.expires_in || 3600) * 1000).toISOString(),
    updated_at: new Date().toISOString()
  }).eq("id", true);
  return token.access_token as string;
}

async function googleRequest(url: string) {
  const accessToken = await getGoogleAccessToken();
  const result = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  const body = await result.json().catch(() => ({}));
  if (!result.ok) throw new Error(body.error?.message || "Google Business Profile request failed.");
  return body;
}

async function syncGoogleProfiles() {
  const accounts = await googleRequest("https://mybusinessaccountmanagement.googleapis.com/v1/accounts");
  const profiles = [];
  for (const account of accounts.accounts || []) {
    const locations = await googleRequest(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations?readMask=name,title,storefrontAddress,phoneNumbers,websiteUri,categories`
    );
    for (const location of locations.locations || []) {
      const name = location.title?.displayName || "Google Business Profile";
      const address = location.storefrontAddress?.addressLines?.join(", ") || "";
      const locationName = String(location.name);
      profiles.push({
        id: `google_${base64url(locationName).slice(0, 40)}`,
        account_name: account.name,
        location_name: locationName,
        name,
        category: location.categories?.primaryCategory?.displayName || "",
        address,
        rating: null,
        reviewsCount: 0,
        mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`,
        phone: location.phoneNumbers?.primaryPhone || "",
        website: location.websiteUri || "",
        status: "Live Google Business Profile",
        imageUrl: "",
        badge: "✓ Live Google Business Profile",
        isActive: true,
        synced_at: new Date().toISOString()
      });
    }
  }
  if (profiles.length) {
    const { error } = await db.from("google_profiles").upsert(profiles, { onConflict: "location_name" });
    if (error) throw new Error(error.message);
  }
  return profiles;
}

async function login(password: string) {
  const { data, error } = await db
    .from("site_settings")
    .select("value")
    .eq("key", "admin_password_hash")
    .maybeSingle();
  if (error || !data?.value) return response({ error: "Admin password is not configured." }, 500);
  const inputHash = await sha256(password.trim());
  if (inputHash !== data.value) return response({ error: "Incorrect password." }, 401);
  return response({ token: await createToken(), expiresIn: TOKEN_TTL_SECONDS });
}

async function handleAuthorized(action: string, payload: Record<string, unknown>) {
  if (action === "projects.list") {
    const { data, error } = await db.from("projects").select("*").order("created_at", { ascending: false });
    return error ? response({ error: error.message }, 500) : response({ data: data || [] });
  }
  if (action === "projects.upsert") {
    const record = payload.record;
    const { data, error } = await db.from("projects").upsert(record, { onConflict: "id" }).select().single();
    return error ? response({ error: error.message }, 400) : response({ data });
  }
  if (action === "projects.delete") {
    const { error } = await db.from("projects").delete().eq("id", String(payload.id));
    return error ? response({ error: error.message }, 400) : response({ ok: true });
  }
  if (action === "offers.list") {
    const { data, error } = await db.from("offers").select("*").order("created_at", { ascending: false });
    return error ? response({ error: error.message }, 500) : response({ data: data || [] });
  }
  if (action === "offers.upsert") {
    const { data, error } = await db.from("offers").upsert(payload.record, { onConflict: "id" }).select().single();
    return error ? response({ error: error.message }, 400) : response({ data });
  }
  if (action === "offers.delete") {
    const { error } = await db.from("offers").delete().eq("id", String(payload.id));
    return error ? response({ error: error.message }, 400) : response({ ok: true });
  }
  if (action === "contact.list") {
    const { data, error } = await db.from("public_contact_settings").select("key,value").limit(20);
    return error ? response({ error: error.message }, 500) : response({ data: data || [] });
  }
  if (action === "contact.upsert") {
    const record = payload.record;
    const { data, error } = await db.from("public_contact_settings").upsert(record, { onConflict: "key" }).select().single();
    return error ? response({ error: error.message }, 400) : response({ data });
  }
  if (action === "google.list") {
    const { data, error } = await db.from("google_profiles").select("*").order("created_at", { ascending: false });
    return error ? response({ error: error.message }, 500) : response({ data: data || [] });
  }
  if (action === "google.upsert") {
    const { data, error } = await db.from("google_profiles").upsert(payload.record, { onConflict: "id" }).select().single();
    return error ? response({ error: error.message }, 400) : response({ data });
  }
  if (action === "google.delete") {
    const { error } = await db.from("google_profiles").delete().eq("id", String(payload.id));
    return error ? response({ error: error.message }, 400) : response({ ok: true });
  }
  if (action === "google.oauth.start") {
    const config = getGoogleConfig();
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      scope: GOOGLE_SCOPE
    }).toString();
    return response({ url: url.toString() });
  }
  if (action === "google.sync") {
    try {
      return response({ data: await syncGoogleProfiles() });
    } catch (error) {
      return response({ error: error instanceof Error ? error.message : "Google sync failed." }, 502);
    }
  }
  return response({ error: "Unknown action." }, 400);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method === "GET") {
    const code = new URL(req.url).searchParams.get("code");
    if (!code) return response({ error: "Missing Google authorization code." }, 400);
    try {
      const config = getGoogleConfig();
      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: config.clientId,
          client_secret: config.clientSecret,
          redirect_uri: config.redirectUri,
          grant_type: "authorization_code"
        })
      });
      const token = await tokenResponse.json();
      if (!tokenResponse.ok || !token.access_token || !token.refresh_token) {
        return response({ error: "Google authorization could not be completed." }, 400);
      }
      const { error } = await db.from("google_connections").upsert({
        id: true,
        access_token: token.access_token,
        refresh_token: token.refresh_token,
        expires_at: new Date(Date.now() + Number(token.expires_in || 3600) * 1000).toISOString()
      });
      if (error) throw new Error(error.message);
      return Response.redirect(`${Deno.env.get("ADMIN_REDIRECT_URL") || "/" }?google=connected`, 302);
    } catch (error) {
      return response({ error: error instanceof Error ? error.message : "Google authorization failed." }, 500);
    }
  }
  if (req.method !== "POST") return response({ error: "Method not allowed." }, 405);
  try {
    const payload = await req.json();
    if (payload.action === "login") return await login(String(payload.password || ""));
    if (!(await isAuthorized(req))) return response({ error: "Unauthorized." }, 401);
    return await handleAuthorized(String(payload.action || ""), payload);
  } catch (error) {
    return response({ error: error instanceof Error ? error.message : "Request failed." }, 500);
  }
});
