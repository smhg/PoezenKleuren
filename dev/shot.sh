#!/bin/sh
# Usage: sh dev/shot.sh "<page>?<query>" out.png [width] [height]
#   sh dev/shot.sh "dev/preview.html?id=proef&mode=both" dev/shots/proef.png 2000 1000
# Headless screenshot with the installed google-chrome (nothing gets installed).
DIR=$(cd "$(dirname "$0")/.." && pwd)
W=${3:-1280}; H=${4:-800}
mkdir -p "$DIR/dev/shots"
google-chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --allow-file-access-from-files \
  --user-data-dir="$(mktemp -d)" --screenshot="$DIR/$2" --window-size="$W,$H" \
  --virtual-time-budget=4000 "file://$DIR/$1" >/dev/null 2>&1
echo "$2"
