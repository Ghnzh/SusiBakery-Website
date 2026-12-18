"use client";

import { useState } from "react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <main className="grid min-h-dvh place-items-center bg-cream px-4">
      <form
        className="card w-full max-w-[400px] p-7"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const r = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
          const d = await r.json().catch(() => ({}));
          if (r.ok) window.location.href = "/admin";
          else {
            setError(d.error ?? "Gagal masuk");
            setBusy(false);
          }
        }}
      >
        <div className="mb-6 flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-full bg-brand font-script text-[26px] leading-none pt-1 text-white">S</span>
          <span>
            <b className="block font-serif text-[24px] leading-none">Susi Bakery</b>
            <span className="text-[12px] text-muted">Panel admin</span>
          </span>
        </div>
        <label className="mb-4 block">
          <span className="label">Email</span>
          <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        </label>
        <label className="mb-5 block">
          <span className="label">Kata sandi</span>
          <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p className="mb-4 text-[13px] text-red-700" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Masuk…" : "Masuk"}</button>
      </form>
    </main>
  );
}
