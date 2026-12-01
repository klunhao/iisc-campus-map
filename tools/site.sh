#!/bin/sh
# Copies what the published map needs into one folder (default _site): the page, the code, the
# campus data and the three.js files the importmap points at. Run after npm ci.
set -e
OUT=${1:-_site}
rm -rf "$OUT"
mkdir -p "$OUT/node_modules/three/build" "$OUT/node_modules/three/examples/jsm/controls" "$OUT/node_modules/three/examples/jsm/utils"
cp index.html styles.css sw.js manifest.webmanifest "$OUT/"
cp -R icons "$OUT/"
cp -R src "$OUT/"
cp -R campuses "$OUT/"
rm -rf "$OUT"/campuses/*/raw
cp node_modules/three/LICENSE "$OUT/node_modules/three/"
cp node_modules/three/build/three.core.js node_modules/three/build/three.module.js "$OUT/node_modules/three/build/"
cp node_modules/three/examples/jsm/controls/OrbitControls.js node_modules/three/examples/jsm/controls/MapControls.js "$OUT/node_modules/three/examples/jsm/controls/"
cp node_modules/three/examples/jsm/utils/BufferGeometryUtils.js "$OUT/node_modules/three/examples/jsm/utils/"
printf '{"v":"%s"}\n' "$(git rev-parse --short HEAD 2>/dev/null || date +%s)" > "$OUT/version.json"
touch "$OUT/.nojekyll"
echo "site in $OUT"
