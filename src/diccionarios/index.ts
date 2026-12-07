/**
 * Superficie pública de los diccionarios (RF-46, C-03). Entrega palabras ya
 * resueltas por idioma y categoría, con la normalización única del proyecto.
 * Sin motor, interfaz, DOM, persistencia ni red: solo datos y derivaciones.
 */
import { normalizar } from "../comun/normalizacion.ts";
import { CATEGORIAS, VERSION_CONTENIDO } from "./catalogo.ts";
import type { Categoria, Idioma } from "./catalogo.ts";

export { CATEGORIAS, IDIOMAS, VERSION_CONTENIDO } from "./catalogo.ts";
export type { Categoria, Idioma } from "./catalogo.ts";

/** Una palabra lista para el motor, con su clave normalizada (I-12). */
export interface Palabra {
  /** Texto mostrado, con tildes, diéresis y ñ originales (RF-09). */
  texto: string;
  /** Clave de la normalización única; reproducible en motor y validación. */
  normalizado: string;
  /** Longitud en caracteres del texto mostrado, de 3 a 12. */
  longitud: number;
}

/**
 * Diccionario resuelto de una categoría e idioma. `longitudes` y `frecuencias`
 * se derivan de las palabras en cada lectura; no se mantienen a mano.
 */
export interface Diccionario {
  idioma: Idioma;
  categoria: string;
  nombre: string;
  version: string;
  palabras: readonly Palabra[];
  /** Longitudes distintas disponibles, de menor a mayor. */
  longitudes: readonly number[];
  /** Número de palabras disponibles para cada longitud. */
  frecuencias: Readonly<Record<number, number>>;
}

/** Retorna las categorías disponibles; el orden es el de presentación. */
export function listarCategorias(): readonly Categoria[] {
  return CATEGORIAS;
}

/** Resuelve un diccionario por categoría e idioma, o falla si no existe. */
export function obtenerDiccionario(categoriaId: string, idioma: Idioma): Diccionario {
  const categoria = CATEGORIAS.find((c) => c.id === categoriaId);
  if (!categoria) throw new Error(`Categoría desconocida: ${categoriaId}`);
  const textos = categoria.palabras[idioma];
  if (!textos) throw new Error(`Idioma desconocido: ${idioma}`);

  const palabras = textos.map((texto) => ({
    texto,
    normalizado: normalizar(texto),
    longitud: texto.length,
  }));
  const frecuencias: Record<number, number> = {};
  for (const palabra of palabras) {
    frecuencias[palabra.longitud] = (frecuencias[palabra.longitud] ?? 0) + 1;
  }
  const longitudes = Object.keys(frecuencias)
    .map(Number)
    .sort((a, b) => a - b);

  return {
    idioma,
    categoria: categoria.id,
    nombre: categoria.nombre[idioma],
    version: VERSION_CONTENIDO,
    palabras,
    longitudes,
    frecuencias,
  };
}
