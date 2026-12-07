/**
 * Geometría de pantalla a rejilla (C-08): vive solo en la interfaz y entrega al
 * dominio coordenadas de rejilla enteras.
 */
import type { Coordenada } from "../motor/tipos.ts";

/** Caja en píxeles que ocupa el SVG en el documento. */
export interface Caja {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Celda bajo un punto del cliente. El viewBox `0 0 columnas filas` se ajusta a
 * la caja con `preserveAspectRatio` por defecto: escala mínima y centrado.
 */
export function celdaDePunto(
  caja: Caja,
  filas: number,
  columnas: number,
  clienteX: number,
  clienteY: number,
): Coordenada | null {
  const escala = Math.min(caja.width / columnas, caja.height / filas);
  if (!(escala > 0)) return null;

  const origenX = caja.left + (caja.width - columnas * escala) / 2;
  const origenY = caja.top + (caja.height - filas * escala) / 2;
  const columna = Math.floor((clienteX - origenX) / escala);
  const fila = Math.floor((clienteY - origenY) / escala);

  if (columna < 0 || columna >= columnas || fila < 0 || fila >= filas) return null;
  return { fila, columna };
}

/** Trayectoria recta de una de las ocho direcciones entre dos celdas; null si no está alineada. */
export function trayectoriaRecta(desde: Coordenada, hasta: Coordenada): Coordenada[] | null {
  const deltaFila = hasta.fila - desde.fila;
  const deltaColumna = hasta.columna - desde.columna;
  const pasos = Math.max(Math.abs(deltaFila), Math.abs(deltaColumna));
  if (pasos === 0) return [desde];
  if (deltaFila !== 0 && deltaColumna !== 0 && Math.abs(deltaFila) !== Math.abs(deltaColumna)) {
    return null;
  }

  const pasoFila = Math.sign(deltaFila);
  const pasoColumna = Math.sign(deltaColumna);
  return Array.from({ length: pasos + 1 }, (_, indice) => ({
    fila: desde.fila + pasoFila * indice,
    columna: desde.columna + pasoColumna * indice,
  }));
}

export function mismaCelda(a: Coordenada, b: Coordenada): boolean {
  return a.fila === b.fila && a.columna === b.columna;
}

/** Centro de la letra dentro de la celda: misma geometría para la vista y la exportación (RF-80). */
export function posicionDeLetra(fila: number, columna: number): { x: number; y: number } {
  return { x: columna + 0.5, y: fila + 0.7 };
}
