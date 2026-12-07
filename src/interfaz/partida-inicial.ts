/**
 * Composición mínima de la partida de arranque: diccionario existente, motor y
 * estado de dominio. Vive en la interfaz porque elegir categoría, idioma y
 * semilla es composición de la aplicación (C-13); el dominio no la conoce.
 */
import { obtenerDiccionario } from "../diccionarios/index.ts";
import type { EstadoPartida } from "../dominio/partida.ts";
import { crearEstadoPartida } from "../dominio/partida.ts";
import type { ConfiguracionMotor } from "../motor/index.ts";
import { DIRECCIONES_OCHO, generar } from "../motor/index.ts";

const ALFABETO = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];
/** Categoría de arranque y su nombre visible, una sola fuente para ambas cosas. */
export const CATEGORIA_INICIAL = { id: "animales", nombre: "Animales" } as const;
const IDIOMA = "es";
const FILAS = 10;
const COLUMNAS = 10;
const PALABRAS = 6;
const LONGITUD_MINIMA = 4;
const LONGITUD_MAXIMA = 6;
const SEMILLA_INICIAL = 1;

/** Configuración exacta de la partida de arranque (misma que usa la instantánea). */
export function configuracionPartidaInicial(): ConfiguracionMotor {
  const diccionario = obtenerDiccionario(CATEGORIA_INICIAL.id, IDIOMA);
  const palabras = diccionario.palabras
    .filter((palabra) => palabra.longitud >= LONGITUD_MINIMA && palabra.longitud <= LONGITUD_MAXIMA)
    .slice(0, PALABRAS)
    .map((palabra) => palabra.texto);
  return {
    filas: FILAS,
    columnas: COLUMNAS,
    palabras,
    direcciones: [...DIRECCIONES_OCHO],
    relleno: [...ALFABETO],
    semilla: SEMILLA_INICIAL,
  };
}

export function crearPartidaInicial(): EstadoPartida {
  return crearEstadoPartida(generar(configuracionPartidaInicial()));
}
