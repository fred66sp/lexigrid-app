/**
 * Historial de partidas terminadas o abandonadas (RF-63). Entrada por partida
 * con fecha, modo, categoría, dificultad, idioma y resultado, más los datos de
 * los que derivan marcas, media, precisión y rachas.
 */
import type { Idioma } from "../diccionarios/index.ts";
import type { NivelDificultad } from "../dificultad/niveles.ts";
import { NIVELES_DIFICULTAD } from "../dificultad/niveles.ts";
import type { AyudasPartida, EstadoPartida, IntentosSeleccion, ModoJuego } from "../dominio/partida.ts";
import { MODOS_JUEGO } from "../dominio/partida.ts";
import type { Almacen } from "../persistencia/almacen.ts";
import type { ResultadoRegistro } from "../persistencia/registro.ts";
import { CLAVES, cargarRegistro, guardarRegistro } from "../persistencia/registro.ts";
import {
  esCadenaDeLista,
  esCadenaNoVacia,
  esEnteroNoNegativo,
  esObjeto,
} from "../persistencia/validacion.ts";
import { calcularPuntuacion } from "./puntuacion.ts";

export const RESULTADOS = ["completada", "abandonada"] as const;

export type ResultadoRegistrado = (typeof RESULTADOS)[number];

export interface RegistroPartida {
  /** Fecha ISO 8601 en UTC del cierre. */
  readonly fecha: string;
  readonly modo: ModoJuego;
  readonly categoria: string;
  readonly nivel: NivelDificultad;
  readonly idioma: Idioma;
  readonly resultado: ResultadoRegistrado;
  readonly tiempoMs: number;
  readonly puntuacion: number;
  readonly encontradas: number;
  readonly totalObjetivos: number;
  readonly ayudas: AyudasPartida;
  readonly intentos: IntentosSeleccion;
}

export interface DatosRegistro {
  readonly estado: EstadoPartida;
  readonly categoria: string;
  readonly nivel: NivelDificultad;
  readonly idioma: Idioma;
  readonly resultado: ResultadoRegistrado;
  readonly transcurridoMs: number;
  /** Instante del cierre; la vista lo aporta (C-11). */
  readonly fecha: string;
}

function esAyudas(valor: unknown): valor is AyudasPartida {
  return (
    esObjeto(valor) &&
    esEnteroNoNegativo(valor.pistasDisponibles) &&
    esEnteroNoNegativo(valor.pistasUsadas) &&
    esEnteroNoNegativo(valor.reveladas) &&
    typeof valor.solucionUsada === "boolean"
  );
}

function esIntentos(valor: unknown): valor is IntentosSeleccion {
  return (
    esObjeto(valor) &&
    esEnteroNoNegativo(valor.total) &&
    esEnteroNoNegativo(valor.acertados) &&
    valor.acertados <= valor.total
  );
}

function esFechaValida(valor: unknown): valor is string {
  return (
    typeof valor === "string" && /^\d{4}-\d{2}-\d{2}T/.test(valor) && !Number.isNaN(new Date(valor).getTime())
  );
}

export function esRegistroPartida(valor: unknown): valor is RegistroPartida {
  return (
    esObjeto(valor) &&
    esFechaValida(valor.fecha) &&
    esCadenaDeLista(valor.modo, MODOS_JUEGO) &&
    esCadenaNoVacia(valor.categoria) &&
    esCadenaDeLista(valor.nivel, NIVELES_DIFICULTAD) &&
    esCadenaDeLista(valor.idioma, ["es", "en"]) &&
    esCadenaDeLista(valor.resultado, RESULTADOS) &&
    esEnteroNoNegativo(valor.tiempoMs) &&
    esEnteroNoNegativo(valor.puntuacion) &&
    esEnteroNoNegativo(valor.encontradas) &&
    esEnteroNoNegativo(valor.totalObjetivos) &&
    valor.encontradas <= valor.totalObjetivos &&
    esAyudas(valor.ayudas) &&
    esIntentos(valor.intentos)
  );
}

export function esHistorial(valor: unknown): valor is readonly RegistroPartida[] {
  return Array.isArray(valor) && valor.every(esRegistroPartida);
}

/** Deriva la entrada de historial de un estado cerrado; no lee el reloj. */
export function crearRegistro(datos: DatosRegistro): RegistroPartida {
  const { estado } = datos;
  return {
    fecha: datos.fecha,
    modo: estado.modo,
    categoria: datos.categoria,
    nivel: datos.nivel,
    idioma: datos.idioma,
    resultado: datos.resultado,
    tiempoMs: Math.max(0, Math.round(datos.transcurridoMs)),
    puntuacion: calcularPuntuacion({
      encontradas: estado.encontradas.length,
      transcurridoMs: datos.transcurridoMs,
      ayudas: estado.ayudas,
    }),
    encontradas: estado.encontradas.length,
    totalObjetivos: estado.objetivos.length,
    ayudas: estado.ayudas,
    intentos: estado.intentos,
  };
}

export function cargarHistorial(almacen: Almacen): ResultadoRegistro<readonly RegistroPartida[]> {
  return cargarRegistro(almacen, CLAVES.historial, esHistorial);
}

export function guardarHistorial(almacen: Almacen, historial: readonly RegistroPartida[]): void {
  guardarRegistro(almacen, CLAVES.historial, historial);
}
