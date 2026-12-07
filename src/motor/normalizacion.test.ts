import { describe, expect, it } from "vitest";
import { normalizar } from "../comun/normalizacion.ts";
import { DIRECCIONES_OCHO } from "./direcciones.ts";
import { generar } from "./generacion.ts";

const ALFABETO = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];

describe("normalización única (I-12, D-12)", () => {
  const corpus: Array<[string, string]> = [
    ["niño", "NIÑO"],
    ["pingüino", "PINGUINO"],
    ["árbol", "ARBOL"],
    ["ñ", "Ñ"],
    ["cañón", "CAÑON"],
  ];

  it.each(corpus)("%s → %s", (entrada, esperado) => {
    expect(normalizar(entrada)).toBe(esperado);
  });

  it("es idempotente sobre su propia salida", () => {
    for (const [entrada] of corpus) {
      const unaVez = normalizar(entrada);
      expect(normalizar(unaVez)).toBe(unaVez);
    }
  });

  it("el motor registra la misma clave que la función única", () => {
    const partida = generar({
      filas: 15,
      columnas: 15,
      palabras: ["NIÑO", "PINGÜINO", "ÁRBOL", "CAÑÓN"],
      direcciones: [...DIRECCIONES_OCHO],
      relleno: ALFABETO,
      semilla: 7,
    });

    expect(partida.objetivos).toHaveLength(4);
    for (const colocacion of partida.objetivos) {
      expect(colocacion.textoNormalizado).toBe(normalizar(colocacion.textoMostrado));
    }
  });
});
