#!/bin/sh
# Makes dist/Orla-Mac-*.zip. Works on Linux and macOS. Needs: npm ci, zip, and rcodesign (or codesign on a Mac).
# The trackpad part, edge/mac/OrlaEdge.app, comes from edge/mac/build.sh (on a Mac).
# The signature is ad hoc (no Apple account), so macOS asks each user to allow the app one time.
set -e
cd "$(dirname "$0")/.."
SIGN="${RCODESIGN:-rcodesign}"
for a in arm64 x64; do
  npx electron-packager . Orla --platform=darwin --arch=$a --out=dist --overwrite --asar --icon=app/icon.icns --app-bundle-id=np.orla.island --app-category-type=public.app-category.productivity --extend-info=scripts/mac-info.plist --ignore='^/(dist|docs|edge|scripts|test-results|PROJECT.md|\.github)($|/)' --extra-resource=edge/mac/OrlaEdge.app
  D=dist/Orla-darwin-$a
  find "$D/Orla.app/Contents" -name '*.lproj' -type d ! -name 'en.lproj' ! -name 'Base.lproj' -prune -exec rm -r {} +
  if [ "$(uname)" = Darwin ]; then codesign --force --deep --sign - "$D/Orla.app"; else "$SIGN" sign "$D/Orla.app" 2>&1 | tail -1; fi
  [ $a = arm64 ] && N=Apple-chip || N=Intel
  cp "scripts/Read me first (Mac).txt" "$D/Read me first.txt"
  (cd "$D" && zip -qry -9 "../Orla-Mac-$N.zip" Orla.app "Read me first.txt")
done
ls -la dist/*.zip
