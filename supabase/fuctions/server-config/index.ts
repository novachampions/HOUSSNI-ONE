// HOUSSNI ONE: secure server-config manager.
// Deploy as a Supabase Edge Function named "server-config".
// Required Edge Function secrets:
// SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SERVER_CONFIG_ENCRYPTION_KEY
// SERVER_CONFIG_ENCRYPTION_KEY must be base64 encoding of exactly 32 random bytes.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => binary += String.fromCharCode(b));
  return btoa(binary);
}
function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function encryptJson(value: unknown, keyText: string): Promise<string> {
  const rawKey = base64ToBytes(keyText);
  if (rawKey.length !== 32) throw new Error("Encryption key must decode to 32 bytes");
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(value));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  return `${bytesToBase64(iv)}.${bytesToBase64(encrypted)}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return response({ error: "POST required" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return response({ error: "Authentication required" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const encryptionKey = Deno.env.get("SERVER_CONFIG_ENCRYPTION_KEY")!;
    if (!url || !anon || !service || !encryptionKey) {
      return response({ error: "Server configuration missing" }, 500);
    }

    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) return response({ error: "Invalid session" }, 401);

    const adminClient = createClient(url, service, { auth: { persistSession: false } });
    const { data: profile } = await adminClient
      .from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
    if (profile?.role !== "admin") return response({ error: "Admin access only" }, 403);

    const body = await req.json();
    if (body.action === "list") {
      const { data, error } = await adminClient
        .from("server_configs")
        .select("id,name,is_active,created_at,updated_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return response({ servers: data ?? [] });
    }

    if (body.action === "save") {
      const name = String(body.name ?? "").trim();
      const serverUrl = String(body.server_url ?? "").trim();
      const username = String(body.username ?? "").trim();
      const password = String(body.password ?? "");
      if (!name || !serverUrl || !username || !password) {
        return response({ error: "All server fields are required" }, 400);
      }
      if (!/^https?:\/\//i.test(serverUrl)) {
        return response({ error: "Server URL must start with http:// or https://" }, 400);
      }
      const encrypted_payload = await encryptJson(
        { server_url: serverUrl, username, password },
        encryptionKey,
      );
      const { data, error } = await adminClient
        .from("server_configs")
        .insert({ name, encrypted_payload, is_active: false })
        .select("id,name,is_active,created_at")
        .single();
      if (error) throw error;
      await adminClient.from("admin_audit").insert({
        admin_id: userData.user.id, action: "server_config_saved", target: data.id,
      });
      return response({ server: data });
    }

    if (body.action === "activate") {
      const id = String(body.id ?? "");
      if (!id) return response({ error: "Server id required" }, 400);
      const { error: offError } = await adminClient
        .from("server_configs").update({ is_active: false }).eq("is_active", true);
      if (offError) throw offError;
      const { data, error } = await adminClient
        .from("server_configs").update({ is_active: true, updated_at: new Date().toISOString() })
        .eq("id", id).select("id,name,is_active").single();
      if (error) throw error;
      await adminClient.from("admin_audit").insert({
        admin_id: userData.user.id, action: "server_activated", target: id,
      });
      return response({ server: data });
    }

    return response({ error: "Unknown action" }, 400);
  } catch (err) {
    console.error("server-config error", err);
    return response({ error: "Request could not be completed" }, 500);
  }
});
