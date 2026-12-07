import type { Direccion, Coordenada } from "./tipos.ts";

export interface VectorDireccion {
  nombre: Direccion;
  /** Desplazamiento por celda: fila positiva hacia abajo. */
  fila: number;
  columna: number;
  /** Dirección de lectura inversa, usada por la selección en ambos sentidos (C-04). */
  opuesta: Direccion;
}

/** Las ocho direcciones, en orden estable y sin dependencias externas. */
export const DIRECCIONES: readonly VectorDireccion[] = [
  { nombre: "N", fila: -1, columna: 0, opuesta: "S" },
  { nombre: "NE", fila: -1, columna: 1, opuesta: "SO" },
  { nombre: "E", fila: 0, columna: 1, opuesta: "O" },
  { nombre: "SE", fila: 1, columna: 1, opuesta: "NO" },
  { nombre: "S", fila: 1, columna: 0, opuesta: "N" },
  { nombre: "SO", fila: 1, columna: -1, opuesta: "NE" },
  { nombre: "O", fila: 0, columna: -1, opuesta: "E" },
  { nombre: "NO", fila: -1, columna: -1, opuesta: "SE" },
] as const;

/** Atajo para el catálogo completo de nombres de dirección. */
export const DIRECCIONES_OCHO: readonly Direccion[] = DIRECCIONES.map((d) => d.nombre);

const POR_NOMBRE = new Map<Direccion, VectorDireccion>(
  DIRECCIONES.map((vector) => [vector.nombre, vector]),
);

export function vectorDe(nombre: Direccion): VectorDireccion {
  const vector = POR_NOMBRE.get(nombre);
  if (!vector) throw new TypeError(`Dirección desconocida: ${String(nombre)}`);
  return vector;
}

/** Direcciones de lectura: las permitidas y sus opuestas, sin duplicados (C-04). */
export function direccionesDeLectura(permitidas: readonly Direccion[]): Direccion[] {
  const resultado = new Set<Direccion>();
  for (const nombre of permitidas) {
    resultado.add(nombre);
    resultado.add(vectorDe(nombre).opuesta);
  }
  return [...resultado];
}

/** Suma un vector a una coordenada sin comprobar límites. */
export function avanzar(coordenada: Coordenada, vector: VectorDireccion): Coordenada {
  return {
    fila: coordenada.fila + vector.fila,
    columna: coordenada.columna + vector.columna,
  };
}
