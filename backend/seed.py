from db import engine, SessionLocal, Base
from models import Table, MenuItem, AddonPrice
import secrets

def run():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    if db.query(Table).count() == 0:
        for i in range(1, 16):
            t = Table(name=f"Table {i}", token=secrets.token_urlsafe(12))
            db.add(t)

    if db.query(MenuItem).count() == 0:
        items = [
            ("Fried Rice", 60, "KITCHEN", "FOOD"),
            ("Basil Chicken", 65, "KITCHEN", "FOOD"),
            ("Soda", 15, "BAR", "DRINK"),
            ("Iced Tea", 40, "BAR", "DRINK"),
        ]
        for name, price, station, category in items:
            db.add(MenuItem(name=name, price=price, station=station, category=category))

    # ensure addon prices row exists
    if db.query(AddonPrice).count() == 0:
        db.add(AddonPrice(special=0.0, fried_egg=0.0, omelette=0.0, snack_special=0.0))

    db.commit()
    db.close()
    print("Seed done. Tables=15, menu items=4")

if __name__ == "__main__":
    run()
