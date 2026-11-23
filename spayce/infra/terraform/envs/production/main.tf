terraform {
  required_version = ">= 1.6"
  required_providers {
    aws     = { source = "hashicorp/aws", version = "~> 5.0" }
    random  = { source = "hashicorp/random", version = "~> 3.6" }
    archive = { source = "hashicorp/archive", version = "~> 2.4" }
  }
  backend "s3" {
    key = "web-admin/production/terraform.tfstate"
    # bucket, region, dynamodb_table, encrypt: passed via -backend-config=backend.hcl
  }
}

variable "region" {
  type    = string
  default = "eu-west-2"
}
variable "domain_name" { type = string }
variable "hosted_zone_id" { type = string }
variable "supabase_url" { type = string }
variable "supabase_anon_key" { type = string }
variable "supabase_service_role_key" {
  type      = string
  sensitive = true
  default   = "unset" # real value only supplied on apply; ignored by plan (see modules/service)
}
variable "alert_email" { type = string }
variable "slack_webhook_url" {
  type      = string
  default   = ""
  sensitive = true # supplied via TF_VAR_slack_webhook_url; empty disables Slack
}
variable "desired_count" {
  type    = number
  default = 2
}

provider "aws" {
  region = var.region
  default_tags {
    tags = { Project = "spayce", Service = "web-admin", Environment = "production", ManagedBy = "terraform" }
  }
}

provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"
}

locals { name = "spayce-web-admin-production" }

module "network" {
  source = "../../modules/network"
  name   = local.name
}

module "ecr" {
  source = "../../modules/ecr"
  name   = local.name
}

module "service" {
  source                    = "../../modules/service"
  name                      = local.name
  vpc_id                    = module.network.vpc_id
  public_subnet_ids         = module.network.public_subnet_ids
  private_subnet_ids        = module.network.private_subnet_ids
  repository_url            = module.ecr.repository_url
  repository_arn            = module.ecr.repository_arn
  desired_count             = var.desired_count
  supabase_url              = var.supabase_url
  supabase_anon_key         = var.supabase_anon_key
  supabase_service_role_key = var.supabase_service_role_key
}

module "edge" {
  source        = "../../modules/edge"
  providers     = { aws.us_east_1 = aws.us_east_1 }
  domain_name   = var.domain_name
  zone_id       = var.hosted_zone_id
  origin_domain = module.service.alb_dns_name
  origin_secret = module.service.origin_secret
}

module "monitoring" {
  source                  = "../../modules/monitoring"
  name                    = local.name
  environment             = "production"
  alb_arn_suffix          = module.service.alb_arn_suffix
  target_group_arn_suffix = module.service.target_group_arn_suffix
  cluster_name            = module.service.cluster_name
  service_name            = module.service.service_name
  app_log_group_name      = module.service.log_group_name
  alert_email             = var.alert_email
  slack_webhook_url       = var.slack_webhook_url
  canary_endpoints = [
    { name = "login", url = "https://${var.domain_name}/login", expected_status = 200 },
    { name = "billing-api", url = "${var.supabase_url}/functions/v1/wallet", expected_status = 401 }, # unauthenticated call must be rejected, proving the function is up
  ]
}

output "url" { value = module.edge.url }
output "ecr_repository_url" { value = module.ecr.repository_url }
output "cluster_name" { value = module.service.cluster_name }
output "service_name" { value = module.service.service_name }
output "monitoring_dashboard" { value = module.monitoring.dashboard_name }
output "alerts_topic_arn" { value = module.monitoring.sns_topic_arn }
output "edge_log_group_name" { value = module.monitoring.edge_log_group_name }
output "edge_logger_access_key_id" { value = module.monitoring.edge_logger_access_key_id }
output "edge_logger_secret_access_key" {
  value     = module.monitoring.edge_logger_secret_access_key
  sensitive = true
}
