from sqlalchemy import String, Integer, Float, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime
from db import Base

class Table(Base):
    __tablename__ = "tables"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String, unique=True)
    token: Mapped[str] = mapped_column(String, unique=True)  # QR token
    orders = relationship("Order", back_populates="table")

class MenuItem(Base):
    __tablename__ = "menu_items"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String)
    price: Mapped[float] = mapped_column(Float)
    station: Mapped[str] = mapped_column(String)  # KITCHEN | BAR
    category: Mapped[str] = mapped_column(String, default="FOOD")  # FOOD | DRINK | SNACK
    active: Mapped[int] = mapped_column(Integer, default=1)
    image_path: Mapped[str] = mapped_column(String, default=None, nullable=True)

class AddonPrice(Base):
    __tablename__ = "addon_prices"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    special: Mapped[float] = mapped_column(Float, default=0.0)      # พิเศษ
    fried_egg: Mapped[float] = mapped_column(Float, default=0.0)    # ไข่ดาว
    omelette: Mapped[float] = mapped_column(Float, default=0.0)     # ไข่เจียว
    snack_special: Mapped[float] = mapped_column(Float, default=0.0) # พิเศษ (snack)

class Addon(Base):
    __tablename__ = "addons"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String)
    price: Mapped[float] = mapped_column(Float, default=0.0)
    category: Mapped[str] = mapped_column(String, default="FOOD")  # FOOD | DRINK | SNACK
    active: Mapped[int] = mapped_column(Integer, default=1)

class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    table_id: Mapped[int] = mapped_column(ForeignKey("tables.id"))
    status: Mapped[str] = mapped_column(String, default="OPEN")  # OPEN | PAID
    channel: Mapped[str] = mapped_column(String, default="QR")   # QR | POS
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    table = relationship("Table", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    tickets = relationship("Ticket", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order", cascade="all, delete-orphan")

class OrderItem(Base):
    __tablename__ = "order_items"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"))
    menu_item_id: Mapped[int] = mapped_column(ForeignKey("menu_items.id"))
    qty: Mapped[int] = mapped_column(Integer, default=1)
    note: Mapped[str] = mapped_column(String, default="")
    unit_price: Mapped[float] = mapped_column(Float)
    kitchen_status: Mapped[str] = mapped_column(String, default="PENDING")  # PENDING | COOKING | READY | SERVED
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=True)

    order = relationship("Order", back_populates="items")
    menu_item = relationship("MenuItem")

class Ticket(Base):
    __tablename__ = "tickets"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"))
    station: Mapped[str] = mapped_column(String)     # KITCHEN | BAR
    type: Mapped[str] = mapped_column(String)        # NEW | VOID
    payload: Mapped[str] = mapped_column(String)     # text for printing (MVP)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    status: Mapped[str] = mapped_column(String, default="NEW")  # NEW | PRINTED | FAILED

    order = relationship("Order", back_populates="tickets")

class Payment(Base):
    __tablename__ = "payments"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"))
    method: Mapped[str] = mapped_column(String)  # CASH | PROMPTPAY
    amount: Mapped[float] = mapped_column(Float)
    paid_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    order = relationship("Order", back_populates="payments")

class Setting(Base):
    """Simple key/value shop settings (e.g. promptpay_id)."""
    __tablename__ = "settings"
    key: Mapped[str] = mapped_column(String, primary_key=True)
    value: Mapped[str] = mapped_column(String, default="")
