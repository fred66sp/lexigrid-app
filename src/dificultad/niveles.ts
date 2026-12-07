/**
 * Cinco niveles de dificultad (RF-35, RF-36, D-05). Tabla pura de parámetros:
 * la propuesta de valores está marcada en docs/DESIGN.md y queda pendiente de
 * revisión del PO. Este módulo deriva `ConfiguracionMotor` desde un diccionario
 * y una semilla; no conoce Vue, DOM, persistencia ni reloj.
 */
import type { Diccionario, Idioma } from "../diccionarios/index.ts";
import type { ConfiguracionMotor, Direccion } from "../motor/index.ts";
import { crearPrng, ErrorGeneracion } from "../motor/index.ts";

/** Identificadores estables de los cinco niveles, en orden de presentación. */
export const NIVELES_DIFICULTAD = ["principiante", "facil", "normal", "dificil", "experto"] as const;

export type NivelDificultad = (typeof NIVELES_DIFICULTAD)[number];

/** Parámetros documentados de un nivel (D-05). */
export interface ParametrosNivel {
  readonly id: NivelDificultad;
  readonly filas: number;
  readonly columnas: number;
  /** Cantidad de palabras objetivo seleccionadas del diccionario. */
  readonly palabras: number;
  readonly longitudMinima: number;
  readonly longitudMaxima: number;
  /** Subconjunto no vacío de las ocho direcciones. */
  readonly direcciones: readonly Direccion[];
  /** Ayudas declaradas; su consumo pertenece a otro corte (RF-58 a RF-61). */
  readonly pistasDisponibles: number;
}

/**
 * Propuesta inicial de la tabla D-05. Dimensiones dentro de 7..20 con total
 * ≤ 340 celdas para que el tablero siga siendo legible en móvil (D-04).
 */
export const NIVELES: readonly ParametrosNivel[] = [
  {
    id: "principiante",
    filas: 7,
    columnas: 7,
    palabras: 4,
    longitudMinima: 3,
    longitudMaxima: 5,
    direcciones: ["N", "E", "S", "O"],
    pistasDisponibles: 2,
  },
  {
    id: "facil",
    filas: 8,
    columnas: 8,
    palabras: 5,
    longitudMinima: 3,
    longitudMaxima: 6,
    direcciones: ["N", "NE", "E", "S", "O"],
    pistasDisponibles: 2,
  },
  {
    id: "normal",
    filas: 10,
    columnas: 10,
    palabras: 6,
    longitudMinima: 4,
    longitudMaxima: 6,
    direcciones: ["N", "NE", "E", "SE", "S", "SO", "O", "NO"],
    pistasDisponibles: 1,
  },
  {
    id: "dificil",
    filas: 12,
    columnas: 12,
    palabras: 8,
    longitudMinima: 4,
    longitudMaxima: 8,
    direcciones: ["N", "NE", "E", "SE", "S", "SO", "O", "NO"],
    pistasDisponibles: 1,
  },
  {
    id: "experto",
    filas: 14,
    columnas: 14,
    palabras: 10,
    longitudMinima: 5,
    longitudMaxima: 8,
    direcciones: ["N", "NE", "E", "SE", "S", "SO", "O", "NO"],
    pistasDisponibles: 0,
  },
] as const;

const ALFABETO_ES = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"] as const;
const ALFABETO_EN = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"] as const;

/** Alfabeto de relleno del idioma activo, sin tildes y en mayúsculas (RF-06). */
export function alfabetoDeIdioma(idioma: Idioma): readonly string[] {
  return idioma === "es" ? ALFABETO_ES : ALFABETO_EN;
}

/** Parámetros de un nivel; un identificador desconocido es un error de programa. */
export function parametrosDeNivel(id: NivelDificultad): ParametrosNivel {
  const nivel = NIVELES.find((candidato) => candidato.id === id);
  if (!nivel) throw new RangeError(`Nivel de dificultad desconocido: ${id}`);
  return nivel;
}

/**
 * Deriva la configuración del motor para un nivel, diccionario y semilla.
 * La selección de palabras usa el PRNG sembrado del motor: misma entrada,
 * misma partida. Falla con `ErrorGeneracion` si el diccionario no tiene
 * suficientes palabras dentro del rango de longitud del nivel.
 */
export function configuracionDeNivel(
  nivel: NivelDificultad,
  diccionario: Diccionario,
  semilla: number,
): ConfiguracionMotor {
  const parametros = parametrosDeNivel(nivel);
  const candidatas = diccionario.palabras.filter(
    (palabra) =>
      palabra.longitud >= parametros.longitudMinima && palabra.longitud <= parametros.longitudMaxima,
  );
  if (candidatas.length < parametros.palabras) {
    throw new ErrorGeneracion(
      "CONFIGURACION_INVALIDA",
      "El diccionario no tiene palabras suficientes para este nivel",
      `Se piden ${parametros.palabras} palabras de ${parametros.longitudMinima} a ${parametros.longitudMaxima} letras y hay ${candidatas.length}`,
      "Elige otra categoría, otro nivel u otro idioma",
    );
  }
  const elegidas = crearPrng(semilla)
    .mezclar(candidatas)
    .slice(0, parametros.palabras)
    .map((palabra) => palabra.texto);

  return {
    filas: parametros.filas,
    columnas: parametros.columnas,
    palabras: elegidas,
    direcciones: [...parametros.direcciones],
    relleno: [...alfabetoDeIdioma(diccionario.idioma)],
    semilla,
  };
}
