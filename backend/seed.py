from db import engine, SessionLocal, Base
from models import Table, MenuItem, AddonPrice
import json
import secrets
from pathlib import Path

def run():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if db.query(Table).count() == 0:
        for i in range(1, 16):
            t = Table(name=f"Table {i}", token=secrets.token_urlsafe(12))
            db.add(t)

    if db.query(MenuItem).count() == 0:
        # fresh install: load the shop menu (same data as import_menu.py)
        data = json.loads((Path(__file__).resolve().parent / "menu_data" / "streamhome_menu.json").read_text(encoding="utf-8"))
        for it in data["items"]:
            db.add(MenuItem(name=it["name"], price=it["price"], station=it["station"], category=it["category"]))

    # ensure addon prices row exists
    if db.query(AddonPrice).count() == 0:
        db.add(AddonPrice(special=0.0, fried_egg=0.0, omelette=0.0, snack_special=0.0))

    db.commit()
    db.close()
    print("Seed done.")

if __name__ == "__main__":
    run()
