#!/bin/sh
# Renders scripts/icon/icon.svg into the PWA icons (macOS: qlmanage + sips).
set -e
cd "$(dirname "$0")"
qlmanage -t -s 512 -o . icon.svg >/dev/null 2>&1
out=../../public/icons
mkdir -p "$out"
cp icon.svg.png "$out/icon-512.png"
sips -z 192 192 icon.svg.png --out "$out/icon-192.png" >/dev/null
sips -z 180 180 icon.svg.png --out "$out/apple-touch-icon.png" >/dev/null
sips -z 32 32 icon.svg.png --out "$out/favicon-32.png" >/dev/null
rm icon.svg.png
