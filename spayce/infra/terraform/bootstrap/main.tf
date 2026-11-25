# One-time bootstrap (run locally by an admin with local state, or import later):
# creates the shared remote-state backend and the GitHub OIDC roles used by CI.
terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}

variable "region" {
  type    = string
  default = "eu-west-2"
}
variable "state_bucket" { type = string }
variable "lock_table" {
  type    = string
  default = "spayce-terraform-locks"
}
variable "github_repo" {
  type        = string
  description = "owner/repo allowed to assume the CI roles"
}

provider "aws" { region = var.region }

resource "aws_s3_bucket" "state" {
  bucket = var.state_bucket
}

resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "state" {
  bucket = aws_s3_bucket.state.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "aws:kms" }
  }
}

resource "aws_s3_bucket_public_access_block" "state" {
  bucket                  = aws_s3_bucket.state.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_dynamodb_table" "locks" {
  name         = var.lock_table
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "LockID"
  attribute {
    name = "LockID"
    type = "S"
  }
}

resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
  # Thumbprint is ignored by AWS for GitHub's OIDC (trusted CA), but the argument is required.
  thumbprint_list = ["6938fd4d98bab03faadb97b34396831e3780aea1"]
}

locals {
  oidc_arn = aws_iam_openid_connect_provider.github.arn
  trust_subs = {
    plan       = ["repo:${var.github_repo}:pull_request"]
    staging    = ["repo:${var.github_repo}:environment:staging"]
    production = ["repo:${var.github_repo}:environment:production"]
  }
  trust = {
    for k, subs in local.trust_subs : k => jsonencode({
      Version = "2012-10-17"
      Statement = [{
        Effect    = "Allow"
        Principal = { Federated = local.oidc_arn }
        Action    = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = { "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com" }
          StringLike   = { "token.actions.githubusercontent.com:sub" = subs }
        }
      }]
    })
  }
}

# PR plans: read-only on infrastructure, plus state read and lock write.
resource "aws_iam_role" "plan" {
  name               = "spayce-web-admin-plan"
  assume_role_policy = local.trust["plan"]
}

resource "aws_iam_role_policy_attachment" "plan_readonly" {
  role       = aws_iam_role.plan.name
  policy_arn = "arn:aws:iam::aws:policy/ReadOnlyAccess"
}

resource "aws_iam_role_policy" "plan_state" {
  role = aws_iam_role.plan.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["s3:GetObject", "s3:ListBucket"], Resource = [aws_s3_bucket.state.arn, "${aws_s3_bucket.state.arn}/*"] },
      { Effect = "Allow", Action = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:DeleteItem"], Resource = aws_dynamodb_table.locks.arn },
    ]
  })
}

# Apply roles: one per GitHub environment (production is gated by required reviewers).
# AdministratorAccess keeps the first iteration simple; narrow it once the resource set settles.
resource "aws_iam_role" "apply" {
  for_each           = toset(["staging", "production"])
  name               = "spayce-web-admin-apply-${each.key}"
  assume_role_policy = local.trust[each.key]
}

resource "aws_iam_role_policy_attachment" "apply" {
  for_each   = aws_iam_role.apply
  role       = each.value.name
  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
}

output "plan_role_arn" { value = aws_iam_role.plan.arn }
output "apply_role_arns" { value = { for k, r in aws_iam_role.apply : k => r.arn } }
output "backend_config" {
  value = "bucket=${aws_s3_bucket.state.id} region=${var.region} dynamodb_table=${aws_dynamodb_table.locks.name} encrypt=true"
}
