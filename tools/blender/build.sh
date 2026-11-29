#!/usr/bin/env bash
# MW-4：Blender headless 產 glb → gltf-transform 壓 Meshopt → public/models/
#   bash tools/blender/build.sh            全部
#   bash tools/blender/build.sh iris       只做 IRIS
#   bash tools/blender/build.sh bodies     只做網格天體
#   bash tools/blender/build.sh life       只做生態資產（MW-20：ships／creatures／locals／iris-parts）
# 需要：blender（/opt/homebrew/bin/blender）、node（npx 會抓 @gltf-transform/cli，不進 package.json）
set -euo pipefail
cd "$(dirname "$0")/../.."
BLENDER="${BLENDER:-blender}"
GT="npx -y @gltf-transform/cli@4"
RAW="$(mktemp -d)"
trap 'rm -rf "$RAW"' EXIT
what="${1:-all}"

pack() { # pack <raw.glb> <out.glb> [meshopt level]：只做不會改節點／材質結構的步驟（不 join、不 dedup：引擎靠節點名稱與獨立材質）
  local tmp="$RAW/$(basename "$2")"
  mkdir -p "$(dirname "$2")"
  $GT resample "$1" "$tmp" >/dev/null
  $GT weld "$tmp" "$tmp" >/dev/null
  $GT meshopt "$tmp" "$2" --level "${3:-medium}" >/dev/null
  printf '  %-44s %6.1f KB\n' "$2" "$(echo "$(wc -c <"$2") / 1024" | bc -l)"
}

if [[ "$what" == all || "$what" == iris ]]; then
  "$BLENDER" -b -P tools/blender/iris.py -- "$RAW" >/dev/null
  pack "$RAW/iris.raw.glb" public/models/guide/iris.glb
fi
if [[ "$what" == all || "$what" == bodies ]]; then
  "$BLENDER" -b -P tools/blender/bodies.py -- "$RAW" >/dev/null
  for name in launchpad beacon signal-station asteroids; do
    pack "$RAW/$name.raw.glb" "public/models/bodies/$name.glb"
  done
fi
if [[ "$what" == all || "$what" == life ]]; then
  # 生態 pack 用 meshopt high（法線、動畫再過一層 filter）：網格多、每個都小，medium 會超過 LIFE.md §3.1 的上限
  for name in ships creatures locals parts; do
    "$BLENDER" -b -P "tools/blender/life/$name.py" -- "$RAW" | grep '^\[mw20\]' || { echo "life/$name.py 失敗"; exit 1; }
  done
  for name in ships creatures locals iris-parts; do
    pack "$RAW/$name.raw.glb" "public/models/life/$name.glb" high
  done
  node tools/blender/check.mjs --manifest
fi
node tools/blender/check.mjs
