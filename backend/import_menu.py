"""Import the shop menu (menu_data/streamhome_menu.json) through the admin API.

Safe to run more than once: items whose name already exists are skipped.

  # inside Docker (backend container):
  docker compose exec backend python import_menu.py
  # or from the host:
  python backend/import_menu.py --api http://localhost:8000 --secret <ADMIN_SECRET>

Add --dry-run to only print what would be added.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_FILE = HERE / "menu_data" / "streamhome_menu.json"


def call(api, secret, method, path, body=None):
    req = urllib.request.Request(
        api.rstrip("/") + path,
        method=method,
        headers={"X-Admin-Secret": secret, "Content-Type": "application/json"},
        data=json.dumps(body).encode() if body is not None else None,
    )
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--api", default=os.getenv("POS_API", "http://localhost:8000"))
    ap.add_argument("--secret", default=os.getenv("ADMIN_SECRET", "admin123"))
    ap.add_argument("--file", default=str(DEFAULT_FILE))
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    items = json.loads(Path(a.file).read_text(encoding="utf-8"))["items"]
    try:
        existing = {m["name"].strip() for m in call(a.api, a.secret, "GET", "/admin/menu")}
    except urllib.error.HTTPError as e:
        sys.exit(f"Cannot read the menu ({e.code}): check --api and --secret / ADMIN_SECRET")
    except urllib.error.URLError as e:
        sys.exit(f"Cannot reach {a.api}: {e.reason}")

    added = skipped = 0
    for it in items:
        if it["name"].strip() in existing:
            skipped += 1
            continue
        payload = {k: it[k] for k in ("name", "price", "station", "category")}
        payload["active"] = 1
        if a.dry_run:
            print(f"would add  {it['category']:<5} {it['price']:>5}  {it['name']}")
        else:
            call(a.api, a.secret, "POST", "/admin/menu", payload)
        added += 1
    verb = "would add" if a.dry_run else "added"
    print(f"{verb} {added} items, skipped {skipped} that already exist (total in file: {len(items)})")


if __name__ == "__main__":
    main()
