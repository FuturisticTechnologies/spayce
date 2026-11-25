variable "name" { type = string }
variable "environment" { type = string }

variable "log_retention_days" {
  type    = number
  default = 365
}

# Wiring from modules/service
variable "alb_arn_suffix" { type = string }
variable "target_group_arn_suffix" { type = string }
variable "cluster_name" { type = string }
variable "service_name" { type = string }
variable "app_log_group_name" { type = string }

# Alert routing
variable "alert_email" { type = string }
variable "slack_webhook_url" {
  type      = string
  default   = ""
  sensitive = true
}

# Alarm thresholds
variable "error_rate_threshold_percent" {
  type    = number
  default = 5
}
variable "http_5xx_threshold" {
  type    = number
  default = 5
}

# Synthetic canary: critical paths (login page, billing API)
variable "canary_endpoints" {
  type = list(object({
    name            = string
    url             = string
    expected_status = number
  }))
}
