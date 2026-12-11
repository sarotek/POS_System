from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel, Field
from typing import List, Optional
import secrets
from datetime import datetime, date, timedelta
from pathlib import Path
import os, uuid

from db import get_db, engine, Base
from models import Table, MenuItem, Order, OrderItem, Ticket, Payment, AddonPrice, Addon, Setting

Base.metadata.create_all(bind=engine)

# --- lightweight migration: ensure menu_items.category exists ---
from sqlalchemy import text
from sqlalchemy import inspect
insp = inspect(engine)
cols = []
try:
    cols = [c['name'] if isinstance(c, dict) else c.name for c in insp.get_columns('menu_items')]
except Exception:
    cols = []
if 'category' not in cols:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE menu_items ADD COLUMN category VARCHAR DEFAULT 'FOOD'"))

# ensure menu_items.image_path exists
try:
    m_cols = [c['name'] if isinstance(c, dict) else c.name for c in insp.get_columns('menu_items')]
except Exception:
    m_cols = []
if 'image_path' not in m_cols:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE menu_items ADD COLUMN image_path VARCHAR"))

# ensure addon_prices.snack_special exists
try:
    a_cols = [c['name'] if isinstance(c, dict) else c.name for c in insp.get_columns('addon_prices')]
except Exception:
    a_cols = []
if 'snack_special' not in a_cols:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE addon_prices ADD COLUMN snack_special FLOAT DEFAULT 0.0"))

# ensure order_items.kitchen_status / created_at exist (kitchen board)
try:
    oi_cols = [c['name'] if isinstance(c, dict) else c.name for c in insp.get_columns('order_items')]
except Exception:
    oi_cols = []
if oi_cols and 'kitchen_status' not in oi_cols:
    with engine.begin() as conn:
        # items that already exist are treated as served so the board starts clean
        conn.execute(text("ALTER TABLE order_items ADD COLUMN kitchen_status VARCHAR DEFAULT 'PENDING'"))
        conn.execute(text("UPDATE order_items SET kitchen_status = 'SERVED'"))
if oi_cols and 'created_at' not in oi_cols:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE order_items ADD COLUMN created_at DATETIME"))

KITCHEN_FLOW = ["PENDING", "COOKING", "READY", "SERVED"]

