#!/usr/bin/env bash
# Builds the installable Millennium theme ZIP and verifies it.
#   scripts/package.sh            → dist/PlayStation-5-Millennium-Theme-v<version>.zip
#   scripts/package.sh --test     → dist/PlayStation-5-Millennium-Theme-TEST-v<version>.zip
#     a private test build: its own folder and name ("PlayStation 5 — TEST <version>") so it sits
#     next to the store version in Millennium → Themes, and no github block, so Millennium never
#     takes it for the store theme or "updates" it over the top. Never published.
# The ZIP holds ONE folder, PlayStation-5-Millennium-Theme/, with skin.json at its root —
# exactly what Millennium expects inside <Steam>/millennium/themes/.
# Developer tool only: users just download the ZIP from GitHub Releases.
set -euo pipefail
cd "$(dirname "$0")/.."
TEST=0; [ "${1:-}" = "--test" ] && TEST=1
NAME="PlayStation-5-Millennium-Theme"
VERSION="$(node -p "require('./skin.json').version")"
[ "$TEST" = 1 ] && NAME="${NAME}-TEST"
OUT="dist/${NAME}-v${VERSION}.zip"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

node scripts/validate.mjs >/dev/null
mkdir -p "$STAGE/$NAME" dist
# theme files only — tests, scripts, CI and screenshots stay in the repository
cp -R skin.json css js fonts README.md CHANGELOG.md LICENSE "$STAGE/$NAME/"
if [ "$TEST" = 1 ]; then
  node -e '
    const fs = require("fs"), f = process.argv[1], s = JSON.parse(fs.readFileSync(f, "utf8"));
    // a different theme in Millennium → Themes, not a variant of the store one: own name (TEST
    // first), own preview images with a TEST BUILD band, own author line and tags, no github link
    const RAW = "https://raw.githubusercontent.com/Blackhagwag/PlayStation-5-Theme/ccr-dae193c8-uek5md/assets/test/";
    s.name = "[TEST] PS5 Theme " + s.version;
    s.author = "Blackhagwag · test build";
    s.description = "PRIVATE TEST BUILD " + s.version + " of the PlayStation 5 theme — for checking an update before it is released. Not the store version.";
    s.tags = ["Test build"];
    s.header_image = RAW + "header.jpg";
    s.splash_image = RAW + "splash.jpg";
    delete s.github;
    delete s.source;
    s.ps5TestBuild = true;
    fs.writeFileSync(f, JSON.stringify(s, null, 2) + "\n");
  ' "$STAGE/$NAME/skin.json"
fi
find "$STAGE" -name '.DS_Store' -delete
rm -f "$OUT"
( cd "$STAGE" && zip -qrX9 "$OLDPWD/$OUT" "$NAME" )

# verify: archive integrity, single top-level folder, and the extracted copy validates
unzip -tq "$OUT" >/dev/null
TOP="$(unzip -Z1 "$OUT" | cut -d/ -f1 | sort -u)"
[ "$TOP" = "$NAME" ] || { echo "unexpected top-level entries: $TOP" >&2; exit 1; }
CHECK="$(mktemp -d)"
unzip -q "$OUT" -d "$CHECK"
node scripts/validate.mjs "$CHECK/$NAME" >/dev/null
rm -rf "$CHECK"
( cd dist && sha256sum "$(basename "$OUT")" > "$(basename "$OUT").sha256" )
echo "$OUT"
echo "files: $(unzip -Z1 "$OUT" | grep -vc '/$')  size: $(du -h "$OUT" | cut -f1)  sha256: $(cut -d' ' -f1 "$OUT.sha256")"
