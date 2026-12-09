import { describe, expect, it } from "vitest";
import { normalizar } from "../comun/normalizacion.ts";
import { DIRECCIONES_OCHO } from "./direcciones.ts";
import { generar, VERSION_GENERADOR } from "./generacion.ts";
import type { ConfiguracionMotor, Partida } from "./tipos.ts";
import { buscarTrayectorias, validarPartida } from "./validacion.ts";

const ALFABETO = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];

function configuracion(cambios: Partial<ConfiguracionMotor> = {}): ConfiguracionMotor {
  return {
    filas: 12,
    columnas: 12,
    palabras: ["CASA", "PERRO", "GATO", "LUNA", "SOL", "MAR"],
    direcciones: [...DIRECCIONES_OCHO],
    relleno: ALFABETO,
    semilla: 1,
    ...cambios,
  };
}

function firma(partida: Partida): string {
  return JSON.stringify(partida);
}

function celdasDe(partida: Partida, indice: number): string {
  const colocacion = partida.objetivos[indice];
  if (!colocacion) throw new Error(`Colocación ${indice} inexistente`);
  return colocacion.celdas.map((c) => partida.tablero.celdas[c.fila]?.[c.columna] ?? "").join("");
}

describe("reproducibilidad (RF-02, RF-14, I-08)", () => {
  it.each([0, 1, 7, 42, 1234, 0xffffffff])("la semilla %i produce la misma partida dos veces", (semilla) => {
    const primera = generar(configuracion({ semilla }));
    const segunda = generar(configuracion({ semilla }));
    expect(firma(segunda)).toBe(firma(primera));
  });

  it("semillas distintas producen tableros distintos", () => {
    const tableros = new Set(
      Array.from({ length: 12 }, (_, semilla) => firma(generar(configuracion({ semilla })))),
    );
    expect(tableros.size).toBeGreaterThan(1);
  });

  it("registra semilla y versión del generador en cada partida", () => {
    const partida = generar(configuracion({ semilla: 0xdeadbeef }));
    expect(partida.semilla).toBe(0xdeadbeef);
    expect(partida.versionGenerador).toBe(VERSION_GENERADOR);
    expect(VERSION_GENERADOR).toMatch(/^\d+\.\d+\.\d+$/);
    expect(partida.intentos).toBeGreaterThanOrEqual(1);
    expect(partida.objetivos).toBe(partida.tablero.colocaciones);
  });
});

describe("forma del tablero (RF-01, RF-05, RF-06, I-01)", () => {
  it("respeta filas y columnas en tableros cuadrados y rectangulares", () => {
    const casos: Array<[number, number]> = [
      [12, 12],
      [8, 14],
      [15, 9],
    ];
    for (const [filas, columnas] of casos) {
      const partida = generar(configuracion({ filas, columnas }));
      expect(partida.tablero.filas).toBe(filas);
      expect(partida.tablero.columnas).toBe(columnas);
      expect(partida.tablero.celdas).toHaveLength(filas);
      for (const fila of partida.tablero.celdas) {
        expect(fila).toHaveLength(columnas);
        for (const celda of fila) expect([...celda]).toHaveLength(1);
      }
    }
  });

  it("conserva todas las palabras completas y sin deformar", () => {
    for (let semilla = 0; semilla < 15; semilla += 1) {
      const partida = generar(configuracion({ semilla }));
      partida.objetivos.forEach((colocacion, indice) => {
        expect(celdasDe(partida, indice)).toBe(colocacion.textoNormalizado);
        expect([...colocacion.celdas]).toHaveLength([...colocacion.textoMostrado].length);
      });
    }
  });
});

describe("direcciones (RF-03, I-07)", () => {
  it("cubre las ocho direcciones sobre un lote de semillas", () => {
    const usadas = new Set<string>();
    for (let semilla = 0; semilla < 60; semilla += 1) {
      const partida = generar(
        configuracion({
          filas: 14,
          columnas: 14,
          palabras: ["MURCIELAGO", "ELEFANTE", "TELESCOPIO", "MONTANA", "GALAXIA", "ORQUESTA"],
          semilla,
        }),
      );
      for (const colocacion of partida.objetivos) usadas.add(colocacion.direccion);
    }
    expect([...usadas].sort()).toEqual([...DIRECCIONES_OCHO].sort());
  });

  it("nunca usa una dirección fuera del conjunto permitido", () => {
    const permitidas = ["E", "S", "SE"] as const;
    for (let semilla = 0; semilla < 20; semilla += 1) {
      const partida = generar(configuracion({ direcciones: [...permitidas], semilla }));
      for (const colocacion of partida.objetivos) {
        expect(permitidas).toContain(colocacion.direccion);
      }
      expect(validarPartida(partida, [...permitidas]).valida).toBe(true);
    }
  });
});

