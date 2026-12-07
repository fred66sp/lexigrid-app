/**
 * Tipos del motor de generación (PRD §11.3). El motor no conoce diccionarios,
 * categorías, idioma, persistencia ni representación (C-03, C-14).
 */

/** Las ocho direcciones geométricas, nombradas con las iniciales en castellano. */
export type Direccion = "N" | "NE" | "E" | "SE" | "S" | "SO" | "O" | "NO";

/** Coordenada de rejilla; la fila crece hacia abajo y la columna hacia la derecha. */
export interface Coordenada {
  fila: number;
  columna: number;
}

/** Palabra objetivo ya colocada: el recorrido completo que debe poder seleccionarse. */
export interface Colocacion {
  /** Texto tal como lo entregó el llamante, sin alterar (RF-09). */
  textoMostrado: string;
  /** Clave de la política de normalización única (I-12). */
  textoNormalizado: string;
  inicio: Coordenada;
  fin: Coordenada;
  direccion: Direccion;
  /** Celdas ocupadas, en orden de lectura de la palabra. */
  celdas: Coordenada[];
}

/** Tablero completo: matriz de caracteres ya rellena y sus colocaciones. */
export interface Tablero {
  filas: number;
  columnas: number;
  /** `celdas[fila][columna]`; toda celda contiene exactamente un carácter (I-01). */
  celdas: string[][];
  colocaciones: Colocacion[];
}

/** Entrada del motor: palabras ya resueltas por idioma y categoría (C-03). */
export interface ConfiguracionMotor {
  filas: number;
  columnas: number;
  /** Palabras objetivo; se normalizan con la función única del proyecto. */
  palabras: readonly string[];
  /** Subconjunto no vacío de las ocho direcciones que puede usar la colocación (I-07). */
  direcciones: readonly Direccion[];
  /** Caracteres de relleno permitidos, ya en mayúsculas normalizadas (RF-06). */
  relleno: readonly string[];
  /** Semilla de 32 bits que fija la secuencia del PRNG (RF-02, I-08). */
  semilla: number;
  /** Presupuesto de intentos completos; por defecto `INTENTOS_MAXIMOS_POR_DEFECTO`. */
  intentosMaximos?: number;
}

/** Resultado válido de una generación. No existe una variante parcial (I-10). */
export interface Partida {
  tablero: Tablero;
  /** Palabras objetivo con posición y dirección: `tablero.colocaciones`. */
  objetivos: readonly Colocacion[];
  semilla: number;
  versionGenerador: string;
  /** Intentos consumidos del presupuesto, empezando en 1. */
  intentos: number;
}

/** Resultado de la validación independiente de una partida. */
export interface ResultadoValidacion {
  valida: boolean;
  problemas: string[];
}
