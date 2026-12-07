/**
 * Pruebas del dominio de partida (RF-26, RF-27, RF-28, RF-30, RF-34, C-04,
 * C-08). Se apoyan en partidas reales del motor en varias semillas: no simulan
 * la geometría a mano.
 */
import { describe, expect, it } from "vitest";
import type { Coordenada, Direccion, Partida } from "../motor/index.ts";
import { DIRECCIONES_OCHO, generar } from "../motor/index.ts";
import {
  cancelarSeleccion,
  completarSeleccion,
  crearEstadoPartida,
  esCeldaEncontrada,
  iniciarSeleccion,
  validarTrayectoria,
} from "./partida.ts";

const ALFABETO = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];
const SEMILLAS = [0, 1, 7, 42, 1234, 0xdeadbeef] as const;

function generarPartida(semilla: number): Partida {
  return generar({
    filas: 12,
    columnas: 12,
    palabras: ["CASA", "PERRO", "GATO", "LUNA", "SOL", "MAR"],
    direcciones: [...DIRECCIONES_OCHO],
    relleno: ALFABETO,
    semilla,
  });
}

function trazaInversa(celdas: readonly Coordenada[]): Coordenada[] {
  return [...celdas].reverse();
}

describe("coincidencia con objetivos (RF-26, RF-27)", () => {
  it.each(SEMILLAS)("semilla %i: cada objetivo coincide en ambos sentidos", (semilla) => {
    const estado = crearEstadoPartida(generarPartida(semilla));
    expect(estado.objetivos.length).toBeGreaterThan(0);

    for (const objetivo of estado.objetivos) {
      const directa = validarTrayectoria(estado, objetivo.celdas);
      expect(directa).toEqual({ valida: true, colocacion: objetivo });

      const inversa = validarTrayectoria(estado, trazaInversa(objetivo.celdas));
      expect(inversa).toEqual({ valida: true, colocacion: objetivo });
    }
  });

  it("las semillas cubren las ocho direcciones", () => {
    const vistas = new Set<Direccion>();
    for (let semilla = 0; semilla < 40 && vistas.size < DIRECCIONES_OCHO.length; semilla += 1) {
      for (const objetivo of generarPartida(semilla).objetivos) vistas.add(objetivo.direccion);
    }
    expect([...vistas].sort()).toEqual([...DIRECCIONES_OCHO].sort());
  });

  it("validar no altera el estado", () => {
    const estado = crearEstadoPartida(generarPartida(7));
    const objetivo = estado.objetivos[0];
    if (!objetivo) throw new Error("La partida no tiene objetivos");
    validarTrayectoria(estado, objetivo.celdas);
    expect(estado.encontradas).toHaveLength(0);
    expect(estado.provisional).toHaveLength(0);
  });
});

describe("rechazos motivados (RF-26, RF-30)", () => {
  const estado = crearEstadoPartida(generarPartida(42));

  it.each<[string, Coordenada[], string]>([
    ["vacía", [], "trayectoria_vacia"],
    [
      "fuera de límites",
      [
        { fila: 0, columna: 0 },
        { fila: -1, columna: 0 },
      ],
      "fuera_del_tablero",
    ],
    [
      "salto de celda",
      [
        { fila: 0, columna: 0 },
        { fila: 0, columna: 2 },
      ],
      "trayectoria_discontinua",
    ],
    [
      "celda repetida",
      [
        { fila: 0, columna: 0 },
        { fila: 0, columna: 0 },
      ],
      "trayectoria_discontinua",
    ],
    [
      "cambio de dirección",
      [
        { fila: 0, columna: 0 },
        { fila: 1, columna: 1 },
        { fila: 1, columna: 2 },
      ],
      "trayectoria_no_recta",
    ],
    ["una sola celda", [{ fila: 0, columna: 0 }], "sin_coincidencia"],
  ])("rechaza %s sin cambiar el estado", (_caso, trayectoria, motivo) => {
    const resultado = validarTrayectoria(estado, trayectoria);
    expect(resultado).toEqual({ valida: false, motivo });
    expect(completarSeleccion(estado, trayectoria)).toBe(estado);
  });
});

describe("estado de partida (RF-28, RF-34, C-05, C-08)", () => {
  it("una partida nueva no tiene encontradas ni selección provisional", () => {
    const estado = crearEstadoPartida(generarPartida(1));
    expect(estado.encontradas).toEqual([]);
    expect(estado.provisional).toEqual([]);
    expect(estado.objetivos).toBe(estado.partida.objetivos);
  });

  it("una selección válida registra la colocación y limpia la provisional", () => {
    const inicial = crearEstadoPartida(generarPartida(1));
    const objetivo = inicial.objetivos[0];
    if (!objetivo) throw new Error("La partida no tiene objetivos");

    const conProvisional = iniciarSeleccion(inicial, objetivo.celdas);
    expect(conProvisional.provisional).toEqual(objetivo.celdas);

    const final = completarSeleccion(conProvisional, objetivo.celdas);
    expect(final.encontradas).toEqual([objetivo]);
    expect(final.provisional).toEqual([]);
    expect(final.partida).toBe(inicial.partida);
  });

  it("repetir una palabra encontrada no duplica ni reduce el estado", () => {
    const inicial = crearEstadoPartida(generarPartida(1));
    const objetivo = inicial.objetivos[0];
    if (!objetivo) throw new Error("La partida no tiene objetivos");

    const unaVez = completarSeleccion(inicial, objetivo.celdas);
    const dosVeces = completarSeleccion(unaVez, trazaInversa(objetivo.celdas));
    expect(dosVeces.encontradas).toHaveLength(1);
    expect(dosVeces.encontradas[0]).toBe(objetivo);
  });

  it("una selección inválida con provisional la cancela y conserva las encontradas", () => {
    const inicial = crearEstadoPartida(generarPartida(1));
    const objetivo = inicial.objetivos[0];
    if (!objetivo) throw new Error("La partida no tiene objetivos");

    const conEncontrada = completarSeleccion(inicial, objetivo.celdas);
    const conProvisional = iniciarSeleccion(conEncontrada, [{ fila: 0, columna: 0 }]);
    const cancelada = completarSeleccion(conProvisional, [{ fila: 0, columna: 0 }]);

    expect(cancelada.encontradas).toBe(conEncontrada.encontradas);
    expect(cancelada.provisional).toEqual([]);
    expect(cancelarSeleccion(cancelada)).toBe(cancelada);
  });

  it("las celdas resaltadas son exactamente la unión de las encontradas", () => {
    const inicial = crearEstadoPartida(generarPartida(1234));
    const [primera, segunda] = inicial.objetivos;
    if (!primera || !segunda) throw new Error("La partida no tiene dos objetivos");

    const estado = completarSeleccion(completarSeleccion(inicial, primera.celdas), segunda.celdas);
    expect(estado.encontradas).toHaveLength(2);

    const esperadas = new Set([...primera.celdas, ...segunda.celdas].map((c) => `${c.fila}:${c.columna}`));
    for (let fila = 0; fila < estado.partida.tablero.filas; fila += 1) {
      for (let columna = 0; columna < estado.partida.tablero.columnas; columna += 1) {
        const celda = { fila, columna };
        expect(esCeldaEncontrada(estado, celda)).toBe(esperadas.has(`${fila}:${columna}`));
      }
    }
  });
});
