output "sns_topic_arn" { value = aws_sns_topic.alerts.arn }
output "dashboard_name" { value = aws_cloudwatch_dashboard.this.dashboard_name }
output "edge_log_group_name" { value = aws_cloudwatch_log_group.edge_functions.name }
output "edge_logger_access_key_id" { value = aws_iam_access_key.edge_logger.id }
output "edge_logger_secret_access_key" {
  value     = aws_iam_access_key.edge_logger.secret
  sensitive = true
}
