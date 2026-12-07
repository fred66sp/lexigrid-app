/**
 * Personalización (RF-71 a RF-76, D-04): límites, lista propia validada
 * entrada por entrada y combinaciones inviables rechazadas por el motor.
 */
import { describe, expect, it } from "vitest";
import { obtenerDiccionario } from "../diccionarios/index.ts";
import { DIRECCIONES_OCHO, type ErrorGeneracion, esErrorGeneracion, generar } from "../motor/index.ts";
import {
  configuracionPersonalizada,
  LIMITES_PERSONALIZACION,
  validarListaPropia,
} from "./personalizacion.ts";

const DICCIONARIO = obtenerDiccionario("animales", "es");

function opciones(extra: Partial<Parameters<typeof configuracionPersonalizada>[0]> = {}) {
  return {
    filas: 10,
    columnas: 10,
    cantidadPalabras: 6,
    direcciones: [...DIRECCIONES_OCHO],
    idioma: "es" as const,
    semilla: 7,
    nivel: "normal" as const,
    ...extra,
  };
}

describe("lista propia (RF-75)", () => {
  it("señala vacías, duplicadas, longitudes y caracteres, y solo acepta las válidas", () => {
    const resultado = validarListaPropia(["CASA", "casa", "", "AB", "CA-SA", "NIÑO", "CASA"]);

    expect(resultado.validas).toEqual(["CASA", "NIÑO"]);
    expect(resultado.rechazadas).toEqual([
      { texto: "casa", motivo: "duplicada" },
      { texto: "", motivo: "vacia" },
      { texto: "AB", motivo: "longitud" },
      { texto: "CA-SA", motivo: "caracteres" },
      { texto: "CASA", motivo: "duplicada" },
    ]);
  });

  it("la lista válida llega al motor tal cual", () => {
    const compuesta = configuracionPersonalizada(
      opciones({ listaPropia: ["CASA", "PERRO", "LUNA"] }),
      DICCIONARIO,
    );
    expect(compuesta.rechazadas).toEqual([]);
    expect(compuesta.configuracion.palabras).toEqual(["CASA", "PERRO", "LUNA"]);

    const partida = generar(compuesta.configuracion);
    expect(partida.objetivos.map((objetivo) => objetivo.textoMostrado).sort()).toEqual([
      "CASA",
      "LUNA",
      "PERRO",
    ]);
  });

  it("una lista propia sin ninguna entrada válida se rechaza con error tipado", () => {
    try {
      configuracionPersonalizada(opciones({ listaPropia: ["", "AB", "CA-SA"] }), DICCIONARIO);
      throw new Error("La configuración debió fallar");
    } catch (error) {
      expect(esErrorGeneracion(error)).toBe(true);
      expect((error as ErrorGeneracion).codigo).toBe("CONFIGURACION_INVALIDA");
    }
  });
});

describe("límites de personalización (RF-71, RF-74, RF-76, D-04)", () => {
  it("acepta el mínimo y el máximo de dimensiones y palabras", () => {
    const minimo = configuracionPersonalizada(
      opciones({
        filas: LIMITES_PERSONALIZACION.filas.minimo,
        columnas: LIMITES_PERSONALIZACION.columnas.minimo,
        cantidadPalabras: LIMITES_PERSONALIZACION.palabras.minimo,
        nivel: "principiante",
      }),
      DICCIONARIO,
    );
    expect(minimo.configuracion.palabras).toHaveLength(1);

    const maximo = configuracionPersonalizada(
      opciones({
        filas: 17,
        columnas: 20,
        cantidadPalabras: LIMITES_PERSONALIZACION.palabras.maximo,
        nivel: "experto",
      }),
      DICCIONARIO,
    );
    expect(maximo.configuracion.filas * maximo.configuracion.columnas).toBe(340);
    expect(maximo.configuracion.palabras).toHaveLength(30);
  });

  it.each([
    ["demasiado pequeña", { filas: 6 }],
    ["demasiado grande", { columnas: 21 }],
    ["área excesiva", { filas: 20, columnas: 20 }],
    ["sin direcciones", { direcciones: [] }],
    ["cantidad no entera", { cantidadPalabras: 2.5 }],
  ])("rechaza una combinación %s con ErrorGeneracion", (_caso, extra) => {
    try {
      configuracionPersonalizada(opciones(extra), DICCIONARIO);
      throw new Error("La configuración debió fallar");
    } catch (error) {
      expect(esErrorGeneracion(error)).toBe(true);
      expect((error as ErrorGeneracion).codigo).toBe("CONFIGURACION_INVALIDA");
    }
  });

  it("rechaza más palabras de las disponibles en el diccionario", () => {
    const escaso = {
      ...DICCIONARIO,
      palabras: DICCIONARIO.palabras
        .filter((palabra) => palabra.longitud >= 4 && palabra.longitud <= 6)
        .slice(0, 2),
    };
    try {
      configuracionPersonalizada(
        opciones({ cantidadPalabras: 3, nivel: "normal", filas: 10, columnas: 10 }),
        escaso,
      );
      throw new Error("La configuración debió fallar");
    } catch (error) {
      expect(esErrorGeneracion(error)).toBe(true);
      expect((error as ErrorGeneracion).codigo).toBe("CONFIGURACION_INVALIDA");
    }
  });

  it("una combinación que no cabe en el tablero la rechaza el motor, no un bucle", () => {
    // Palabras de 12 letras en 7×7: la configuración es formalmente válida,
    // pero el motor la rechaza al no caber en ninguna dirección.
    const palabras = Array.from(
      { length: 12 },
      (_, indice) => `ABCDEFGHIJK${String.fromCharCode(65 + indice)}`,
    );
    const compuesta = configuracionPersonalizada(
      opciones({ filas: 7, columnas: 7, listaPropia: palabras, nivel: "principiante" }),
      DICCIONARIO,
    );
    try {
      generar(compuesta.configuracion);
      throw new Error("La generación debió fallar");
    } catch (error) {
      expect(esErrorGeneracion(error)).toBe(true);
      expect((error as ErrorGeneracion).codigo).toBe("PALABRA_NO_CABE");
    }
  });
});
