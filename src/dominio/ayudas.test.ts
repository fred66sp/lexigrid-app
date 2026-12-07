/**
 * Ayudas y bloqueo por pausa (RF-50, RF-58 a RF-61). Partidas reales del
 * motor; sin simular geometría a mano.
 */
import { describe, expect, it } from "vitest";
import type { Partida } from "../motor/index.ts";
import { DIRECCIONES_OCHO, generar } from "../motor/index.ts";
import type { EstadoPartida } from "./partida.ts";
import {
  completarSeleccion,
  completarSeleccionConIntento,
  crearEstadoPartida,
  mostrarSolucion,
  pausarPartida,
  reanudarPartida,
  revelarPalabra,
  usarPista,
} from "./partida.ts";

const ALFABETO = [..."ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"];

const PARTIDA: Partida = generar({
  filas: 12,
  columnas: 12,
  palabras: ["CASA", "PERRO", "GATO", "LUNA", "SOL", "MAR"],
  direcciones: [...DIRECCIONES_OCHO],
  relleno: ALFABETO,
  semilla: 7,
});

function conAyudas(pistasDisponibles: number): EstadoPartida {
  return crearEstadoPartida(PARTIDA, { pistasDisponibles });
}

function pausada(estado: EstadoPartida): EstadoPartida {
  const resultado = pausarPartida(estado);
  if (!resultado.ok) throw new Error("No se pudo pausar");
  return resultado.estado;
}

describe("pista de localización (RF-58)", () => {
  it("consume una pista y señala el inicio real de una palabra pendiente", () => {
    const estado = conAyudas(2);
    const resultado = usarPista(estado);
    if (!resultado.ok) throw new Error("La pista debía aceptarse");

    expect(resultado.estado.ayudas.pistasUsadas).toBe(1);
    expect(resultado.colocacion).toBe(estado.objetivos[0]);
    expect(resultado.colocacion?.inicio).toEqual(estado.objetivos[0]?.inicio);
  });

  it("sin pistas rechaza con motivo y no altera el estado", () => {
    const estado = conAyudas(0);
    expect(usarPista(estado)).toEqual({ ok: false, motivo: "sin_pistas" });

    const agotada = conAyudas(1);
    const primera = usarPista(agotada);
    if (!primera.ok) throw new Error("La primera pista debía aceptarse");
    expect(usarPista(primera.estado)).toEqual({ ok: false, motivo: "sin_pistas" });
  });

  it("sin palabras pendientes rechaza y no consume la pista", () => {
    const estado = crearEstadoPartida(PARTIDA, {
      pistasDisponibles: 1,
      ayudas: { pistasDisponibles: 1, pistasUsadas: 0, reveladas: 0, solucionUsada: false },
    });
    const completa: EstadoPartida = { ...estado, encontradas: [...estado.objetivos] };
    expect(usarPista(completa)).toEqual({ ok: false, motivo: "sin_objetivos_pendientes" });
  });

  it("en pausa se rechaza con transición no permitida", () => {
    expect(usarPista(pausada(conAyudas(1)))).toEqual({
      ok: false,
      motivo: "transicion_no_permitida",
    });
  });
});

describe("revelar una palabra (RF-59)", () => {
  it("la marca como encontrada, registra la ayuda y no consume pistas", () => {
    const estado = conAyudas(2);
    const resultado = revelarPalabra(estado);
    if (!resultado.ok) throw new Error("El revelado debía aceptarse");

    expect(resultado.estado.encontradas).toEqual([estado.objetivos[0]]);
    expect(resultado.estado.ayudas.reveladas).toBe(1);
    expect(resultado.estado.ayudas.pistasUsadas).toBe(0);
    expect(resultado.colocacion).toBe(estado.objetivos[0]);
  });

  it("sin pendientes rechaza con motivo", () => {
    const estado = conAyudas(1);
    const completa: EstadoPartida = { ...estado, encontradas: [...estado.objetivos] };
    expect(revelarPalabra(completa)).toEqual({ ok: false, motivo: "sin_objetivos_pendientes" });
  });
});

describe("solución completa (RF-60)", () => {
  it("marca todas las colocaciones, la registra y deja la partida completada", () => {
    const estado = conAyudas(1);
    const resultado = mostrarSolucion(estado);
    if (!resultado.ok) throw new Error("La solución debía aceptarse");

    expect(resultado.estado.encontradas).toEqual(estado.objetivos);
    expect(resultado.estado.ciclo).toBe("completada");
    expect(resultado.estado.ayudas.solucionUsada).toBe(true);
    expect(resultado.estado.ayudas.pistasUsadas).toBe(0);
  });

  it("tras completar no admite otra ayuda", () => {
    const resultado = mostrarSolucion(conAyudas(1));
    if (!resultado.ok) throw new Error("La solución debía aceptarse");
    expect(mostrarSolucion(resultado.estado)).toEqual({
      ok: false,
      motivo: "transicion_no_permitida",
    });
  });
});

describe("pausa y selección (RF-50, RF-51)", () => {
  it("en pausa completarSeleccion no registra ni altera el estado", () => {
    const estado = pausada(conAyudas(1));
    const objetivo = estado.objetivos[0];
    if (!objetivo) throw new Error("Falta el objetivo");

    expect(completarSeleccion(estado, objetivo.celdas)).toBe(estado);
    expect(completarSeleccionConIntento(estado, objetivo.celdas)).toBe(estado);
    expect(estado.encontradas).toHaveLength(0);
    expect(estado.intentos.total).toBe(0);
  });

  it("reanudar conserva encontradas, ayudas e intentos", () => {
    const inicial = crearEstadoPartida(PARTIDA, { pistasDisponibles: 1 });
    const objetivo = inicial.objetivos[0];
    if (!objetivo) throw new Error("Falta el objetivo");

    const conUna = completarSeleccionConIntento(inicial, objetivo.celdas);
    const conPista = usarPista(conUna);
    if (!conPista.ok) throw new Error("La pista debía aceptarse");

    const enPausa = pausada(conPista.estado);
    const reanudada = reanudarPartida(enPausa);
    if (!reanudada.ok) throw new Error("No se pudo reanudar");

    expect(reanudada.estado.encontradas).toEqual([objetivo]);
    expect(reanudada.estado.ayudas.pistasUsadas).toBe(1);
    expect(reanudada.estado.intentos).toEqual({ total: 1, acertados: 1 });
    expect(reanudada.estado.provisional).toEqual([]);
  });
});

describe("intentos de selección (RF-66)", () => {
  it("cuenta cada cierre y solo acierta al añadir una palabra nueva", () => {
    const inicial = crearEstadoPartida(PARTIDA);
    const [primera, segunda] = inicial.objetivos;
    if (!primera || !segunda) throw new Error("Faltan objetivos");

    const acierto = completarSeleccionConIntento(inicial, primera.celdas);
    expect(acierto.intentos).toEqual({ total: 1, acertados: 1 });

    const repetida = completarSeleccionConIntento(acierto, primera.celdas);
    expect(repetida.intentos).toEqual({ total: 2, acertados: 1 });

    const fallo = completarSeleccionConIntento(repetida, [{ fila: 0, columna: 0 }]);
    expect(fallo.intentos).toEqual({ total: 3, acertados: 1 });

    const segundoAcierto = completarSeleccionConIntento(fallo, segunda.celdas);
    expect(segundoAcierto.intentos).toEqual({ total: 4, acertados: 2 });
  });
});
