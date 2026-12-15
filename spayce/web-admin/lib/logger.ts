// Structured JSON logs (one object per line) so CloudWatch metric filters and Logs Insights can query fields.
type Level = 'info' | 'warn' | 'error'

export function traceIdFrom(headers: { get(name: string): string | null }): string | undefined {
  // ALB adds X-Amzn-Trace-Id (Root=1-...); it matches the X-Ray trace id format.
  return headers.get('x-amzn-trace-id')?.match(/Root=([^;]+)/)?.[1]
}

export function log(level: Level, msg: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ level, msg, service: 'web-admin', ts: new Date().toISOString(), ...fields })
  if (level === 'error') console.error(line)
  else console.log(line)
}
