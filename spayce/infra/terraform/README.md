# web-admin infrastructure (Terraform)

Layout: `bootstrap/` (state bucket, lock table, GitHub OIDC roles; applied once by an admin),
`modules/` (network, ecr, service = ECS Fargate + ALB, edge = ACM + CloudFront + Route 53),
`envs/staging` and `envs/production` (one root + remote state key each).

Setup once: apply `bootstrap/`, then set per environment in GitHub:
- repo/env variables: `AWS_REGION`, `TF_STATE_BUCKET`, `TF_LOCK_TABLE`, `AWS_PLAN_ROLE_ARN` (repo), `AWS_APPLY_ROLE_ARN` (per environment)
- env secret: `SUPABASE_SERVICE_ROLE_KEY`; edit `envs/<env>/terraform.tfvars` with real domain, zone and Supabase values.

Deploy flow (`.github/workflows/web-admin-deploy.yml`): build image -> push to ECR -> write tag to SSM -> `terraform apply`.
ECS waits for steady state; the deployment circuit breaker rolls back to the previous task definition if health checks fail.
The ALB only accepts CloudFront traffic carrying a secret origin header; `/api/health` is the probe.

## Monitoring (`modules/monitoring`, instantiated identically in both envs)
- Log groups with retention, CloudWatch dashboard `<name>` (latency, errors, health, canary, ECS deployment events), alarms (5xx, error rate, unhealthy hosts, error logs, canary) -> SNS `<name>-alerts` -> email, plus Slack when `TF_VAR_slack_webhook_url` is set.
- Canary `rate(1 minute)` checks `/login` and the Supabase `wallet` edge function; alarms evaluate over 2 minutes, so an outage alerts well inside 5 minutes.
- Tracing: web-admin sends OpenTelemetry (OTLP) to an ADOT sidecar that exports to X-Ray. Logs carry `trace_id`; alarm -> dashboard "Recent errors" -> `trace_id` -> X-Ray trace.
- Edge functions ship logs to the `edge_log_group_name` group. After apply, set Supabase function secrets `AWS_REGION`, `CW_LOG_GROUP`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` from the `edge_*` outputs.
- Confirm the SNS email subscription after first apply.

