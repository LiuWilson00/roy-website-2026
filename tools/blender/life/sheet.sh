#!/usr/bin/env bash
# MW-25：sheet.mjs 截完之後拼成一張 4×4 的對照表。  bash tools/blender/life/sheet.sh <資料夾> <輸出.jpg> [Node …]
set -euo pipefail
dir="$1"; out="$2"; shift 2
node "$(dirname "$0")/sheet.mjs" "$dir" "$@" >/dev/null
( cd "$dir" && ffmpeg -y -loglevel error -pattern_type glob -i '*.jpg' -vf "scale=400:400,tile=4x4" -frames:v 1 -q:v 4 "$out" )
