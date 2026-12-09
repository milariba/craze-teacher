#!/usr/bin/env bash
set -euo pipefail

RAW_DIR="$(cd "$(dirname "$0")/.." && pwd)/raw_assets/audio"
OUT_DIR="$(cd "$(dirname "$0")/.." && pwd)/public/assets/audio"
mkdir -p "$OUT_DIR"

# Process each raw track: normalize loudness (-14 LUFS), trim to clean loop length,
# gentle fade-in/out for seamless loop, and encode to lightweight 128kbps MP3.
process_track() {
  local name="$1"
  local max_sec="$2"
  local src=""
  for ext in wav mp3 m4a ogg webm flac; do
    if [ -f "$RAW_DIR/${name}.${ext}" ]; then
      src="$RAW_DIR/${name}.${ext}"
      break
    fi
  done
  if [ -z "$src" ]; then
    echo "[SKIP] audio not found: $name"
    return
  fi

  local fade_out_start
  fade_out_start=$(python3 -c "print(max(1.0, ${max_sec} - 1.5))")
  ffmpeg -y -i "$src" \
    -t "$max_sec" \
    -af "loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:st=0:d=0.4,afade=t=out:st=${fade_out_start}:d=1.5" \
    -codec:a libmp3lame -b:a 128k -ar 44100 \
    "$OUT_DIR/${name}.mp3" >/dev/null 2>&1
  local kb
  kb=$(du -k "$OUT_DIR/${name}.mp3" | awk '{print $1}')
  echo "[OK] audio public/assets/audio/${name}.mp3 (${kb} KB)"
}

process_track "bgm-stage" 56
process_track "bgm-boss" 56
process_track "bgm-endless" 56
process_track "bgm-victory" 28
