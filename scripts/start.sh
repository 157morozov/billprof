#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
exec .venv/bin/python -m uvicorn backend.main:app --no-access-log --host 127.0.0.1 --port "${PORT:-43964}"
