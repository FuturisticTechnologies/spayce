resource "aws_sns_topic" "alerts" {
  name = "${var.name}-alerts"
}

resource "aws_sns_topic_subscription" "email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

# ---- Slack: small Lambda forwards SNS messages to an incoming webhook ----
locals { slack_enabled = var.slack_webhook_url != "" }

data "archive_file" "slack" {
  type        = "zip"
  source_file = "${path.module}/lambda/slack_forwarder.py"
  output_path = "${path.module}/lambda/slack_forwarder.zip"
}

resource "aws_iam_role" "slack" {
  count = local.slack_enabled ? 1 : 0
  name  = "${var.name}-slack-forwarder"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Action = "sts:AssumeRole", Principal = { Service = "lambda.amazonaws.com" } }]
  })
}

resource "aws_iam_role_policy_attachment" "slack_logs" {
  count      = local.slack_enabled ? 1 : 0
  role       = aws_iam_role.slack[0].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_lambda_function" "slack" {
  count            = local.slack_enabled ? 1 : 0
  function_name    = "${var.name}-slack-forwarder"
  role             = aws_iam_role.slack[0].arn
  runtime          = "python3.12"
  handler          = "slack_forwarder.handler"
  filename         = data.archive_file.slack.output_path
  source_code_hash = data.archive_file.slack.output_base64sha256
  timeout          = 10
  # Concurrency cap and X-Ray tracing for the forwarder
  reserved_concurrent_executions = 2
  tracing_config { mode = "Active" }
  environment {
    variables = { SLACK_WEBHOOK_URL = var.slack_webhook_url, ENVIRONMENT = var.environment }
  }
}

resource "aws_lambda_permission" "sns" {
  count         = local.slack_enabled ? 1 : 0
  statement_id  = "AllowSNS"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.slack[0].function_name
  principal     = "sns.amazonaws.com"
  source_arn    = aws_sns_topic.alerts.arn
}

resource "aws_sns_topic_subscription" "slack" {
  count     = local.slack_enabled ? 1 : 0
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "lambda"
  endpoint  = aws_lambda_function.slack[0].arn
}