app = FastAPI(title="Restaurant POS API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# static media mount
MEDIA_DIR = Path(os.getenv("MEDIA_DIR", "/data/media"))
MEDIA_DIR.mkdir(parents=True, exist_ok=True)
from fastapi.staticfiles import StaticFiles
app.mount("/media", StaticFiles(directory=str(MEDIA_DIR)), name="media")

# --- Admin auth ---
ADMIN_SECRET = os.getenv("ADMIN_SECRET", "admin123")

def require_admin(request: Request):
    sec = request.headers.get("x-admin-secret") or request.headers.get("X-Admin-Secret")
    if not sec or sec != ADMIN_SECRET:
        raise HTTPException(status_code=401, detail="Admin authentication required")

# ---------- Schemas ----------
class QrItemIn(BaseModel):
    menu_item_id: int
    qty: int = 1
    note: str = ""
    addons: Optional[List[str]] = None  # SPECIAL | FRIED_EGG | OMELETTE
    addon_ids: Optional[List[int]] = None

class QrOrderIn(BaseModel):
    table_token: str
    items: List[QrItemIn]

class PayIn(BaseModel):
    method: str   # CASH | PROMPTPAY
    amount: float

class MenuItemIn(BaseModel):
    name: str
    price: float = Field(ge=0)
    station: str  # KITCHEN | BAR
    category: str = "FOOD"  # FOOD | DRINK | SNACK
    active: int = 1
    image_path: Optional[str] = None

class MenuItemUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    station: Optional[str] = None
    category: Optional[str] = None
    active: Optional[int] = None
    image_path: Optional[str] = None

class AddonsOut(BaseModel):
    special: float
    fried_egg: float
    omelette: float
    snack_special: float

class AddonsPatch(BaseModel):
    special: Optional[float] = None
    fried_egg: Optional[float] = None
    omelette: Optional[float] = None
    snack_special: Optional[float] = None

class AddonItemIn(BaseModel):
    name: str
    price: float
    category: str  # FOOD | DRINK | SNACK
    active: int = 1

class AddonItemPatch(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    active: Optional[int] = None

class ReportOut(BaseModel):
    period: str
    start: str
    end: str
    food_total: float
    drink_total: float
    grand_total: float

class ReportItem(BaseModel):
    name: str
    qty: int
    amount: float

class ReportDetailsOut(BaseModel):
    period: str
    start: str
    end: str
    totals: dict
    food: List[ReportItem]
    drink: List[ReportItem]
    snack: List[ReportItem]

# Tables admin schemas
class TableIn(BaseModel):
    name: str

class TablePatch(BaseModel):
    name: Optional[str] = None
    regen_token: Optional[bool] = None

# ---------- Helpers ----------
def get_or_create_open_order(db: Session, table_id: int, channel: str):
    order = db.query(Order).filter(Order.table_id == table_id, Order.status == "OPEN").first()
    if order:
        return order
    order = Order(table_id=table_id, status="OPEN", channel=channel, created_at=datetime.utcnow())
    db.add(order)
    db.flush()
    return order

def build_ticket_text(table_name: str, order_id: int, station: str, items: List[OrderItem]):
    lines = []
    lines.append(f"ORDER #{order_id}  {table_name}")
    lines.append(f"STATION: {station}")
    lines.append("-" * 32)
    for it in items:
        lines.append(f"{it.qty} x {it.menu_item.name}  ({it.unit_price:.0f})")
        if it.note:
            lines.append(f"  * {it.note}")
    lines.append("-" * 32)
    lines.append(datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S"))
    return "\n".join(lines)

def get_addon_prices(db: Session) -> AddonPrice:
    row = db.query(AddonPrice).first()
    if not row:
        row = AddonPrice(special=0.0, fried_egg=0.0, omelette=0.0)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row

def calc_addon_surcharge(addons: Optional[List[str]], prices: AddonPrice, menu_category: Optional[str]) -> float:
    if not addons:
        return 0.0
    total = 0.0
    for a in addons:
        key = a.upper()
        if key == "SPECIAL":
            if (menu_category or "").upper() == "SNACK":
                total += prices.snack_special
            else:
                total += prices.special
        elif key == "FRIED_EGG":
            total += prices.fried_egg
        elif key == "OMELETTE":
            total += prices.omelette
    return total

def load_selected_addons(db: Session, addon_ids: Optional[List[int]], addon_names: Optional[List[str]]) -> List[Addon]:
    q = db.query(Addon).filter(Addon.active == 1)
    if addon_ids:
        q = q.filter(Addon.id.in_(addon_ids))
        return q.all()
    if addon_names:
        q = q.filter(Addon.name.in_([x for x in addon_names]))
        return q.all()
    return []

def join_note(addon_names: List[str], note: Optional[str]) -> str:
    parts = []
    if addon_names:
        parts.append("+ " + ", ".join(addon_names))
    if note and note.strip():
        parts.append(note.strip())
    return " | ".join(parts)

def item_out(it: OrderItem):
    return {
        "id": it.id,
        "name": it.menu_item.name,
        "station": it.menu_item.station,
        "qty": it.qty,
        "unit_price": it.unit_price,
        "note": it.note,
        "line_total": it.qty * it.unit_price,
        "kitchen_status": it.kitchen_status or "PENDING",
        "created_at": it.created_at.isoformat() if it.created_at else None,
    }

# ---------- Public: QR ----------
@app.post("/qr/orders")
def create_qr_order(payload: QrOrderIn, db: Session = Depends(get_db)):
    table = db.query(Table).filter(Table.token == payload.table_token).first()
    if not table:
        raise HTTPException(status_code=404, detail="Invalid table token")

    order = get_or_create_open_order(db, table.id, channel="QR")

    kitchen_items = []
    bar_items = []

    prices = get_addon_prices(db)
    for i in payload.items:
        menu = db.query(MenuItem).filter(MenuItem.id == i.menu_item_id, MenuItem.active == 1).first()
        if not menu:
            raise HTTPException(status_code=404, detail=f"Menu item not found: {i.menu_item_id}")
        selected = load_selected_addons(db, getattr(i, 'addon_ids', None), getattr(i, 'addons', None))
        surcharge_names = [a.name for a in selected]
        if not selected and i.addons:
            # legacy fallback to static prices map
            pass
        surcharge = sum([a.price for a in selected]) if selected else calc_addon_surcharge(i.addons, prices, getattr(menu, 'category', None))
        note_txt = join_note(surcharge_names, i.note)
        oi = OrderItem(
            order_id=order.id,
            menu_item_id=menu.id,
            qty=max(1, i.qty),
            note=note_txt,
            unit_price=menu.price + surcharge
        )
        db.add(oi)
        db.flush()
        db.refresh(oi)

        if menu.station == "KITCHEN":
            kitchen_items.append(oi)
        else:
            bar_items.append(oi)

    if kitchen_items:
        txt = build_ticket_text(table.name, order.id, "KITCHEN", kitchen_items)
        db.add(Ticket(order_id=order.id, station="KITCHEN", type="NEW", payload=txt))
    if bar_items:
        txt = build_ticket_text(table.name, order.id, "BAR", bar_items)
        db.add(Ticket(order_id=order.id, station="BAR", type="NEW", payload=txt))

    db.commit()
    return {"ok": True, "order_id": order.id, "item_ids": [x.id for x in kitchen_items + bar_items]}

# ---------- POS ----------
@app.get("/pos/tables")
def list_tables(db: Session = Depends(get_db)):
    tables = db.query(Table).order_by(Table.id).all()
    out = []
    for t in tables:
        open_order = db.query(Order).filter(Order.table_id == t.id, Order.status == "OPEN").first()
        out.append({
            "id": t.id,
            "name": t.name,
            "has_open_order": open_order is not None,
            "open_order_id": open_order.id if open_order else None
        })
    return out

@app.get("/pos/orders/{order_id}")
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    items = []
    subtotal = 0.0
    for it in order.items:
        subtotal += it.qty * it.unit_price
        items.append(item_out(it))

    return {
        "id": order.id,
        "table": order.table.name,
        "status": order.status,
        "items": items,
        "subtotal": subtotal,
        "service_charge": 0.0,
        "vat": 0.0,
        "total": subtotal
    }

@app.post("/pos/orders/{table_id}/add-item")
def pos_add_item(table_id: int, item: QrItemIn, db: Session = Depends(get_db)):
    table = db.query(Table).filter(Table.id == table_id).first()
    if not table:
        raise HTTPException(status_code=404, detail="Table not found")

    order = get_or_create_open_order(db, table.id, channel="POS")

    menu = db.query(MenuItem).filter(MenuItem.id == item.menu_item_id, MenuItem.active == 1).first()
    if not menu:
        raise HTTPException(status_code=404, detail="Menu item not found")

    prices = get_addon_prices(db)
    selected = load_selected_addons(db, getattr(item, 'addon_ids', None), getattr(item, 'addons', None))
    surcharge_names = [a.name for a in selected]
    surcharge = sum([a.price for a in selected]) if selected else calc_addon_surcharge(item.addons, prices, getattr(menu, 'category', None))
    note_txt = join_note(surcharge_names, item.note)
    oi = OrderItem(order_id=order.id, menu_item_id=menu.id, qty=max(1, item.qty), note=note_txt, unit_price=menu.price + surcharge)
    db.add(oi)
    db.flush()
    db.refresh(oi)

    txt = build_ticket_text(table.name, order.id, menu.station, [oi])
    db.add(Ticket(order_id=order.id, station=menu.station, type="NEW", payload=txt))

    db.commit()
    return {"ok": True, "order_id": order.id}

@app.post("/pos/orders/{order_id}/pay")
def pay(order_id: int, payload: PayIn, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order or order.status != "OPEN":
        raise HTTPException(status_code=400, detail="Order not open")

    subtotal = sum([it.qty * it.unit_price for it in order.items])
    total = subtotal

    if payload.amount < total:
        raise HTTPException(status_code=400, detail=f"Amount not enough. total={total}")

    pay = Payment(order_id=order.id, method=payload.method, amount=payload.amount)
    db.add(pay)
    order.status = "PAID"
    db.commit()

    return {
        "ok": True,
        "order_id": order.id,
        "subtotal": subtotal,
        "service_charge": 0.0,
        "vat": 0.0,
        "total": total,
        "change": round(payload.amount - total, 2)
    }

@app.delete("/pos/orders/{order_id}/items/{item_id}")
def pos_delete_item(order_id: int, item_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order or order.status != "OPEN":
        raise HTTPException(status_code=400, detail="Order not open")
    it = db.query(OrderItem).filter(OrderItem.id == item_id, OrderItem.order_id == order.id).first()
    if not it:
        raise HTTPException(status_code=404, detail="Item not found")
    station = it.menu_item.station
    txt = build_ticket_text(order.table.name, order.id, station, [it])
    db.add(Ticket(order_id=order.id, station=station, type="VOID", payload=txt))
    db.delete(it)
    db.commit()
    return {"ok": True}

# ---------- Kitchen board ----------
class KitchenStatusIn(BaseModel):
    status: str  # PENDING | COOKING | READY | SERVED

class KitchenAdvanceIn(BaseModel):
    from_status: str
    to_status: Optional[str] = None  # default: next step in the flow

@app.get("/kitchen/orders")
def kitchen_orders(db: Session = Depends(get_db)):
    """Open orders with every item's kitchen status, oldest first."""
    orders = db.query(Order).filter(Order.status == "OPEN").order_by(Order.created_at, Order.id).all()
    out = []
    for o in orders:
        items = [item_out(it) for it in o.items]
        out.append({
            "id": o.id,
            "table": o.table.name,
            "table_id": o.table_id,
            "channel": o.channel,
            "created_at": o.created_at.isoformat() if o.created_at else None,
            "total": sum(it["line_total"] for it in items),
            "items": items,
        })
    return out

@app.patch("/kitchen/items/{item_id}")
def kitchen_set_item(item_id: int, payload: KitchenStatusIn, db: Session = Depends(get_db)):
    st = payload.status.upper()
    if st not in KITCHEN_FLOW:
        raise HTTPException(status_code=400, detail="status must be PENDING|COOKING|READY|SERVED")
    it = db.query(OrderItem).filter(OrderItem.id == item_id).first()
    if not it:
        raise HTTPException(status_code=404, detail="Item not found")
    it.kitchen_status = st
    db.commit()
    return {"ok": True}

@app.post("/kitchen/orders/{order_id}/advance")
def kitchen_advance(order_id: int, payload: KitchenAdvanceIn, db: Session = Depends(get_db)):
    """Move every item of an order that is in from_status to the next status."""
    frm = payload.from_status.upper()
    if frm not in KITCHEN_FLOW:
        raise HTTPException(status_code=400, detail="invalid from_status")
    to = (payload.to_status or "").upper() or (KITCHEN_FLOW[KITCHEN_FLOW.index(frm) + 1] if frm != "SERVED" else "SERVED")
    if to not in KITCHEN_FLOW:
        raise HTTPException(status_code=400, detail="invalid to_status")
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    n = 0
    for it in order.items:
        if (it.kitchen_status or "PENDING") == frm:
            it.kitchen_status = to
            n += 1
    db.commit()
    return {"ok": True, "updated": n, "to_status": to}

@app.get("/qr/orders/{order_id}")
def qr_order_status(order_id: int, table_token: str, item_ids: Optional[str] = None, db: Session = Depends(get_db)):
    """Customer view of their order: only works with the table's own token."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order or order.table.token != table_token:
        raise HTTPException(status_code=404, detail="Order not found")
    items = order.items
    if item_ids:
        wanted = {int(x) for x in item_ids.split(",") if x.strip().isdigit()}
        items = [it for it in items if it.id in wanted]
    return {"id": order.id, "table": order.table.name, "status": order.status, "items": [item_out(it) for it in items]}

# ---------- Menu & Tables (public) ----------
@app.get("/menu")
def get_menu(db: Session = Depends(get_db)):
    items = db.query(MenuItem).filter(MenuItem.active == 1).order_by(MenuItem.station, MenuItem.id).all()
    def cat(x: MenuItem):
        return x.category if getattr(x, "category", None) else ("FOOD" if x.station == "KITCHEN" else "DRINK")
    def img(x: MenuItem):
        return f"/media/{x.image_path}" if getattr(x, "image_path", None) else None
    return [{"id": x.id, "name": x.name, "price": x.price, "station": x.station, "category": cat(x), "image_url": img(x)} for x in items]

@app.get("/tables")
def get_tables_public(db: Session = Depends(get_db)):
    tables = db.query(Table).order_by(Table.id).all()
    return [{"id": t.id, "name": t.name, "token": t.token} for t in tables]

# ---------- Admin: Menu CRUD ----------
@app.get("/admin/menu")
def admin_list_menu(db: Session = Depends(get_db), _: None = Depends(require_admin)):
    items = db.query(MenuItem).order_by(MenuItem.id.desc()).all()
    def cat(x: MenuItem):
        return x.category if getattr(x, "category", None) else ("FOOD" if x.station == "KITCHEN" else "DRINK")
    def img(x: MenuItem):
        return f"/media/{x.image_path}" if getattr(x, "image_path", None) else None
    return [{"id": x.id, "name": x.name, "price": x.price, "station": x.station, "category": cat(x), "active": x.active, "image_url": img(x)} for x in items]

@app.post("/admin/menu")
def admin_create_menu(item: MenuItemIn, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    if item.station not in ("KITCHEN", "BAR"):
        raise HTTPException(status_code=400, detail="station must be KITCHEN or BAR")
    if item.category not in ("FOOD", "DRINK", "SNACK"):
        raise HTTPException(status_code=400, detail="category must be FOOD|DRINK|SNACK")
    m = MenuItem(name=item.name, price=item.price, station=item.station, category=item.category, active=item.active, image_path=item.image_path)
    db.add(m)
    db.commit()
    db.refresh(m)
    return {"ok": True, "id": m.id}

@app.patch("/admin/menu/{menu_id}")
def admin_update_menu(menu_id: int, patch: MenuItemUpdate, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    m = db.query(MenuItem).filter(MenuItem.id == menu_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Menu item not found")
    if patch.name is not None: m.name = patch.name
    if patch.price is not None: m.price = patch.price
    if patch.station is not None:
        if patch.station not in ("KITCHEN", "BAR"):
            raise HTTPException(status_code=400, detail="station must be KITCHEN or BAR")
        m.station = patch.station
    if patch.category is not None:
        if patch.category not in ("FOOD", "DRINK", "SNACK"):
            raise HTTPException(status_code=400, detail="category must be FOOD|DRINK|SNACK")
        m.category = patch.category
    if patch.active is not None: m.active = patch.active
    if patch.image_path is not None:
        m.image_path = patch.image_path or None
    db.commit()
    return {"ok": True}

@app.delete("/admin/menu/{menu_id}")
def admin_delete_menu(menu_id: int, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    m = db.query(MenuItem).filter(MenuItem.id == menu_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Menu item not found")
    db.delete(m)
    db.commit()
    return {"ok": True}

# ---------- Admin: Tables CRUD ----------
@app.get("/admin/tables")
def admin_list_tables(db: Session = Depends(get_db), _: None = Depends(require_admin)):
    rows = db.query(Table).order_by(Table.id).all()
    out = []
    for t in rows:
        open_order = db.query(Order).filter(Order.table_id == t.id, Order.status == "OPEN").first()
        out.append({
            "id": t.id,
            "name": t.name,
            "token": t.token,
            "open_order_id": open_order.id if open_order else None,
        })
    return out

@app.post("/admin/tables")
def admin_create_table(item: TableIn, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    name = item.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="name is required")
    exists = db.query(Table).filter(Table.name == name).first()
    if exists:
        raise HTTPException(status_code=400, detail="table name already exists")
    t = Table(name=name, token=secrets.token_urlsafe(12))
    db.add(t)
    db.commit()
    db.refresh(t)
    return {"ok": True, "id": t.id, "token": t.token}

@app.patch("/admin/tables/{table_id}")
def admin_update_table(table_id: int, patch: TablePatch, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    t = db.query(Table).filter(Table.id == table_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Table not found")
    if patch.name is not None:
        name = patch.name.strip()
        if not name:
            raise HTTPException(status_code=400, detail="name cannot be empty")
        conflict = db.query(Table).filter(Table.name == name, Table.id != table_id).first()
        if conflict:
            raise HTTPException(status_code=400, detail="table name already exists")
        t.name = name
    if patch.regen_token:
        t.token = secrets.token_urlsafe(12)
    db.commit()
    return {"ok": True}

@app.delete("/admin/tables/{table_id}")
def admin_delete_table(table_id: int, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    t = db.query(Table).filter(Table.id == table_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Table not found")
    # Prevent delete only if there is an OPEN order
    has_open_order = db.query(Order).filter(Order.table_id == t.id, Order.status == "OPEN").first() is not None
    if has_open_order:
        raise HTTPException(status_code=400, detail="cannot delete table with OPEN order")
    # Remove PAID orders and their children before deleting table
    paid_orders = db.query(Order).filter(Order.table_id == t.id, Order.status == "PAID").all()
    for o in paid_orders:
        db.delete(o)
    db.delete(t)
    db.commit()
    return {"ok": True}

# ---------- Admin: Revenue report ----------

def _sum_by_station_between(db: Session, start_dt, end_dt):
    q = (
        db.query(
            MenuItem.station.label("station"),
            func.sum(OrderItem.qty * OrderItem.unit_price).label("total")
        )
        .join(OrderItem, OrderItem.menu_item_id == MenuItem.id)
        .join(Order, OrderItem.order_id == Order.id)
        .join(Payment, Payment.order_id == Order.id)
        .filter(Order.status == "PAID")
        .filter(Payment.paid_at >= start_dt)
        .filter(Payment.paid_at < end_dt)
        .group_by(MenuItem.station)
    )
    rows = q.all()
    totals = {"KITCHEN": 0.0, "BAR": 0.0}
    for st, total in rows:
        totals[st] = float(total or 0.0)
    return totals

# ---------- Settings (PromptPay) ----------
# Keys the admin can edit. PROMPTPAY_ID / PROMPTPAY_NAME env vars are used
# as defaults until a value is saved from the Settings page.
SETTING_DEFAULTS = {
    "promptpay_id": os.getenv("PROMPTPAY_ID", ""),
    "promptpay_name": os.getenv("PROMPTPAY_NAME", ""),
}

class SettingsPatch(BaseModel):
    promptpay_id: Optional[str] = None
    promptpay_name: Optional[str] = None

def _read_settings(db: Session) -> dict:
    out = dict(SETTING_DEFAULTS)
    for row in db.query(Setting).all():
        if row.key in out:
            out[row.key] = row.value or ""
    return out

def _clean_promptpay_id(raw: str) -> str:
    digits = "".join(ch for ch in (raw or "") if ch.isdigit())
    if digits.startswith("66") and len(digits) == 11:  # +66 8x xxx xxxx
        digits = "0" + digits[2:]
    if digits and len(digits) not in (10, 13, 15):
        raise HTTPException(status_code=400, detail="PromptPay ID ต้องเป็นเบอร์มือถือ 10 หลัก, เลขบัตร/เลขผู้เสียภาษี 13 หลัก หรือ e-Wallet 15 หลัก")
    return digits

@app.get("/admin/settings")
def admin_get_settings(db: Session = Depends(get_db), _: None = Depends(require_admin)):
    return _read_settings(db)

@app.patch("/admin/settings")
def admin_patch_settings(payload: SettingsPatch, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    data = payload.model_dump(exclude_none=True) if hasattr(payload, "model_dump") else payload.dict(exclude_none=True)
    if "promptpay_id" in data:
        data["promptpay_id"] = _clean_promptpay_id(data["promptpay_id"])
    if "promptpay_name" in data:
        data["promptpay_name"] = data["promptpay_name"].strip()[:60]
    for k, v in data.items():
        row = db.query(Setting).filter(Setting.key == k).first()
        if row:
            row.value = v
        else:
            db.add(Setting(key=k, value=v))
    db.commit()
    return {"ok": True, **_read_settings(db)}

@app.get("/admin/reports/summary", response_model=ReportOut)
def report_summary(period: str = "day", anchor: Optional[str] = None, start_date: Optional[str] = None, end_date: Optional[str] = None, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    if start_date and end_date:
        try:
            s = date.fromisoformat(start_date)
            e = date.fromisoformat(end_date)
        except ValueError:
            raise HTTPException(status_code=400, detail="invalid start_date or end_date")
        start = datetime(s.year, s.month, s.day)
        end = datetime(e.year, e.month, e.day) + timedelta(days=1)
        if end <= start:
            raise HTTPException(status_code=400, detail="end_date must be after start_date")
    else:
        if period not in ("day", "week", "month"):
            raise HTTPException(status_code=400, detail="period must be day|week|month")
        if anchor:
            a = date.fromisoformat(anchor)
        else:
            a = date.today()
        if period == "day":
            start = datetime(a.year, a.month, a.day)
            end = start + timedelta(days=1)
        elif period == "week":
            start_date_obj = a - timedelta(days=a.weekday())
            start = datetime(start_date_obj.year, start_date_obj.month, start_date_obj.day)
            end = start + timedelta(days=7)
        else:
            start = datetime(a.year, a.month, 1)
            if a.month == 12:
                end = datetime(a.year + 1, 1, 1)
            else:
                end = datetime(a.year, a.month + 1, 1)

    totals = _sum_by_station_between(db, start, end)
    food = totals["KITCHEN"]
    drink = totals["BAR"]
    return {
        "period": period,
        "start": start.isoformat(),
        "end": end.isoformat(),
        "food_total": round(food, 2),
        "drink_total": round(drink, 2),
        "grand_total": round(food + drink, 2),
    }

# ---------- Admin: Add-on prices ----------
@app.get("/admin/addons", response_model=AddonsOut)
def get_addons(db: Session = Depends(get_db), _: None = Depends(require_admin)):
    p = get_addon_prices(db)
    return {"special": p.special, "fried_egg": p.fried_egg, "omelette": p.omelette, "snack_special": p.snack_special}

@app.patch("/admin/addons")
def patch_addons(patch: AddonsPatch, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    p = get_addon_prices(db)
    if patch.special is not None: p.special = max(0.0, float(patch.special))
    if patch.fried_egg is not None: p.fried_egg = max(0.0, float(patch.fried_egg))
    if patch.omelette is not None: p.omelette = max(0.0, float(patch.omelette))
    if patch.snack_special is not None: p.snack_special = max(0.0, float(patch.snack_special))
    db.commit()
    return {"ok": True}

# ---------- Add-ons (dynamic items) ----------
@app.get("/addons")
def public_addons(category: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Addon).filter(Addon.active == 1)
    if category:
        q = q.filter(Addon.category == category.upper())
    items = q.order_by(Addon.category, Addon.name).all()
    return [{"id": a.id, "name": a.name, "price": a.price, "category": a.category} for a in items]

@app.get("/admin/addons/items")
def admin_addons_list(db: Session = Depends(get_db), _: None = Depends(require_admin)):
    items = db.query(Addon).order_by(Addon.id.desc()).all()
    return [{"id": a.id, "name": a.name, "price": a.price, "category": a.category, "active": a.active} for a in items]

@app.post("/admin/addons/items")
def admin_addons_create(item: AddonItemIn, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    if item.category.upper() not in ("FOOD", "DRINK", "SNACK"):
        raise HTTPException(status_code=400, detail="category must be FOOD|DRINK|SNACK")
    a = Addon(name=item.name, price=item.price, category=item.category.upper(), active=item.active)
    db.add(a)
    db.commit()
    db.refresh(a)
    return {"ok": True, "id": a.id}

@app.patch("/admin/addons/items/{addon_id}")
def admin_addons_patch(addon_id: int, patch: AddonItemPatch, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    a = db.query(Addon).filter(Addon.id == addon_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Addon not found")
    if patch.name is not None: a.name = patch.name
    if patch.price is not None: a.price = patch.price
    if patch.category is not None:
        if patch.category.upper() not in ("FOOD", "DRINK", "SNACK"):
            raise HTTPException(status_code=400, detail="category must be FOOD|DRINK|SNACK")
        a.category = patch.category.upper()
    if patch.active is not None: a.active = patch.active
    db.commit()
    return {"ok": True}

@app.delete("/admin/addons/items/{addon_id}")
def admin_addons_delete(addon_id: int, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    a = db.query(Addon).filter(Addon.id == addon_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Addon not found")
    db.delete(a)
    db.commit()
    return {"ok": True}

# ---------- Admin: Detailed revenue by category ----------
@app.get("/admin/reports/details", response_model=ReportDetailsOut)
def report_details(period: str = "day", anchor: Optional[str] = None, start_date: Optional[str] = None, end_date: Optional[str] = None, db: Session = Depends(get_db), _: None = Depends(require_admin)):
    if start_date and end_date:
        try:
            s = date.fromisoformat(start_date)
            e = date.fromisoformat(end_date)
        except ValueError:
            raise HTTPException(status_code=400, detail="invalid start_date or end_date")
        start = datetime(s.year, s.month, s.day)
        end = datetime(e.year, e.month, e.day) + timedelta(days=1)
        if end <= start:
            raise HTTPException(status_code=400, detail="end_date must be after start_date")
    else:
        if period not in ("day", "week", "month"):
            raise HTTPException(status_code=400, detail="period must be day|week|month")
        if anchor:
            a = date.fromisoformat(anchor)
        else:
            a = date.today()
        if period == "day":
            start = datetime(a.year, a.month, a.day)
            end = start + timedelta(days=1)
        elif period == "week":
            start_date_obj = a - timedelta(days=a.weekday())
            start = datetime(start_date_obj.year, start_date_obj.month, start_date_obj.day)
            end = start + timedelta(days=7)
        else:
            start = datetime(a.year, a.month, 1)
            if a.month == 12:
                end = datetime(a.year + 1, 1, 1)
            else:
                end = datetime(a.year, a.month + 1, 1)

    rows = (
        db.query(
            MenuItem.id.label("mid"),
            MenuItem.name.label("name"),
            MenuItem.station.label("station"),
            MenuItem.category.label("category"),
            func.sum(OrderItem.qty).label("qty"),
            func.sum(OrderItem.qty * OrderItem.unit_price).label("amount"),
        )
        .join(OrderItem, OrderItem.menu_item_id == MenuItem.id)
        .join(Order, OrderItem.order_id == Order.id)
        .join(Payment, Payment.order_id == Order.id)
        .filter(Order.status == "PAID")
        .filter(Payment.paid_at >= start)
        .filter(Payment.paid_at < end)
        .group_by(MenuItem.id, MenuItem.name, MenuItem.station, MenuItem.category)
        .order_by(MenuItem.name)
        .all()
    )

    def cat(stored_cat, station):
        if stored_cat:
            return stored_cat.upper()
        return "FOOD" if station == "KITCHEN" else "DRINK"

    food_items: List[ReportItem] = []
    drink_items: List[ReportItem] = []
    snack_items: List[ReportItem] = []
    totals = {"FOOD": 0.0, "DRINK": 0.0, "SNACK": 0.0}

    for mid, name, station, stored_cat, qty, amount in rows:
        c = cat(stored_cat, station)
        item = {"name": name, "qty": int(qty or 0), "amount": float(amount or 0.0)}
        if c == "SNACK":
            snack_items.append(item)
        elif c == "DRINK":
            drink_items.append(item)
        else:
            food_items.append(item)
        totals[c] = totals.get(c, 0.0) + float(amount or 0.0)

    out = {
        "period": period,
        "start": start.isoformat(),
        "end": end.isoformat(),
        "totals": {
            "FOOD": round(totals.get("FOOD", 0.0), 2),
            "DRINK": round(totals.get("DRINK", 0.0), 2),
            "SNACK": round(totals.get("SNACK", 0.0), 2),
            "GRAND": round(sum(totals.values()), 2),
        },
        "food": food_items,
        "drink": drink_items,
        "snack": snack_items,
    }
    return out

# ---------- Admin: Media Upload ----------
@app.post("/admin/media/upload")
def upload_media(_: None = Depends(require_admin), file: UploadFile = File(...)):
    ct = file.content_type or ""
    if not ct.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image uploads are allowed")
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in (".jpg", ".jpeg", ".png", ".webp"):
        ext = ".jpg"
    name = f"{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex}{ext}"
    dest = MEDIA_DIR / name
    with dest.open("wb") as f:
        f.write(file.file.read())
    return {"ok": True, "path": name, "url": f"/media/{name}"}
