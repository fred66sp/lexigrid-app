/**
 * Preferencias persistidas (RF-77 a RF-79): apariencia, sonido e idioma.
 * Módulo puro con el almacén inyectado; la vista aplica los valores al abrir
 * y guarda cada cambio.
 */
import type { Idioma } from "../diccionarios/index.ts";
import type { Almacen } from "./almacen.ts";
import type { ResultadoRegistro } from "./registro.ts";
import { CLAVES, cargarRegistro, guardarRegistro } from "./registro.ts";
import { esObjeto } from "./validacion.ts";

export type Apariencia = "light" | "dark" | "";

export interface Preferencias {
  readonly apariencia: Apariencia;
  readonly sonido: boolean;
  readonly idioma: Idioma;
}

export const PREFERENCIAS_POR_DEFECTO: Preferencias = {
  apariencia: "",
  sonido: true,
  idioma: "es",
};

function esApariencia(valor: unknown): valor is Apariencia {
  return valor === "light" || valor === "dark" || valor === "";
}

function esIdioma(valor: unknown): valor is Idioma {
  return valor === "es" || valor === "en";
}

export function esPreferencias(valor: unknown): valor is Preferencias {
  return (
    esObjeto(valor) &&
    esApariencia(valor.apariencia) &&
    typeof valor.sonido === "boolean" &&
    esIdioma(valor.idioma)
  );
}

export function cargarPreferencias(almacen: Almacen): ResultadoRegistro<Preferencias> {
  return cargarRegistro(almacen, CLAVES.preferencias, esPreferencias);
}

export function guardarPreferencias(almacen: Almacen, preferencias: Preferencias): void {
  guardarRegistro(almacen, CLAVES.preferencias, preferencias);
}
