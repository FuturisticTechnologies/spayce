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
