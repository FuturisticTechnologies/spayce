#!/usr/bin/env bash
# Verifies supabase/migrations filenames: <14-digit timestamp>_name.sql, unique versions,
# and strictly ordered. If BASE_REF is set, new migrations must also be newer than every
# migration already on that ref (no out-of-order timestamps).
set -euo pipefail

dir="$(cd "$(dirname "$0")/../migrations" && pwd)"
fail=0

mapfile -t files < <(ls "$dir" | sort)
prev=""
for f in "${files[@]}"; do
  if [[ ! "$f" =~ ^([0-9]{14})_[a-z0-9_]+\.sql$ ]]; then
    echo "::error::Invalid migration filename: $f"; fail=1; continue
  fi
  v="${BASH_REMATCH[1]}"
  if [[ -n "$prev" && ! "$v" > "$prev" ]]; then
    echo "::error::Migration version $v ($f) is duplicate or not strictly after $prev"; fail=1
  fi
  prev="$v"
done

if [[ -n "${BASE_REF:-}" ]]; then
  base_max="$(git ls-tree --name-only "$BASE_REF" -- "spayce/supabase/migrations/" | xargs -rn1 basename | sort | tail -n1 | cut -c1-14)"
  if [[ -n "$base_max" ]]; then
    for f in "${files[@]}"; do
      v="${f:0:14}"
      if git cat-file -e "$BASE_REF:spayce/supabase/migrations/$f" 2>/dev/null; then continue; fi
      if [[ ! "$v" > "$base_max" ]]; then
        echo "::error::New migration $f is not newer than latest on base ($base_max)"; fail=1
      fi
    done
  fi
fi

exit $fail
