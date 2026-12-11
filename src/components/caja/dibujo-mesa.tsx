/**
 * Una mesa vista desde arriba, con tantas sillas como personas caben:
 * redonda hasta 2, cuadrada hasta 4 y alargada desde 5. Ocupada se pinta
 * en fucsia. Es decorativa: el texto de al lado dice lo mismo.
 */
export function DibujoMesa({
  capacidad,
  ocupada,
}: {
  capacidad: number;
  ocupada: boolean;
}) {
  const mesa = ocupada ? "var(--color-crema)" : "var(--color-crema-300)";
  const silla = ocupada
    ? "rgb(255 255 255 / 0.55)"
    : "color-mix(in srgb, var(--color-chocolate) 22%, transparent)";
  const sillas: { x: number; y: number; w: number; h: number }[] = [];
  const cx = 80;
  const cy = 50;
  let forma: React.ReactNode;

  if (capacidad <= 2) {
    forma = <circle cx={cx} cy={cy} r="24" fill={mesa} />;
    sillas.push({ x: cx - 46, y: cy - 11, w: 14, h: 22 });
    if (capacidad === 2) sillas.push({ x: cx + 32, y: cy - 11, w: 14, h: 22 });
  } else if (capacidad <= 4) {
    forma = (
      <rect
        x={cx - 27}
        y={cy - 27}
        width="54"
        height="54"
        rx="10"
        fill={mesa}
      />
    );
    const lados = [
      { x: cx - 11, y: cy - 43, w: 22, h: 12 },
      { x: cx - 11, y: cy + 31, w: 22, h: 12 },
      { x: cx - 43, y: cy - 11, w: 12, h: 22 },
      { x: cx + 31, y: cy - 11, w: 12, h: 22 },
    ];
    sillas.push(...lados.slice(0, capacidad));
  } else {
    const dibujadas = Math.min(capacidad, 12);
    const arriba = Math.ceil(dibujadas / 2);
    const abajo = dibujadas - arriba;
    const ancho = Math.min(150, arriba * 26 + 8);
    const x0 = cx - ancho / 2;
    forma = (
      <rect x={x0} y={cy - 22} width={ancho} height="44" rx="10" fill={mesa} />
    );
    const fila = (n: number, y: number) => {
      const paso = ancho / n;
      for (let i = 0; i < n; i++)
        sillas.push({ x: x0 + paso * i + paso / 2 - 10, y, w: 20, h: 12 });
    };
    fila(arriba, cy - 38);
    fila(abajo, cy + 26);
  }

  return (
    <svg viewBox="0 0 160 100" className="h-full w-full" aria-hidden="true">
      {sillas.map((s) => (
        <rect
          key={`${s.x}-${s.y}`}
          x={s.x}
          y={s.y}
          width={s.w}
          height={s.h}
          rx="5"
          fill={silla}
        />
      ))}
      {forma}
      {/* brillo del tablero */}
      {forma && (
        <path
          d={`M${cx - 14} ${cy - 12} q8 -6 20 -4`}
          stroke="#fff"
          strokeOpacity=".35"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
