import React, { useState } from "react";
import QrOrder from "./pages/QrOrder.jsx";
import Pos from "./pages/Pos.jsx";
import Admin from "./pages/Admin.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";

export default function App() {
  const [page, setPage] = useState("qr"); // qr | pos | admin | admin-login
  const isAuthed = () => typeof localStorage !== 'undefined' && !!localStorage.getItem('admin_secret');
  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold">Restaurant POS</h1>
          <nav className="flex gap-2">
            <button className={`btn ${page==='qr'?'btn-primary':'btn-secondary'}`} onClick={() => setPage('qr')}>QR Order</button>
            <button className={`btn ${page==='pos'?'btn-primary':'btn-secondary'}`} onClick={() => setPage('pos')}>POS</button>
            <button className={`btn ${page==='admin'?'btn-primary':'btn-secondary'}`} onClick={() => setPage(isAuthed()? 'admin':'admin-login')}>Admin</button>
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">
        {page === 'qr' ? <QrOrder /> : page === 'pos' ? <Pos /> : page === 'admin' ? <Admin /> : <AdminLogin onSuccess={()=>setPage('admin')} />}
      </main>
    </div>
  );
}
