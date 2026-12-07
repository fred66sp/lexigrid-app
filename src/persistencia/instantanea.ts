/**
 * Instantánea serializable de la partida (C-06, RF-53, RF-54). No guarda el
 * tablero: guarda la configuración completa del motor (palabras elegidas,
 * relleno, direcciones y semilla) y las versiones, con las que el tablero se
 * regenera de forma determinista. Los textos encontrados se guardan
 * normalizados; la vista los resuelve contra los objetivos regenerados.
 *
 * Esquema versionado por el envoltorio de `registro.ts`. Un registro con otra
 * versión, forma inválida o versión de generador distinta se descarta entero y
 * se informa (RF-57).
 */
import type { Idioma } from "../diccionarios/index.ts";
import type { NivelDificultad } from "../dificultad/niveles.ts";
import { NIVELES_DIFICULTAD } from "../dificultad/niveles.ts";
import type { AyudasPartida, EstadoCiclo, IntentosSeleccion, ModoJuego } from "../dominio/partida.ts";
import { ESTADOS_CICLO, MODOS_JUEGO } from "../dominio/partida.ts";
import type { Direccion } from "../motor/index.ts";
import { DIRECCIONES_OCHO } from "../motor/index.ts";
import type { Almacen } from "./almacen.ts";
import type { ResultadoRegistro } from "./registro.ts";
import { CLAVES, cargarRegistro, guardarRegistro } from "./registro.ts";
import {
  esCadenaDeLista,
  esCadenaNoVacia,
  esEnteroNoNegativo,
  esListaDeCadenas,
  esObjeto,
} from "./validacion.ts";

export interface ConfiguracionInstantanea {
  readonly idioma: Idioma;
  readonly categoriaId: string;
  readonly nivel: NivelDificultad;
  readonly modo: ModoJuego;
  readonly filas: number;
  readonly columnas: number;
  /** Palabras exactas con las que se generó el tablero, en su orden de entrada. */
  readonly palabras: readonly string[];
  /** Alfabeto de relleno exacto. */
  readonly relleno: readonly string[];
  readonly direcciones: readonly Direccion[];
  readonly listaPropia: readonly string[];
  readonly semilla: number;
}

export interface EstadoInstantanea {
  readonly ciclo: EstadoCiclo;
  readonly encontradas: readonly string[];
  readonly ayudas: AyudasPartida;
  readonly intentos: IntentosSeleccion;
  readonly transcurridoMs: number;
}

export interface Instantanea {
  readonly configuracion: ConfiguracionInstantanea;
  readonly versionGenerador: string;
  readonly versionContenido: string;
  readonly estado: EstadoInstantanea;
}

function esListaDirecciones(valor: unknown): valor is readonly Direccion[] {
  return (
    Array.isArray(valor) &&
    valor.length > 0 &&
    valor.every((elemento) => DIRECCIONES_OCHO.some((direccion) => direccion === elemento))
  );
}

function esListaNoVacia(valor: unknown): valor is readonly string[] {
  return esListaDeCadenas(valor) && valor.length > 0 && valor.every((elemento) => elemento.length > 0);
}

function esConfiguracion(valor: unknown): valor is ConfiguracionInstantanea {
  return (
    esObjeto(valor) &&
    esCadenaDeLista(valor.idioma, ["es", "en"]) &&
    esCadenaNoVacia(valor.categoriaId) &&
    esCadenaDeLista(valor.nivel, NIVELES_DIFICULTAD) &&
    esCadenaDeLista(valor.modo, MODOS_JUEGO) &&
    esEnteroNoNegativo(valor.filas) &&
    esEnteroNoNegativo(valor.columnas) &&
    valor.filas > 0 &&
    valor.columnas > 0 &&
    esListaNoVacia(valor.palabras) &&
    esListaNoVacia(valor.relleno) &&
    esListaDirecciones(valor.direcciones) &&
    esListaDeCadenas(valor.listaPropia) &&
    esEnteroNoNegativo(valor.semilla)
  );
}

function esAyudas(valor: unknown): valor is AyudasPartida {
  return (
    esObjeto(valor) &&
    esEnteroNoNegativo(valor.pistasDisponibles) &&
    esEnteroNoNegativo(valor.pistasUsadas) &&
    esEnteroNoNegativo(valor.reveladas) &&
    typeof valor.solucionUsada === "boolean" &&
    valor.pistasUsadas <= valor.pistasDisponibles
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

function esEstado(valor: unknown): valor is EstadoInstantanea {
  return (
    esObjeto(valor) &&
    esCadenaDeLista(valor.ciclo, ESTADOS_CICLO) &&
    esListaDeCadenas(valor.encontradas) &&
    esAyudas(valor.ayudas) &&
    esIntentos(valor.intentos) &&
    typeof valor.transcurridoMs === "number" &&
    Number.isFinite(valor.transcurridoMs) &&
    valor.transcurridoMs >= 0
  );
}

export function esInstantanea(valor: unknown): valor is Instantanea {
  return (
    esObjeto(valor) &&
    esConfiguracion(valor.configuracion) &&
    esCadenaNoVacia(valor.versionGenerador) &&
    esCadenaNoVacia(valor.versionContenido) &&
    esEstado(valor.estado)
  );
}

export function cargarInstantanea(almacen: Almacen): ResultadoRegistro<Instantanea> {
  return cargarRegistro(almacen, CLAVES.instantanea, esInstantanea);
}

export function guardarInstantanea(almacen: Almacen, instantanea: Instantanea): void {
  guardarRegistro(almacen, CLAVES.instantanea, instantanea);
}
