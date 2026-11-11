# Log groups owned by the monitoring module (app log group lives in modules/service; its retention is set there).
resource "aws_cloudwatch_log_group" "edge_functions" {
  name              = "/spayce/${var.environment}/supabase-edge-functions"
  retention_in_days = var.log_retention_days
}

resource "aws_cloudwatch_log_group" "deployment_events" {
  name              = "/aws/events/${var.name}-ecs-deployments"
  retention_in_days = var.log_retention_days
}

# Counts structured error lines ({"level":"error"}) emitted by web-admin and edge functions.
resource "aws_cloudwatch_log_metric_filter" "app_errors" {
  name           = "${var.name}-app-errors"
  log_group_name = var.app_log_group_name
  pattern        = "{ $.level = \"error\" }"
  metric_transformation {
    name      = "AppErrorLogs"
    namespace = "Spayce/${var.environment}"
    value     = "1"
  }
}

resource "aws_cloudwatch_log_metric_filter" "edge_errors" {
  name           = "${var.name}-edge-errors"
  log_group_name = aws_cloudwatch_log_group.edge_functions.name
  pattern        = "{ $.level = \"error\" }"
  metric_transformation {
    name      = "EdgeFunctionErrorLogs"
    namespace = "Spayce/${var.environment}"
    value     = "1"
  }
}

# Write-only identity used by Supabase edge functions to ship logs (keys go in Supabase function secrets).
resource "aws_iam_user" "edge_logger" {
  name = "${var.name}-edge-logger"
}

resource "aws_iam_user_policy" "edge_logger" {
  user = aws_iam_user.edge_logger.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
      Resource = "${aws_cloudwatch_log_group.edge_functions.arn}:*"
    }]
  })
}

resource "aws_iam_access_key" "edge_logger" {
  user = aws_iam_user.edge_logger.name
}
