#!/usr/bin/env bash
# Fails if the Supabase service-role key could reach a public env var or the mobile bundle.
set -u
fail=0
EXCL=(--exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.next --exclude-dir=dist)

echo "1) No NEXT_PUBLIC_*/EXPO_PUBLIC_* variable may be named after the service-role key"
if grep -rnIE "(NEXT_PUBLIC|EXPO_PUBLIC)_[A-Z0-9_]*(SERVICE_?ROLE|SECRET)" "${EXCL[@]}" spayce .github/workflows; then
  fail=1
fi

echo "2) Mobile app must not reference the service-role key"
if grep -rniIE "service[_-]?role" "${EXCL[@]}" spayce/mobile; then
  fail=1
fi

echo "3) Client components in web-admin must not reference the service-role key"
while IFS= read -r f; do
  if grep -qE "^['\"]use client['\"]" "$f" && grep -qiE "service[_-]?role" "$f"; then
    echo "$f"; fail=1
  fi
done < <(grep -rliIE "service[_-]?role" "${EXCL[@]}" --include=*.ts --include=*.tsx spayce/web-admin)

echo "4) CI workflows must never be given the service-role key as a secret"
# Allow-listed: the web-admin Terraform deploy job needs the key to seed the SSM SecureString (SPA-610).
if grep -rnIE "secrets\.[A-Z0-9_]*SERVICE_?ROLE" .github/workflows | grep -v "^\.github/workflows/web-admin-deploy-env\.yml:"; then
  fail=1
fi

if [ "$fail" -ne 0 ]; then echo "FAILED: service-role key exposure risk"; exit 1; fi
echo "OK"
