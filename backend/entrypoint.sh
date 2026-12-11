#!/usr/bin/env sh
set -e

# init db once
if [ ! -f /data/pos.db ]; then
  echo "No DB found. Seeding..."
  python seed.py
  # move sqlite created in workdir to /data (if any)
  if [ -f ./pos.db ]; then
    mv ./pos.db /data/pos.db
  fi
else
  echo "DB exists. Skip seed."
fi

exec uvicorn main:app --host 0.0.0.0 --port 8000
