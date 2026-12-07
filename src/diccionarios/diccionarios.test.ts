/**
 * Invariantes de los diccionarios (RF-45, RF-46, C-03, I-12). Prueban los datos
 * y la API de lectura; no tocan el motor ni la interfaz.
 */
import { describe, expect, it } from "vitest";
import { normalizar } from "../comun/normalizacion.ts";
import {
  CATEGORIAS,
  IDIOMAS,
  VERSION_CONTENIDO,
  listarCategorias,
  obtenerDiccionario,
} from "./index.ts";
import type { Idioma } from "./index.ts";

/** Alfabeto admitido por idioma: minúsculas y, en español, tildes, diéresis y ñ. */
const ALFABETO: Record<Idioma, RegExp> = {
  es: /^[a-záéíóúüñ]+$/u,
  en: /^[a-z]+$/,
};

/** Marcadores de relleno evidentes; el vocabulario real no cae aquí. */
const RELLENO = /^(.)\1{2,}$|^(abc|asdf|foo|bar|baz|xxx|zzz|ejemplo|placeholder|lorem|ipsum|dummy)$/;

const LONGITUDES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

describe("catálogo de diccionarios", () => {
  it("contiene al menos las doce categorías y todas sus combinaciones", () => {
    expect(CATEGORIAS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(CATEGORIAS.map((c) => c.id)).size).toBe(CATEGORIAS.length);
    for (const categoria of CATEGORIAS) {
      expect(categoria.id).toMatch(/^[a-z]+$/);
      expect(categoria.nombre.es.trim()).not.toBe("");
      expect(categoria.nombre.en.trim()).not.toBe("");
      for (const idioma of IDIOMAS) {
        expect(categoria.palabras[idioma].length).toBeGreaterThanOrEqual(60);
      }
    }
    expect(listarCategorias()).toBe(CATEGORIAS);
  });

  it("resuelve la versión del contenido común", () => {
    expect(VERSION_CONTENIDO).toMatch(/^\d{4}\.\d{2}\.\d+$/);
  });

  it("falla con una categoría o un idioma desconocidos", () => {
    expect(() => obtenerDiccionario("inexistente", "es")).toThrow(/Categoría desconocida/);
    expect(() => obtenerDiccionario("naturaleza", "fr" as Idioma)).toThrow(/Idioma desconocido/);
  });
});

for (const categoria of CATEGORIAS) {
  describe(`diccionario ${categoria.id}`, () => {
    for (const idioma of IDIOMAS) {
      it(`${idioma}: al menos 60 palabras`, () => {
        expect(obtenerDiccionario(categoria.id, idioma).palabras.length).toBeGreaterThanOrEqual(60);
      });

      it(`${idioma}: solo letras admitidas, sin vacíos ni relleno`, () => {
        const { palabras } = obtenerDiccionario(categoria.id, idioma);
        for (const palabra of palabras) {
          expect(palabra.texto.trim()).not.toBe("");
          expect(palabra.texto).toBe(palabra.texto.toLowerCase());
          expect(palabra.texto).toMatch(ALFABETO[idioma]);
          expect(palabra.texto).not.toMatch(RELLENO);
        }
      });

      it(`${idioma}: sin duplicados bajo la normalización única`, () => {
        const { palabras } = obtenerDiccionario(categoria.id, idioma);
        const claves = palabras.map((p) => p.normalizado);
        expect(new Set(claves).size).toBe(claves.length);
        for (const palabra of palabras) {
          expect(palabra.normalizado).toBe(normalizar(palabra.texto));
        }
      });

      it(`${idioma}: cubre las longitudes 3 a 12 con vocabulario suficiente`, () => {
        const diccionario = obtenerDiccionario(categoria.id, idioma);
        expect(diccionario.longitudes).toEqual(LONGITUDES);
        for (const palabra of diccionario.palabras) {
          expect(palabra.longitud).toBeGreaterThanOrEqual(3);
          expect(palabra.longitud).toBeLessThanOrEqual(12);
        }
        for (const longitud of LONGITUDES) {
          const minimo = longitud <= 10 ? 3 : 2;
          expect(diccionario.frecuencias[longitud], `longitud ${longitud}`).toBeGreaterThanOrEqual(minimo);
        }
      });

      it(`${idioma}: los metadatos derivan de las palabras`, () => {
        const diccionario = obtenerDiccionario(categoria.id, idioma);
        const recuento: Record<number, number> = {};
        for (const palabra of diccionario.palabras) {
          recuento[palabra.longitud] = (recuento[palabra.longitud] ?? 0) + 1;
        }
        expect(diccionario.frecuencias).toEqual(recuento);
        expect(Object.values(diccionario.frecuencias).reduce((a, b) => a + b, 0)).toBe(
          diccionario.palabras.length,
        );
        expect(diccionario.version).toBe(VERSION_CONTENIDO);
        expect(diccionario.nombre).toBe(categoria.nombre[idioma]);
      });
    }
  });
}
