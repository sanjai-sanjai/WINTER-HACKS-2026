#!/usr/bin/env bash
# Builds backend/build/ = our source + Linux (manylinux x86_64, Python 3.12) wheels. No Docker needed.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf build && mkdir build
PY="${PY:-.venv/Scripts/python}"
"$PY" -m pip install -q -r requirements.txt -t build \
  --platform manylinux2014_x86_64 --implementation cp --python-version 3.12 --only-binary=:all: --upgrade
cp -r src/* build/
find build -name "__pycache__" -type d -prune -exec rm -rf {} +
du -sh build
