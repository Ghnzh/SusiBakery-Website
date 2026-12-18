"use client";

// Last-resort error page: replaces the root layout, so it carries its own <html>, <body> and inline styles.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#f6f1e8", color: "#151313", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "24px" }}>
        <title>Terjadi kesalahan · Susi Bakery</title>
        <div style={{ maxWidth: 480 }}>
          <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Maaf, ada yang tidak beres</h1>
          <p style={{ color: "#6c645c", margin: "0 0 20px", lineHeight: 1.5 }}>Situs gagal dimuat. Tunggu sebentar, lalu coba lagi.</p>
          <button type="button" onClick={() => retry()} style={{ background: "#b3121d", color: "#fff", border: 0, borderRadius: 6, padding: "12px 20px", fontSize: 15, cursor: "pointer" }}>
            Coba lagi
          </button>
        </div>
      </body>
    </html>
  );
}
