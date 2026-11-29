#!/bin/bash
# Downloads the case-study images from Tori's Notion portfolio into this folder
# and shrinks them to max 1800px wide. Run from anywhere:
#   bash assets/projects/fetch-images.sh
cd "$(dirname "$0")" || exit 1
ok=0; fail=0
while read -r path url; do
  [ -z "$path" ] && continue
  mkdir -p "$(dirname "$path")"
  if [ -s "$path" ]; then ok=$((ok+1)); continue; fi
  if curl -fsSL --retry 2 -o "$path" "$url"; then
    case "$path" in *.jpg|*.png) sips -Z 1800 "$path" >/dev/null 2>&1 ;; esac
    ok=$((ok+1)); echo "✓ $path"
  else
    fail=$((fail+1)); rm -f "$path"; echo "✗ $path"
  fi
done < manifest.txt
echo "done: $ok ok, $fail failed"
