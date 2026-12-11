# Backup bucket: versioned, KMS-encrypted, public access blocked, Object Lock retention,
# Standard -> Glacier -> expiry. Lives in the aws.backup provider (separate region/account).
terraform {
  required_providers {
    aws = {
      source                = "hashicorp/aws"
      version               = "~> 5.0"
      configuration_aliases = [aws.backup]
    }
  }
}

variable "name" { type = string }
variable "lock_mode" {
  type    = string
  default = "GOVERNANCE" # COMPLIANCE makes retention unremovable even by root
}
variable "lock_retention_days" {
  type    = number
  default = 30
}
variable "glacier_after_days" {
  type    = number
  default = 30
}
variable "expire_after_days" {
  type    = number
  default = 365
}

data "aws_caller_identity" "backup" { provider = aws.backup }

resource "aws_kms_key" "backup" {
  provider            = aws.backup
  description         = "${var.name} database backups"
  enable_key_rotation = true
}

resource "aws_s3_bucket" "backup" {
  provider            = aws.backup
  bucket              = "${var.name}-db-backups-${data.aws_caller_identity.backup.account_id}"
  object_lock_enabled = true
}

resource "aws_s3_bucket_public_access_block" "backup" {
  provider                = aws.backup
  bucket                  = aws_s3_bucket.backup.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "backup" {
  provider = aws.backup
  bucket   = aws_s3_bucket.backup.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "backup" {
  provider = aws.backup
  bucket   = aws_s3_bucket.backup.id
  rule {
    bucket_key_enabled = true
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.backup.arn
    }
  }
}

resource "aws_s3_bucket_object_lock_configuration" "backup" {
  provider   = aws.backup
  bucket     = aws_s3_bucket.backup.id
  depends_on = [aws_s3_bucket_versioning.backup]
  rule {
    default_retention {
      mode = var.lock_mode
      days = var.lock_retention_days
    }
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "backup" {
  provider   = aws.backup
  bucket     = aws_s3_bucket.backup.id
  depends_on = [aws_s3_bucket_versioning.backup]
  rule {
    id     = "glacier-then-expire"
    status = "Enabled"
    filter {}
    transition {
      days          = var.glacier_after_days
      storage_class = "GLACIER"
    }
    expiration { days = var.expire_after_days }
    noncurrent_version_expiration { noncurrent_days = var.expire_after_days }
    abort_incomplete_multipart_upload { days_after_initiation = 7 }
  }
}

resource "aws_s3_bucket_policy" "backup" {
  provider   = aws.backup
  bucket     = aws_s3_bucket.backup.id
  depends_on = [aws_s3_bucket_public_access_block.backup]
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "DenyInsecureTransport"
      Effect    = "Deny"
      Principal = "*"
      Action    = "s3:*"
      Resource  = [aws_s3_bucket.backup.arn, "${aws_s3_bucket.backup.arn}/*"]
      Condition = { Bool = { "aws:SecureTransport" = "false" } }
    }]
  })
}

output "bucket_name" { value = aws_s3_bucket.backup.bucket }
output "bucket_arn" { value = aws_s3_bucket.backup.arn }
output "kms_key_arn" { value = aws_kms_key.backup.arn }
