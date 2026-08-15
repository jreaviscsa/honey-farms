#!/usr/bin/env bash
# Publish web/ to https://jreaviscsa.github.io/honey-farms/
set -euo pipefail
cd "$(dirname "$0")"
STAGE=$(mktemp -d)
cp -R web/* "$STAGE"/
rm -rf "$STAGE"/assets/img/farm/originals
cp HoneyFarms-Review.html "$STAGE"/review.html
cp /dev/null "$STAGE"/.nojekyll
# keep the landing page from the live branch
git show gh-pages:start.html > "$STAGE"/start.html 2>/dev/null || true
cd "$STAGE"
git init -q && git checkout -qb gh-pages
git config user.email "jreavis@cloudsecurityalliance.org"
git config user.name "James Reavis"
git add -A && git commit -q -m "Update prototype site"
git remote add origin https://github.com/jreaviscsa/honey-farms.git
GIT_TERMINAL_PROMPT=0 git push -q --force origin gh-pages
echo "Deployed. Live in ~30s: https://jreaviscsa.github.io/honey-farms/start.html"
rm -rf "$STAGE"
