import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { log, traceIdFrom } from "../_shared/logger.ts";

interface AdjustWalletRequest {
  target_user_id: string;
  spaces_adjust: number;
  requests_adjust: number;
  reason: string;
}

interface AdjustWalletResponse {
  success: boolean;
  data?: {
    adjusted: boolean;
  };
  error?: string;
}

function validateInput(body: unknown): { valid: boolean; data?: AdjustWalletRequest; error?: string } {
  if (typeof body !== "object" || body === null) {
    return { valid: false, error: "Request body must be JSON object" };
  }

  const req = body as Record<string, unknown>;
  if (typeof req.target_user_id !== "string" || !req.target_user_id) {
    return { valid: false, error: "target_user_id is required and must be a string" };
  }
  if (typeof req.spaces_adjust !== "number" || !Number.isInteger(req.spaces_adjust)) {
    return { valid: false, error: "spaces_adjust is required and must be an integer" };
  }
  if (typeof req.requests_adjust !== "number" || !Number.isInteger(req.requests_adjust)) {
    return { valid: false, error: "requests_adjust is required and must be an integer" };
  }
  if (typeof req.reason !== "string" || !req.reason.trim()) {
    return { valid: false, error: "reason is required and must be a non-empty string" };
  }
  if (req.spaces_adjust === 0 && req.requests_adjust === 0) {
    return { valid: false, error: "At least one of spaces_adjust or requests_adjust must be non-zero" };
  }

  return {
    valid: true,
    data: {
      target_user_id: req.target_user_id,
      spaces_adjust: req.spaces_adjust,
      requests_adjust: req.requests_adjust,
      reason: req.reason.trim(),
    },
  };
}

async function adjustWallet(req: Request): Promise<Response> {
  if (req.method !== "POST") {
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

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "admin") {
    return new Response(JSON.stringify({ success: false, error: "Forbidden: only admins can adjust wallets" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ success: false, error: "Invalid JSON in request body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const validation = validateInput(body);
  if (!validation.valid) {
    return new Response(JSON.stringify({ success: false, error: validation.error }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const adjustData = validation.data!;
  const { error } = await supabase.rpc("admin_adjust_wallet", {
    p_admin_user_id: user.id,
    p_target_user_id: adjustData.target_user_id,
    p_spaces_adjust: adjustData.spaces_adjust,
    p_requests_adjust: adjustData.requests_adjust,
    p_reason: adjustData.reason,
  });

  if (error) {
    log("admin-billing-adjust", "error", "wallet adjust failed", { status: 500, error: error.message, trace_id: traceIdFrom(req) });
    return new Response(JSON.stringify({ success: false, error: `Failed to adjust wallet: ${error.message}` }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ success: true, data: { adjusted: true } }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(adjustWallet);
