export const dynamic = 'force-dynamic'

// Liveness probe for the ALB / ECS health check. Public, no auth, no dependencies.
export function GET() {
  return Response.json({ status: 'ok' })
}
