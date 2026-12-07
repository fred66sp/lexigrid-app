/**
 * Ciclo de vida y contrato de modo (C-05, E-02 a E-04, RF-37 a RF-39):
 * transiciones documentadas, rechazo motivado, encontradas que no disminuyen
 * y regla de fin del Contrarreloj con reloj inyectado.
 */
import { describe, expect, it } from "vitest";
import type { Partida } from "../motor/index.ts";
import { DIRECCIONES_OCHO, generar } from "../motor/index.ts";
import type { EstadoPartida } from "./partida.ts";
import {
  abandonarPartida,
  completarPartida,
  completarSeleccion,
  crearEstadoPartida,
  haExpirado,
  iniciarPartida,
  LIMITE_CONTRARRELOJ_SEGUNDOS,
  pausarPartida,
  reanudarPartida,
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

function preparada(): EstadoPartida {
  return crearEstadoPartida(PARTIDA, { ciclo: "preparada" });
}

function conTodasEncontradas(estado: EstadoPartida): EstadoPartida {
  return { ...estado, encontradas: [...estado.objetivos] };
}

describe("estados y transiciones (C-05, E-02)", () => {
  it("una partida nueva queda en curso y sin límite en Clásico", () => {
    const estado = crearEstadoPartida(PARTIDA);
    expect(estado.ciclo).toBe("en_curso");
    expect(estado.modo).toBe("clasico");
    expect(estado.limiteTiempoSegundos).toBeNull();
  });

  it("preparada → en curso → pausada → en curso", () => {
    const iniciada = iniciarPartida(preparada());
    expect(iniciada).toEqual({ ok: true, estado: expect.objectContaining({ ciclo: "en_curso" }) });
    const enCurso = (iniciada as { ok: true; estado: EstadoPartida }).estado;

    const pausada = pausarPartida(enCurso);
    expect(pausada).toEqual({ ok: true, estado: expect.objectContaining({ ciclo: "pausada" }) });

    const reanudada = reanudarPartida((pausada as { ok: true; estado: EstadoPartida }).estado);
    expect(reanudada).toEqual({ ok: true, estado: expect.objectContaining({ ciclo: "en_curso" }) });
  });

  it("rechaza transiciones no documentadas con motivo", () => {
    expect(pausarPartida(preparada())).toEqual({ ok: false, motivo: "transicion_no_permitida" });
    expect(reanudarPartida(crearEstadoPartida(PARTIDA))).toEqual({
      ok: false,
      motivo: "transicion_no_permitida",
    });
    expect(iniciarPartida(crearEstadoPartida(PARTIDA))).toEqual({
      ok: false,
      motivo: "transicion_no_permitida",
    });
  });

  it("completar exige objetivos y todos encontrados", () => {
    const enCurso = crearEstadoPartida(PARTIDA);
    expect(completarPartida(enCurso)).toEqual({ ok: false, motivo: "objetivos_pendientes" });
    expect(completarPartida(preparada())).toEqual({ ok: false, motivo: "transicion_no_permitida" });

    const sinObjetivos: EstadoPartida = { ...enCurso, objetivos: [] };
    expect(completarPartida(sinObjetivos)).toEqual({ ok: false, motivo: "sin_objetivos" });

    const completa = completarPartida(conTodasEncontradas(enCurso));
    expect(completa).toEqual({ ok: true, estado: expect.objectContaining({ ciclo: "completada" }) });
  });

  it("abandonar cierra la partida y los estados finales no admiten más transiciones", () => {
    const abandonada = abandonarPartida(crearEstadoPartida(PARTIDA));
    expect(abandonada).toEqual({ ok: true, estado: expect.objectContaining({ ciclo: "abandonada" }) });
    const final = (abandonada as { ok: true; estado: EstadoPartida }).estado;
    expect(iniciarPartida(final)).toEqual({ ok: false, motivo: "transicion_no_permitida" });
    expect(pausarPartida(final)).toEqual({ ok: false, motivo: "transicion_no_permitida" });
    expect(completarPartida(final)).toEqual({ ok: false, motivo: "transicion_no_permitida" });
  });

  it("las encontradas nunca disminuyen al pausar, reanudar o abandonar", () => {
    const inicial = crearEstadoPartida(PARTIDA);
    const primera = inicial.objetivos[0];
    if (!primera) throw new Error("La partida no tiene objetivos");
    const conUna = completarSeleccion(inicial, primera.celdas);
    expect(conUna.encontradas).toHaveLength(1);

    const pausada = pausarPartida(conUna);
    const enCurso = reanudarPartida((pausada as { ok: true; estado: EstadoPartida }).estado);
    const abandonada = abandonarPartida((enCurso as { ok: true; estado: EstadoPartida }).estado);

    for (const resultado of [pausada, enCurso, abandonada]) {
      const estado = (resultado as { ok: true; estado: EstadoPartida }).estado;
      expect(estado.encontradas).toHaveLength(1);
      expect(estado.encontradas[0]).toBe(primera);
    }
  });
});

describe("regla de fin del Contrarreloj (RF-38, C-11)", () => {
  it("usa el límite documentado por defecto y admite uno explícito", () => {
    const porDefecto = crearEstadoPartida(PARTIDA, { modo: "contrarreloj" });
    expect(porDefecto.limiteTiempoSegundos).toBe(LIMITE_CONTRARRELOJ_SEGUNDOS);
    const corto = crearEstadoPartida(PARTIDA, { modo: "contrarreloj", limiteTiempoSegundos: 5 });
    expect(corto.limiteTiempoSegundos).toBe(5);
  });

  it("expira al alcanzar el límite, no antes, con el tiempo inyectado", () => {
    const estado = crearEstadoPartida(PARTIDA, { modo: "contrarreloj", limiteTiempoSegundos: 10 });
    expect(haExpirado(estado, 9_999)).toBe(false);
    expect(haExpirado(estado, 10_000)).toBe(true);
  });

  it("no expira en Clásico ni en Relajado", () => {
    expect(haExpirado(crearEstadoPartida(PARTIDA), 999_999)).toBe(false);
    expect(haExpirado(crearEstadoPartida(PARTIDA, { modo: "relajado" }), 999_999)).toBe(false);
  });

  it("no expira en pausa ni en un estado final", () => {
    const enCurso = crearEstadoPartida(PARTIDA, { modo: "contrarreloj", limiteTiempoSegundos: 10 });
    const pausada = pausarPartida(enCurso);
    expect(haExpirado((pausada as { ok: true; estado: EstadoPartida }).estado, 999_999)).toBe(false);

    const completada = completarPartida(conTodasEncontradas(enCurso));
    expect(haExpirado((completada as { ok: true; estado: EstadoPartida }).estado, 999_999)).toBe(false);
  });
});