describe("intersecciones (RF-04, I-04)", () => {
  it("produce intersecciones compatibles y validadas", () => {
    let intersecciones = 0;
    for (let semilla = 0; semilla < 15; semilla += 1) {
      const partida = generar(configuracion({ semilla }));
      const ocupacion = new Map<string, number>();
      for (const colocacion of partida.objetivos) {
        for (const celda of colocacion.celdas) {
          const clave = `${celda.fila},${celda.columna}`;
          ocupacion.set(clave, (ocupacion.get(clave) ?? 0) + 1);
        }
      }
      for (const cuenta of ocupacion.values()) if (cuenta > 1) intersecciones += 1;
      expect(validarPartida(partida, [...DIRECCIONES_OCHO])).toEqual({
        valida: true,
        problemas: [],
      });
    }
    expect(intersecciones).toBeGreaterThan(0);
  });
});

describe("validez y ambigüedad (I-02, I-05, I-06, RF-07, RF-08)", () => {
  it("ninguna palabra objetivo queda imposible ni con más de una trayectoria", () => {
    for (let semilla = 0; semilla < 40; semilla += 1) {
      const partida = generar(configuracion({ semilla }));
      const resultado = validarPartida(partida, [...DIRECCIONES_OCHO]);
      expect(resultado.problemas).toEqual([]);

      for (const colocacion of partida.objetivos) {
        const trayectorias = buscarTrayectorias(partida.tablero, colocacion.textoNormalizado, [
          ...DIRECCIONES_OCHO,
        ]);
        expect(trayectorias).toHaveLength(1);
        expect(trayectorias[0]).toEqual(colocacion.celdas);
      }
    }
  });

  it("la validación detecta una celda alterada", () => {
    const partida = generar(configuracion());
    const colocacion = partida.objetivos[0];
    if (!colocacion) throw new Error("Sin colocaciones");
    const celda = colocacion.celdas[0];
    if (!celda) throw new Error("Sin celdas");
    const fila = partida.tablero.celdas[celda.fila];
    if (!fila) throw new Error("Sin fila");
    fila[celda.columna] = fila[celda.columna] === "Z" ? "Y" : "Z";
    expect(validarPartida(partida, [...DIRECCIONES_OCHO]).valida).toBe(false);
  });
});

describe("Unicode en el tablero (RF-09, I-12)", () => {
  it("el tablero muestra la clave normalizada y la colocación conserva el texto mostrado", () => {
    const partida = generar(
      configuracion({
        palabras: ["NIÑO", "PINGÜINO", "ÁRBOL", "CAÑÓN"],
        filas: 15,
        columnas: 15,
      }),
    );
    partida.objetivos.forEach((colocacion, indice) => {
      expect(celdasDe(partida, indice)).toBe(colocacion.textoNormalizado);
      // RF-09: el texto mostrado conserva los caracteres originales.
      expect(colocacion.textoMostrado).toMatch(/[ÑÜÁ]/u);
    });
  });

  it("regresión: ninguna celda del tablero se distingue del relleno por minúsculas o diacríticos", () => {
    // Reproducción del defecto original: palabras objetivo con minúsculas y
    // tildes se colocaban tal cual en las celdas mientras el relleno iba
    // normalizado en mayúsculas. Toda celda debe ser ya su forma normalizada.
    const partida = generar(
      configuracion({
        palabras: ["niño", "árbol", "pingüino", "medicina", "sillón", "carta", "mouse", "teclado"],
        filas: 10,
        columnas: 10,
        direcciones: ["N", "S", "E", "O", "NE", "NO"],
        semilla: 20261209,
      }),
    );
    for (const fila of partida.tablero.celdas) {
      for (const celda of fila) {
        expect(celda).toBe(normalizar(celda));
      }
    }
    partida.objetivos.forEach((colocacion, indice) => {
      expect(celdasDe(partida, indice)).toBe(colocacion.textoNormalizado);
    });
  });
});
