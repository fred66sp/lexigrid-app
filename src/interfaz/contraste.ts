/**
 * Contraste WCAG 2.2 (https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
 * Utilidad de prueba: la usa src/interfaz/tema.test.ts sobre las parejas de tokens.
 */

/** Luminancia relativa de un color sRGB expresado como #rrggbb. */
export function luminanciaRelativa(hex: string): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Color no válido: ${hex}`);
  const valor = Number.parseInt(hex.slice(1), 16);
  const canales = [(valor >> 16) & 255, (valor >> 8) & 255, valor & 255];
  const [r, g, b] = canales.map((canal) => {
    const c = canal / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Relación de contraste entre dos colores, de 1 a 21. */
export function relacionContraste(a: string, b: string): number {
  const luminancias = [luminanciaRelativa(a), luminanciaRelativa(b)];
  return (Math.max(...luminancias) + 0.05) / (Math.min(...luminancias) + 0.05);
}
