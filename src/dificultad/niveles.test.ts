/**
 * Cinco niveles de dificultad (RF-35, RF-36, D-05): tabla completa, parámetros
 * materialmente distintos y tableros observables diferentes con la misma
 * categoría y semilla.
 */
import { describe, expect, it } from "vitest";
import { obtenerDiccionario } from "../diccionarios/index.ts";
import { DIRECCIONES_OCHO, generar } from "../motor/index.ts";
import type { NivelDificultad } from "./niveles.ts";
import { configuracionDeNivel, NIVELES, NIVELES_DIFICULTAD, parametrosDeNivel } from "./niveles.ts";

const DICCIONARIO = obtenerDiccionario("animales", "es");
const SEMILLA = 42;

function partidaDe(nivel: NivelDificultad) {
  return generar(configuracionDeNivel(nivel, DICCIONARIO, SEMILLA));
}

describe("tabla de niveles (RF-35, D-05)", () => {
  it("existen exactamente los cinco niveles nombrados y en orden", () => {
    expect(NIVELES_DIFICULTAD).toEqual(["principiante", "facil", "normal", "dificil", "experto"]);
    expect(NIVELES.map((nivel) => nivel.id)).toEqual([...NIVELES_DIFICULTAD]);
    for (const nivel of NIVELES) {
      expect(nivel.filas).toBeGreaterThanOrEqual(7);
      expect(nivel.columnas).toBeGreaterThanOrEqual(7);
      expect(nivel.filas * nivel.columnas).toBeLessThanOrEqual(340);
      expect(nivel.palabras).toBeGreaterThan(0);
      expect(nivel.longitudMinima).toBeLessThanOrEqual(nivel.longitudMaxima);
      expect(nivel.direcciones.length).toBeGreaterThan(0);
      expect(nivel.direcciones.length).toBeLessThanOrEqual(DIRECCIONES_OCHO.length);
      for (const direccion of nivel.direcciones) expect(DIRECCIONES_OCHO).toContain(direccion);
    }
  });

  it("cada nivel deriva su configuración de forma determinista", () => {
    for (const nivel of NIVELES) {
      expect(configuracionDeNivel(nivel.id, DICCIONARIO, SEMILLA)).toEqual(
        configuracionDeNivel(nivel.id, DICCIONARIO, SEMILLA),
      );
    }
  });

  it("cada nivel usa el número, dimensiones y longitudes declarados", () => {
    for (const nivel of NIVELES) {
      const configuracion = configuracionDeNivel(nivel.id, DICCIONARIO, SEMILLA);
      expect(configuracion.filas).toBe(nivel.filas);
      expect(configuracion.columnas).toBe(nivel.columnas);
      expect(configuracion.palabras).toHaveLength(nivel.palabras);
      expect(new Set(configuracion.direcciones).size).toBe(configuracion.direcciones.length);
      for (const palabra of configuracion.palabras) {
        expect(palabra.length).toBeGreaterThanOrEqual(nivel.longitudMinima);
        expect(palabra.length).toBeLessThanOrEqual(nivel.longitudMaxima);
      }
    }
  });
});

describe("diferencia observable entre niveles (RF-36)", () => {
  it("con la misma categoría y semilla los cinco tableros difieren", () => {
    const firmas = new Set(
      NIVELES.map((nivel) => {
        const partida = partidaDe(nivel.id);
        return `${partida.tablero.filas}x${partida.tablero.columnas}:${partida.objetivos.length}:${partida.tablero.celdas.flat().join("")}`;
      }),
    );
    expect(firmas.size).toBe(NIVELES.length);
  });

  it("los parámetros de la tabla cambian materialmente entre niveles", () => {
    const perfiles = NIVELES.map((nivel) =>
      [
        `${nivel.filas}x${nivel.columnas}`,
        nivel.palabras,
        `${nivel.longitudMinima}-${nivel.longitudMaxima}`,
        nivel.direcciones.length,
        nivel.pistasDisponibles,
      ].join("|"),
    );
    expect(new Set(perfiles).size).toBe(NIVELES.length);
  });

  it("un nivel desconocido es un error de programa", () => {
    expect(() => parametrosDeNivel("imposible" as NivelDificultad)).toThrow(RangeError);
  });
});
