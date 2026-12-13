"use client";

export function BotonImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full bg-chocolate px-5 py-2.5 text-sm font-semibold text-crema"
    >
      Imprimir o guardar en PDF
    </button>
  );
}
