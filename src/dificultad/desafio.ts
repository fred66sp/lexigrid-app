/**
 * Desafío diario determinista (RF-40, RF-41, D-11). Política explícita:
 *
 * - Corte en fecha UTC (`AAAA-MM-DD`), no en la fecha local del dispositivo.
 * - La clave incluye el idioma activo y `VERSION_CONTENIDO`.
 * - La semilla es FNV-1a de 32 bits sobre la cadena `fecha|idioma|versión`,
 *   con separador `|` y unidades de código UTF-16. Misma clave, misma semilla;
 *   distinta clave, semilla distinta con altísima probabilidad.
 */
import type { Diccionario, Idioma } from "../diccionarios/index.ts";
import type { ConfiguracionMotor } from "../motor/index.ts";
import type { NivelDificultad } from "./niveles.ts";
import { configuracionDeNivel } from "./niveles.ts";

const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** Clave completa del desafío diario. La fecha debe ser `AAAA-MM-DD` en UTC. */
export interface ClaveDesafioDiario {
  readonly fecha: string;
  readonly idioma: Idioma;
  readonly versionContenido: string;
}

/** Fecha UTC en el formato `AAAA-MM-DD` que usa la clave del desafío. */
export function fechaUtc(fecha: Date): string {
  const anio = fecha.getUTCFullYear();
  const mes = String(fecha.getUTCMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getUTCDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

/** FNV-1a de 32 bits, estable entre plataformas y sin dependencias. */
export function semillaDesafioDiario(clave: ClaveDesafioDiario): number {
  const texto = `${clave.fecha}|${clave.idioma}|${clave.versionContenido}`;
  let hash = FNV_OFFSET_BASIS;
  for (let indice = 0; indice < texto.length; indice += 1) {
    hash ^= texto.charCodeAt(indice);
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }
  return hash >>> 0;
}

export interface DesafioDiario {
  readonly fecha: string;
  readonly semilla: number;
  readonly configuracion: ConfiguracionMotor;
}

/**
 * Configuración del desafío para una fecha, diccionario (idioma y versión) y
 * nivel. Dos sesiones con la misma clave reciben la misma semilla y
 * configuración; el tablero lo produce el motor de forma determinista.
 */
export function configuracionDesafioDiario(
  diccionario: Diccionario,
  fecha: Date,
  nivel: NivelDificultad = "normal",
): DesafioDiario {
  const clave: ClaveDesafioDiario = {
    fecha: fechaUtc(fecha),
    idioma: diccionario.idioma,
    versionContenido: diccionario.version,
  };
  const semilla = semillaDesafioDiario(clave);
  return {
    fecha: clave.fecha,
    semilla,
    configuracion: configuracionDeNivel(nivel, diccionario, semilla),
  };
}
