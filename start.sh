#!/usr/bin/env bash
set -euo pipefail

# Always run from the project root directory
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Error: Node.js and npm are required to run Pearl." >&2
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Installing Pearl dependencies..."
  npm install
fi

if [ "${1:-}" = "--build" ]; then
  echo "Building and previewing Pearl..."
  npm run build
  exec npm run preview -- --port 5173
fi

echo "Starting Pearl (http://localhost:5173)..."
exec npm run dev -- --port 5173
