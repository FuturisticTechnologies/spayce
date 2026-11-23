import { registerOTel } from '@vercel/otel'
import { log, traceIdFrom } from '@/lib/logger'

// OpenTelemetry tracing: exports OTLP to the ADOT sidecar (OTEL_EXPORTER_OTLP_ENDPOINT), which forwards to X-Ray.
export function register() {
  registerOTel({ serviceName: process.env.OTEL_SERVICE_NAME ?? 'web-admin' })
}

// Every unhandled server error becomes a structured error log tied to the request's trace id.
export async function onRequestError(
  err: unknown,
  request: { path: string; method: string; headers: Record<string, string | string[] | undefined> },
) {
  const headers = { get: (n: string) => [request.headers[n]].flat()[0] ?? null }
  log('error', err instanceof Error ? err.message : String(err), {
    method: request.method,
    path: request.path,
    status: 500,
    trace_id: traceIdFrom(headers),
  })
}
