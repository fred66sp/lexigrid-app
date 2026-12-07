import { describe, expect, it } from "vitest";
import { DIRECCIONES_OCHO } from "./direcciones.ts";
import { generar } from "./generacion.ts";
import type { Colocacion, Partida, Tablero } from "./tipos.ts";
import { buscarTrayectorias, validarPartida } from "./validacion.ts";

const ALFABETO = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];

function partidaValida(): Partida {
  return generar({
    filas: 12,
    columnas: 12,
    palabras: ["CASA", "PERRO", "GATO", "LUNA", "SOL", "MAR"],
    direcciones: [...DIRECCIONES_OCHO],
    relleno: ALFABETO,
    semilla: 3,
  });
}

describe("validador independiente (RF-07, RF-08)", () => {
  it("acepta una partida generada", () => {
    expect(validarPartida(partidaValida(), [...DIRECCIONES_OCHO])).toEqual({
      valida: true,
      problemas: [],
    });
  });

  it("detecta una colocación fuera de los límites (I-03)", () => {
    const partida = JSON.parse(JSON.stringify(partidaValida())) as Partida;
    const colocacion = partida.tablero.colocaciones[0];
    if (!colocacion) throw new Error("Sin colocaciones");
    colocacion.inicio = { fila: -1, columna: 0 };
    colocacion.celdas[0] = { fila: -1, columna: 0 };
    const { problemas } = validarPartida(partida, [...DIRECCIONES_OCHO]);
    expect(problemas.some((p) => p.startsWith("I-03"))).toBe(true);
  });

  it("detecta una dirección no permitida (I-07)", () => {
    const { problemas } = validarPartida(partidaValida(), ["E"]);
    expect(problemas.some((p) => p.startsWith("I-07"))).toBe(true);
  });

  it("detecta una celda vacía (I-01)", () => {
    const partida = JSON.parse(JSON.stringify(partidaValida())) as Partida;
    const primeraFila = partida.tablero.celdas[0];
    if (!primeraFila) throw new Error("Sin primera fila");
    primeraFila[0] = "";
    expect(validarPartida(partida, [...DIRECCIONES_OCHO]).problemas).toContainEqual(
      expect.stringContaining("I-01"),
    );
  });

  it("detecta una palabra con dos trayectorias (I-06)", () => {
    const colocacion: Colocacion = {
      textoMostrado: "ABA",
      textoNormalizado: "ABA",
      inicio: { fila: 0, columna: 0 },
      fin: { fila: 0, columna: 2 },
      direccion: "E",
      celdas: [
        { fila: 0, columna: 0 },
        { fila: 0, columna: 1 },
        { fila: 0, columna: 2 },
      ],
    };
    const tablero: Tablero = {
      filas: 3,
      columnas: 3,
      celdas: [
        ["A", "B", "A"],
        ["X", "X", "X"],
        ["A", "B", "A"],
      ],
      colocaciones: [colocacion],
    };
    const partida: Partida = {
      tablero,
      objetivos: [colocacion],
      semilla: 1,
      versionGenerador: "prueba",
      intentos: 1,
    };
    const { problemas } = validarPartida(partida, ["E"]);
    expect(problemas.some((p) => p.startsWith("I-06"))).toBe(true);
  });

  it("detecta la misma palabra colocada dos veces (I-06)", () => {
    const partida = JSON.parse(JSON.stringify(partidaValida())) as Partida;
    const colocacion = partida.tablero.colocaciones[0];
    if (!colocacion) throw new Error("Sin colocaciones");
    partida.tablero.colocaciones.push(JSON.parse(JSON.stringify(colocacion)) as Colocacion);
    expect(
      validarPartida(partida, [...DIRECCIONES_OCHO]).problemas.some((p) =>
        p.includes("colocada más de una vez"),
      ),
    ).toBe(true);
  });
});

describe("búsqueda de trayectorias (C-04)", () => {
  it("encuentra las ocho direcciones desde una celda central", () => {
    const tablero: Tablero = {
      filas: 3,
      columnas: 3,
      celdas: [
        ["B", "B", "B"],
        ["B", "A", "B"],
        ["B", "B", "B"],
      ],
      colocaciones: [],
    };
    expect(buscarTrayectorias(tablero, "AB", [...DIRECCIONES_OCHO])).toHaveLength(8);
  });

  it("no cuenta dos veces el mismo recorrido leído en sentidos opuestos", () => {
    const tablero: Tablero = {
      filas: 1,
      columnas: 3,
      celdas: [["A", "B", "A"]],
      colocaciones: [],
    };
    expect(buscarTrayectorias(tablero, "ABA", ["E", "O"])).toHaveLength(1);
  });

  it("retorna vacío cuando la palabra no está", () => {
    const tablero: Tablero = {
      filas: 2,
      columnas: 2,
      celdas: [
        ["A", "B"],
        ["C", "D"],
      ],
      colocaciones: [],
    };
    expect(buscarTrayectorias(tablero, "ZZ", [...DIRECCIONES_OCHO])).toEqual([]);
  });
});
