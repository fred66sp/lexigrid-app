/**
 * Fórmula de puntuación reproducible (RF-62, E-05). Documentada en
 * docs/DESIGN.md; misma entrada, misma puntuación, sin reloj ni azar propios.
 *
 * `puntos = max(0, encontradas × 100 − segundos × 1 − pistas × 25
 *              − reveladas × 50 − solución × 100)`
 *
 * El tiempo se cuenta en segundos completos. La solución completa no resta
 * además cada palabra revelada: su penalización es única.
 */
import type { AyudasPartida } from "../dominio/partida.ts";

export const PUNTOS_POR_PALABRA = 100;
export const PUNTOS_POR_SEGUNDO = 1;
export const PUNTOS_POR_PISTA = 25;
export const PUNTOS_POR_REVELADA = 50;
export const PUNTOS_POR_SOLUCION = 100;

export interface EntradaPuntuacion {
  readonly encontradas: number;
  readonly transcurridoMs: number;
  readonly ayudas: AyudasPartida;
}

export function calcularPuntuacion(entrada: EntradaPuntuacion): number {
  const segundos = Math.floor(entrada.transcurridoMs / 1000);
  const bruto =
    entrada.encontradas * PUNTOS_POR_PALABRA -
    segundos * PUNTOS_POR_SEGUNDO -
    entrada.ayudas.pistasUsadas * PUNTOS_POR_PISTA -
    entrada.ayudas.reveladas * PUNTOS_POR_REVELADA -
    (entrada.ayudas.solucionUsada ? PUNTOS_POR_SOLUCION : 0);
  return Math.max(0, bruto);
}
