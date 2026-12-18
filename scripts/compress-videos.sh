#!/usr/bin/env bash
# Готовит ролики доставок для сайта из тяжёлых исходников (400–600 МБ).
#
#   ./scripts/compress-videos.sh <исходник> <имя> [начало_тизера] [длина_тизера]
#   ./scripts/compress-videos.sh ~/Downloads/palisade.mov reel-1 00:00:12 8
#
# В папке videos/ появятся три файла:
#   reel-1-teaser.mp4  — 8 с без звука, 720 px по ширине, ~1,5–3 МБ: крутится в карточке
#   reel-1.jpg         — обложка (первый кадр тизера)
#   reel-1.mp4         — полное видео, 1080 px по ширине, со звуком: открывается в плеере
# После этого впишите пути в атрибуты карточки в index.html:
#   data-teaser="videos/reel-1-teaser.mp4" data-poster="videos/reel-1.jpg" data-full="videos/reel-1.mp4"
#
# Нужен ffmpeg: brew install ffmpeg
set -euo pipefail

if [[ $# -lt 2 ]]; then
  sed -n '2,15p' "$0"; exit 1
fi
command -v ffmpeg >/dev/null || { echo "Нужен ffmpeg: brew install ffmpeg"; exit 1; }

SRC="$1"; NAME="$2"; START="${3:-00:00:00}"; LEN="${4:-8}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/videos"
mkdir -p "$OUT"

# Масштаб по короткой стороне — работает и для вертикальных, и для горизонтальных роликов
scale() { echo "scale='if(gt(iw,ih),-2,min($1,iw))':'if(gt(iw,ih),min($1,ih),-2)'"; }

echo "→ Тизер ($LEN с с $START)…"
ffmpeg -hide_banner -loglevel error -y -ss "$START" -t "$LEN" -i "$SRC" \
  -vf "$(scale 720),fps=30" -an \
  -c:v libx264 -preset slow -crf 28 -profile:v high -pix_fmt yuv420p -movflags +faststart \
  "$OUT/$NAME-teaser.mp4"

echo "→ Обложка…"
ffmpeg -hide_banner -loglevel error -y -i "$OUT/$NAME-teaser.mp4" -frames:v 1 -q:v 3 "$OUT/$NAME.jpg"

echo "→ Полное видео (это займёт несколько минут)…"
ffmpeg -hide_banner -loglevel error -y -i "$SRC" \
  -vf "$(scale 1080),fps=30" \
  -c:v libx264 -preset slow -crf 25 -maxrate 4M -bufsize 8M -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 128k -ac 2 -movflags +faststart \
  "$OUT/$NAME.mp4"

echo
ls -lh "$OUT/$NAME-teaser.mp4" "$OUT/$NAME.jpg" "$OUT/$NAME.mp4" | awk '{print $5"\t"$9}'
echo
echo "Вставьте в карточку в index.html:"
echo "  data-teaser=\"videos/$NAME-teaser.mp4\" data-poster=\"videos/$NAME.jpg\" data-full=\"videos/$NAME.mp4\""
