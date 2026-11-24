#!/usr/bin/env bash
# Creates/updates the `staging` and `production` GitHub Environments (needs repo admin; gh CLI).
# Usage: REVIEWER_IDS="123,456" bash .github/scripts/setup-github-environments.sh owner/repo
# REVIEWER_IDS = comma-separated numeric GitHub user IDs (gh api users/<login> --jq .id).
set -euo pipefail
repo="${1:?usage: setup-github-environments.sh owner/repo}"
: "${REVIEWER_IDS:?set REVIEWER_IDS to comma-separated GitHub user IDs}"
reviewers=$(echo "$REVIEWER_IDS" | tr ',' '\n' | sed 's/.*/{"type":"User","id":&}/' | paste -sd, -)

# staging: no reviewers, main only
echo '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}' |
  gh api -X PUT "repos/$repo/environments/staging" --input -
# production: required reviewers, no self-approval, main only
echo "{\"reviewers\":[$reviewers],\"prevent_self_review\":true,\"deployment_branch_policy\":{\"protected_branches\":false,\"custom_branch_policies\":true}}" |
  gh api -X PUT "repos/$repo/environments/production" --input -

for env in staging production; do
  gh api -X POST "repos/$repo/environments/$env/deployment-branch-policies" -f name=main -f type=branch >/dev/null 2>&1 || true
done
echo "Environments configured. Add secrets with: gh secret set <NAME> --env <staging|production> --repo $repo"
