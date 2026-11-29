#!/bin/bash
# Makes the small square copies the record crate uses (covers/sm/<slug>.jpg).
# Run it again whenever you add or replace a cover:
#   bash assets/projects/covers/make-thumbs.sh
# (from the AboutTori folder). Uses macOS's built-in `sips`.
cd "$(dirname "$0")" || exit 1
mkdir -p sm
make() {   # make <source image> <slug>
  src="$1"; out="sm/$2.jpg"
  w=$(sips -g pixelWidth "$src" | awk '/pixelWidth/ {print $2}')
  h=$(sips -g pixelHeight "$src" | awk '/pixelHeight/ {print $2}')
  if [ "$w" -gt "$h" ]; then side=$h; else side=$w; fi
  [ "$side" -gt 720 ] && side=720
  if [ "$w" -gt "$h" ]; then sips --resampleHeight "$side" "$src" --out "$out.tmp.png" -s format png >/dev/null
  else sips --resampleWidth "$side" "$src" --out "$out.tmp.png" -s format png >/dev/null; fi
  sips -c "$side" "$side" "$out.tmp.png" -s format jpeg -s formatOptions 82 --out "$out" >/dev/null
  rm -f "$out.tmp.png"
  echo "made $out"
}
for f in *.jpg *.jpeg *.png *.webp; do
  [ -e "$f" ] || continue
  make "$f" "${f%.*}"
done
# Subharmonic's cover lives in assets/images
[ -e ../../images/subharmonic.webp ] && make ../../images/subharmonic.webp subharmonic
