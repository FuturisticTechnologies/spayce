import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface Product {
  id: string;
  pack_type: "space" | "request";
  quantity: number;
  apple_product_id: string | null;
  google_product_id: string | null;
  created_at: string;
  updated_at: string;
}

interface ProductsResponse {
  success: boolean;
  data?: Product[];
  error?: string;
}

async function getProducts(req: Request): Promise<Response> {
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

  const { data, error } = await supabase
    .from("billing_products")
    .select("*")
    .order("pack_type", { ascending: true })
    .order("quantity", { ascending: true });

  if (error) {
    return new Response(JSON.stringify({ success: false, error: `Failed to fetch products: ${error.message}` }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(getProducts);
