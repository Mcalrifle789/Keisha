#!/usr/bin/env bash
# Launcher for Keisha (macOS/Linux). Builds on first run if needed.
cd "$(dirname "$0")" || exit 1
[ -d node_modules ] || npm install || exit 1
[ -f dist/cli.js ] || npm run build || exit 1
exec node bin/keisha.js "$@"
