#!/bin/sh
# Copies what the published map needs into one folder (default _site): the page, the code, the
# campus data and the three.js files the importmap points at. Run after npm ci.
set -e
OUT=${1:-_site}
rm -rf "$OUT"
mkdir -p "$OUT/data" "$OUT/node_modules/three/build" "$OUT/node_modules/three/examples/jsm/controls" "$OUT/node_modules/three/examples/jsm/utils"
cp index.html styles.css "$OUT/"
cp -R src "$OUT/"
cp data/campus.json data/photos.json data/LICENSE.md "$OUT/data/"
cp -R data/photos "$OUT/data/"
cp node_modules/three/LICENSE "$OUT/node_modules/three/"
cp node_modules/three/build/three.core.js node_modules/three/build/three.module.js "$OUT/node_modules/three/build/"
cp node_modules/three/examples/jsm/controls/OrbitControls.js node_modules/three/examples/jsm/controls/MapControls.js "$OUT/node_modules/three/examples/jsm/controls/"
cp node_modules/three/examples/jsm/utils/BufferGeometryUtils.js "$OUT/node_modules/three/examples/jsm/utils/"
touch "$OUT/.nojekyll"
echo "site in $OUT"
