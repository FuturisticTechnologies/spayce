terraform {
  required_version = ">= 1.6"
  required_providers {
    aws    = { source = "hashicorp/aws", version = "~> 5.0" }
    random = { source = "hashicorp/random", version = "~> 3.6" }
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

output "url" { value = module.edge.url }
output "ecr_repository_url" { value = module.ecr.repository_url }
output "cluster_name" { value = module.service.cluster_name }
output "service_name" { value = module.service.service_name }
