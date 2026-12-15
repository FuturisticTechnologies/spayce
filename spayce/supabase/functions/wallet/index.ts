import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { log, traceIdFrom } from "../_shared/logger.ts";

interface WalletResponse {
  success: boolean;
  data?: {
    spaces_credit: number;
    requests_credit: number;
    spaces_free_remaining: number;
    requests_free_remaining: number;
    free_allowance_enabled: boolean;
  };
  error?: string;
}

async function getWallet(req: Request): Promise<Response> {
  if (req.method !== "GET") {
    return new Response(JSON.stringify({ success: false, error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ success: false, error: "Missing or invalid Authorization header" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const token = authHeader.slice(7);
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(token);

  if (authError || !user) {
    return new Response(JSON.stringify({ success: false, error: "Unauthorized: invalid token" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { data, error } = await supabase.rpc("get_wallet_state", {
    user_id: user.id,
  });

  if (error) {
    log("wallet", "error", "wallet fetch failed", { status: 500, error: error.message, trace_id: traceIdFrom(req) });
    return new Response(JSON.stringify({ success: false, error: `Failed to fetch wallet: ${error.message}` }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(getWallet);
