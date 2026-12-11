import { assertEquals } from "jsr:@std/assert@1";

// Capture the handler registered via Deno.serve instead of starting a server.
let handler!: (req: Request) => Promise<Response>;
(Deno as unknown as { serve: unknown }).serve = (h: typeof handler) => {
  handler = h;
};
// createClient throws on empty config; dummy values only, no network calls are made.
Deno.env.set("SUPABASE_URL", "http://localhost:54321");
Deno.env.set("SUPABASE_ANON_KEY", "dummy-anon-key");
await import("./index.ts");

const url = "http://localhost/admin-billing-adjust";

Deno.test("rejects non-POST methods", async () => {
  const res = await handler(new Request(url, { method: "GET" }));
  assertEquals(res.status, 405);
});

Deno.test("rejects missing Authorization header", async () => {
  const res = await handler(new Request(url, { method: "POST", body: "{}" }));
  assertEquals(res.status, 401);
});

Deno.test("rejects non-Bearer Authorization header", async () => {
  const res = await handler(
    new Request(url, { method: "POST", headers: { Authorization: "Basic abc" }, body: "{}" }),
  );
  assertEquals(res.status, 401);
});
