#!/bin/bash
# Render a three.js comp in chunks at concurrency 1 (higher concurrency glitches under swangle), skipping chunks
# that already exist, then join them losslessly. usage: render_chunks.sh <Comp> <outdir> <total_frames> [chunk] [out.mp4]
set -u
COMP=$1; DIR=$2; TOTAL=$3; CH=${4:-300}; OUT=${5:-$DIR/$COMP.mp4}
cd /home/user/short-animated-film; mkdir -p "$DIR"
for ((a=0; a<TOTAL; a+=CH)); do
  b=$((a+CH-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  f=$(printf "%s/c%05d.mp4" "$DIR" $a)
  [ -s "$f" ] && continue
  t0=$(date +%s)
  TMPDIR=/home/user/work/tmp npx remotion render src/index.ts "$COMP" "$f.part.mp4" --frames=$a-$b --gl=swangle \
    --browser-executable=/opt/pw-browsers/chromium --codec=h264 --crf=16 --muted --timeout=600000 --concurrency=1 --log=error \
    && mv "$f.part.mp4" "$f" && echo "chunk $a-$b done in $(( $(date +%s)-t0 ))s" || { echo "chunk $a-$b FAILED"; exit 1; }
done
ls "$DIR"/c*.mp4 | sort | sed "s|^|file '|; s|$|'|" > "$DIR/list.txt"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$DIR/list.txt" -c copy "$OUT" && echo "ALLDONE $OUT"
