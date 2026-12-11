import React, { useState } from 'react';

export default function AdminLogin({ onSuccess }) {
  const [secret, setSecret] = useState("");
  const [msg, setMsg] = useState("");

  async function tryLogin() {
    setMsg("");
    if (!secret.trim()) { setMsg("Please enter admin secret"); return; }
    // store and probe a protected endpoint
    localStorage.setItem('admin_secret', secret.trim());
    try {
      const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
      const r = await fetch(`${API}/admin/menu`, { headers: { 'X-Admin-Secret': secret.trim() } });
      if (r.ok) {
        setMsg("Login success");
        onSuccess && onSuccess();
      } else {
        localStorage.removeItem('admin_secret');
        const body = await r.text();
        setMsg(`Login failed: ${body}`);
      }
    } catch (e) {
      localStorage.removeItem('admin_secret');
      setMsg(String(e));
    }
  }

  return (
    <div className="max-w-sm mx-auto card">
      <div className="card-header">Admin Login</div>
      <div className="card-body space-y-3">
        <input className="input w-full" type="password" placeholder="Admin secret" value={secret} onChange={(e)=>setSecret(e.target.value)} />
        <div className="flex gap-2">
          <button className="btn btn-primary w-full" onClick={tryLogin}>Login</button>
          <button className="btn btn-secondary" onClick={()=>{ setSecret(""); setMsg(""); }}>Clear</button>
        </div>
        <div className="text-sm text-gray-700">{msg}</div>
      </div>
    </div>
  );
}
