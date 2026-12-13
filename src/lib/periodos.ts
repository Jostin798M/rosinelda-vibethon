/** Los periodos del Informe (se usan también en el navegador). */
export const PERIODOS_PANEL = ["hoy", "ayer", "semana", "mes"] as const;
export type PeriodoPanel = (typeof PERIODOS_PANEL)[number];

export const NOMBRE_PERIODO_PANEL: Record<PeriodoPanel, string> = {
  hoy: "Hoy",
  ayer: "Ayer",
  semana: "7 días",
  mes: "Este mes",
};
