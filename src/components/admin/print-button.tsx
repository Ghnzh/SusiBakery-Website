"use client";

export function PrintButton() {
  return (
    <button type="button" className="btn-secondary !min-h-0 !py-2" onClick={() => window.print()}>
      Cetak
    </button>
  );
}
